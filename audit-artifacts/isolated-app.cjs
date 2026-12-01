// Creates an isolated snapshot for audit writes. The installed database is read only.
const crypto=require('node:crypto'),mysql=require('../server/node_modules/mysql2/promise');
module.exports=async function isolatedApp(){
 process.env.NODE_ENV='test';process.env.CLIENT_ORIGIN='http://127.0.0.1:5177';
 process.env.OSRM_BASE_URL='';process.env.VALHALLA_BASE_URL='';process.env.GEOCODING_BASE_URL='';
 process.env.UPLOAD_DIR='../audit-artifacts/private-evidence';process.env.SMTP_HOST='';
 const env=require('../server/src/config/env');
 const source=env.db.name,name='naicgo_audit_'+crypto.randomBytes(8).toString('hex');
 if(!/^[a-zA-Z0-9_]+$/.test(source)||!/^naicgo_audit_[a-f0-9]{16}$/.test(name))throw Error('Unsafe database name');
 const conn=await mysql.createConnection({host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,dateStrings:true,decimalNumbers:true});
 const q=async(sql,params=[])=>(await conn.query(sql,params))[0];
 await q(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);await conn.changeUser({database:name});
 const tables=(await q(`SHOW TABLES FROM \`${source}\``)).map(r=>Object.values(r)[0]);
 await q('SET FOREIGN_KEY_CHECKS=0');
 for(const table of tables){if(!/^[a-z_]+$/.test(table))throw Error('Unsafe table');const [ddl]=await q(`SHOW CREATE TABLE \`${source}\`.\`${table}\``);await q(ddl['Create Table']);}
 const privateTables=new Set(['users','commuter_profiles','driver_profiles','driver_reports','driver_report_evidence','driver_report_history','driver_update_requests','notifications','audit_logs','password_reset_tokens','email_verification_tokens','vehicle_assignments','vehicle_availability_reports','vehicles','research_runs','terminal_import_runs']);
 for(const table of tables)if(!privateTables.has(table))await q(`INSERT INTO \`${table}\` SELECT * FROM \`${source}\`.\`${table}\``);
 // Preserve only staff foreign-key identities, with synthetic account fields.
 await q(`INSERT INTO users (id,username,email,password_hash,full_name,role,status) SELECT id,CONCAT('snapshot_user_',id),NULL,'unusable-audit-placeholder',CONCAT('Snapshot User ',id),role,status FROM \`${source}\`.users`);
 await q('SET FOREIGN_KEY_CHECKS=1');
 env.db.name=name;process.env.DB_NAME=name;
 const db=require('../server/src/config/db');
 // No changes to application functions: the normal pool points at the clone.
 const app=require('../server/src/app');
 return {name,source,env,db,app,conn,q,async close(){await db.pool.end();if(!/^naicgo_audit_[a-f0-9]{16}$/.test(name))throw Error('Unsafe cleanup');await q(`DROP DATABASE \`${name}\``);await conn.end();}};
};
