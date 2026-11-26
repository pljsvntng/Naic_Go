/** Fresh installation must agree with the migrated database contract. */
const { test }=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const mysql=require('mysql2/promise');
const env=require('../src/config/env');
test('both fresh-install schema files create complete research and municipal structures with real foreign keys',async()=>{
  const name='naicgo_schema_test_'+crypto.randomBytes(6).toString('hex');assert.match(name,/^naicgo_schema_test_[a-f0-9]{12}$/);
  const canonical=fs.readFileSync(path.resolve(__dirname,'../../database/naicgo_db.sql'),'utf8');
  assert.equal(fs.readFileSync(path.resolve(__dirname,'../../database/schema.sql'),'utf8'),canonical);
  const sql=canonical.replace(/^DROP DATABASE IF EXISTS naicgo_db;/m,'')
    .replace(/^CREATE DATABASE(?: IF NOT EXISTS)? naicgo_db[^;]*;/m,`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`)
    .replace(/^USE naicgo_db;/m,`USE \`${name}\`;`);
  assert.ok(!/^(?:CREATE DATABASE|USE|DROP DATABASE).*naicgo_db/m.test(sql));
  const connection=await mysql.createConnection({ host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,multipleStatements:true });
  try{
    await connection.query(sql);
    const [tables]=await connection.query('SHOW TABLES');assert.equal(tables.length,37);
    const [columns]=await connection.query('SHOW COLUMNS FROM terminals');assert.ok(columns.some(c=>c.Field==='publication_state' && c.Null==='YES'));
    const [rules]=await connection.query('SHOW COLUMNS FROM fares');assert.ok(rules.find(c=>c.Field==='fare_type').Type.includes('stop_to_stop'));
    const [keys]=await connection.query("SELECT COUNT(*) AS n FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL",[name]);assert.ok(keys[0].n>=80);
  }finally{assert.match(name,/^naicgo_schema_test_[a-f0-9]{12}$/);await connection.query(`DROP DATABASE IF EXISTS \`${name}\``);await connection.end();}
});
