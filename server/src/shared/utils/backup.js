const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const { spawnSync }=require('node:child_process');
const env=require('../../config/env');

function backupDatabase(label='transport-completion') {
  if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid backup label.');
  const dir=path.resolve(__dirname,'../../../../database/backups');fs.mkdirSync(dir,{ recursive:true });
  const file=path.join(dir,`${label}-${new Date().toISOString().replace(/[:.]/g,'-')}.sql`);
  const binary=process.env.MYSQLDUMP_PATH || (process.platform==='win32'?'C:\\xampp\\mysql\\bin\\mysqldump.exe':'mysqldump');
  const result=spawnSync(binary,['--host',env.db.host,'--port',String(env.db.port),'--user',env.db.user,'--single-transaction','--quick','--routines','--triggers','--hex-blob',`--result-file=${file}`,env.db.name],
    { env:{ ...process.env,MYSQL_PWD:env.db.password },encoding:'utf8',windowsHide:true,timeout:60000 });
  if(result.error || result.status!==0)throw Error('Database backup failed. No transportation records were changed.');
  const bytes=fs.readFileSync(file),sql=bytes.toString();
  if(!sql.includes('Dump completed on') || !sql.includes('CREATE TABLE `terminals`') || !sql.includes('CREATE TABLE `routes`'))throw Error('Backup validation failed. No transportation records were changed.');
  return { file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex') };
}
module.exports={ backupDatabase };
