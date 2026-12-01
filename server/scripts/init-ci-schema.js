// Explicit CI-only initialization; production migration uses additive scripts.
if(process.env.CI!=='true' || process.env.DB_NAME!=='naicgo_db')throw Error('Only the isolated CI service may use this initializer.');
const mysql=require('mysql2/promise'),fs=require('node:fs'),path=require('node:path'),env=require('../src/config/env');
(async()=>{const conn=await mysql.createConnection({host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,multipleStatements:true});try{await conn.query(fs.readFileSync(path.resolve(__dirname,'../../database/schema.sql'),'utf8'));}finally{await conn.end();}})().catch(e=>{console.error(e.code || e.message);process.exitCode=1;});
