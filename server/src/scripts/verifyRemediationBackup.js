// Read the installed DB; all restore writes target a randomly named schema.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const mysql = require('mysql2/promise'), env = require('../config/env');
async function main() {
  const backup = require('../shared/utils/backup').backupDatabase('remediation-verified');
  const name = 'naicgo_restore_test_' + crypto.randomBytes(8).toString('hex');
  const conn = await mysql.createConnection({ host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,dateStrings:true,decimalNumbers:true });
  const safe = value => { if (!/^[a-z0-9_]+$/.test(value)) throw Error('Unsafe identifier'); return '`'+value+'`'; };
  let created = false;
  const result = { backup, tables:[], foreignKeyOrphans:[] };
  try {
    assertTemporary(); await conn.query('CREATE DATABASE '+safe(name)); created = true;
    const bytes = fs.readFileSync(backup.file);
    if (/^(USE|CREATE DATABASE|DROP DATABASE)/m.test(bytes.toString())) throw Error('Unexpected database directive');
    const binary = process.env.MYSQL_PATH || (process.platform==='win32'?'C:/xampp/mysql/bin/mysql.exe':'mysql');
    const restore = spawnSync(binary,['--host',env.db.host,'--port',String(env.db.port),'--user',env.db.user,name],{input:bytes,env:{...process.env,MYSQL_PWD:env.db.password},windowsHide:true,timeout:60000,maxBuffer:1024*1024});
    if (restore.error || restore.status!==0) throw Error('Isolated backup restore failed');
    const [tables] = await conn.query('SHOW TABLES FROM '+safe(env.db.name));
    for (const row of tables) {
      const table = Object.values(row)[0];
      const read = async database => (await conn.query('SELECT * FROM '+safe(database)+'.'+safe(table)))[0];
      const hash = rows => crypto.createHash('sha256').update(JSON.stringify(rows.map(r=>JSON.stringify(r)).sort())).digest('hex');
      const original = await read(env.db.name), restored = await read(name);
      result.tables.push({table,rows:original.length,sha256:hash(original),restored:hash(original)===hash(restored)});
    }
    const [keys] = await conn.query('SELECT TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[name]);
    for (const k of keys) {
      const [[{n}]] = await conn.query(`SELECT COUNT(*) n FROM ${safe(name)}.${safe(k.TABLE_NAME)} c LEFT JOIN ${safe(name)}.${safe(k.REFERENCED_TABLE_NAME)} p ON c.${safe(k.COLUMN_NAME)}=p.${safe(k.REFERENCED_COLUMN_NAME)} WHERE c.${safe(k.COLUMN_NAME)} IS NOT NULL AND p.${safe(k.REFERENCED_COLUMN_NAME)} IS NULL`);
      if(n) result.foreignKeyOrphans.push({table:k.TABLE_NAME,column:k.COLUMN_NAME,count:n});
    }
    result.foreignKeyChecks = keys.length;
    if (result.tables.some(t=>!t.restored) || result.foreignKeyOrphans.length) throw Error('Restore integrity mismatch');
    const target=process.argv.includes('--post')?'backup-restore-post.json':'backup-restore.json';
    fs.writeFileSync(path.resolve(__dirname,'../../../docs/remediation/evidence',target),JSON.stringify(result,null,2));
    console.log(JSON.stringify({restoredTables:result.tables.length,foreignKeyChecks:keys.length,passed:true}));
  } finally { if(created) { assertTemporary(); await conn.query('DROP DATABASE '+safe(name)); } await conn.end(); }
  function assertTemporary() { if(!/^naicgo_restore_test_[a-f0-9]{16}$/.test(name) || name===env.db.name) throw Error('Unsafe restore target'); }
}
main().catch(e=>{console.error(e.code || e.message);process.exitCode=1;});
