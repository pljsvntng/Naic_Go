const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const env=require('../server/src/config/env');
const mysql=require('../server/node_modules/mysql2/promise');
(async()=>{
 const info={node:process.version,platform:process.platform,db:{host:env.db.host,port:env.db.port,name:env.db.name,userIsRoot:env.db.user==='root',passwordConfigured:!!env.db.password},configuration:{mode:env.nodeEnv,jwtLength:env.jwt.secret.length,jwtPlaceholder:/change-me|dev-only|example|test-secret/.test(env.jwt.secret),smtpConfigured:!!env.smtp.host,emailVerification:env.requireEmailVerification,osrmConfigured:!!env.routing.osrmBaseUrl,valhallaConfigured:!!env.routing.valhallaBaseUrl},files:[]};
 function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(['node_modules','.git','dist','audit-artifacts','backups'].includes(item.name))continue;const p=path.join(dir,item.name);if(item.isDirectory())walk(p);else info.files.push({path:path.relative(root,p).replaceAll('\\','/'),bytes:fs.statSync(p).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')});}}
 walk(root);
 try {const conn=await mysql.createConnection({...env.db,database:env.db.name,connectTimeout:5000});const [version]=await conn.query('SELECT VERSION() AS version, @@sql_mode AS sql_mode, @@time_zone AS time_zone'); info.database=version[0];const [tables]=await conn.query('SHOW TABLE STATUS');info.tables=tables.map(t=>({name:t.Name,rows:t.Rows,engine:t.Engine,collation:t.Collation}));await conn.end();}catch(e){info.database={error:e.code||e.message};}
 fs.writeFileSync(path.join(__dirname,'environment.json'),JSON.stringify(info,null,2));console.log(JSON.stringify({...info,files:info.files.length},null,2));
})().catch(e=>{console.error(e.code||e.message);process.exitCode=1;});
