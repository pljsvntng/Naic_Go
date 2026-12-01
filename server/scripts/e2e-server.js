// Disposable synthetic browser fixture. Never writes to the installed database.
process.env.NODE_ENV='test';process.env.OSRM_BASE_URL='';process.env.VALHALLA_BASE_URL='';process.env.SMTP_HOST='';
process.env.CLIENT_ORIGIN='http://127.0.0.1:4188';
const crypto=require('node:crypto');const name='naicgo_api_test_'+crypto.randomBytes(8).toString('hex');process.env.DB_NAME=name;
const fs=require('node:fs'),path=require('node:path'),mysql=require('mysql2/promise'),bcrypt=require('bcrypt');
const env=require('../src/config/env'),db=require('../src/config/db');
let connection,server,created=false,closing=false;
async function close(){if(closing)return;closing=true;server?.closeAllConnections();await new Promise(resolve=>server?server.close(resolve):resolve());await db.pool.end();if(created){if(!/^naicgo_api_test_[a-f0-9]{16}$/.test(name))throw Error('Unsafe cleanup');await connection.query(`DROP DATABASE IF EXISTS \`${name}\``);}await connection?.end();}
async function main(){
  connection=await mysql.createConnection({host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,multipleStatements:true});
  const sql=fs.readFileSync(path.resolve(__dirname,'../../database/schema.sql'),'utf8').replace(/^CREATE DATABASE(?: IF NOT EXISTS)? naicgo_db[^;]*;/m,`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`).replace(/^USE naicgo_db;/m,`USE \`${name}\`;`);
  if(/^(CREATE DATABASE|USE|DROP DATABASE).*naicgo_db/m.test(sql))throw Error('Unsafe schema');await connection.query(sql);created=true;
  fs.writeFileSync(path.resolve(__dirname,'../../docs/remediation/evidence/e2e-current.json'),JSON.stringify({name,createdAt:new Date().toISOString()}));
  const hash=await bcrypt.hash('SyntheticTest123!',10);
  for(const [id,role,status] of [[1,'admin','active'],[2,'commuter','active'],[3,'driver','active'],[4,'driver','pending']]){
    await db.query('INSERT INTO users (id,username,email,password_hash,full_name,role,status) VALUES (?,?,?,?,?,?,?)',[id,id===4?'e2e_pending':'e2e_'+role,`e2e_${id}@example.test`,hash,'Synthetic '+role,role,status]);
    if(role==='driver')await db.query('INSERT INTO driver_profiles (user_id,vehicle_type_id,approval_status) VALUES (?,1,?)',[id,status==='active'?'approved':'pending']);
    if(role==='commuter')await db.query('INSERT INTO commuter_profiles (user_id) VALUES (?)',[id]);
  }
  await require('../tests/fixtures/load-transport')(db.query);
  await db.query("INSERT INTO terminals (id,name,address,latitude,longitude,status,publication_state,published_by) VALUES (21,'Synthetic terminal without registered service','Synthetic fixture',14.34,120.77,'active','published',1)");await db.query('INSERT INTO terminal_vehicle_types VALUES (21,1)');
  await db.query('INSERT INTO vehicle_assignments (driver_id,vehicle_id,route_id,terminal_id,start_date,is_active,assigned_by) VALUES (3,1,3,1,?,1,1)',[require('../src/shared/utils/publication').municipalDate()]);
  await db.query("INSERT INTO driver_reports (reference_no,commuter_id,vehicle_type_id,category,incident_date,description,status) VALUES ('NG-SYNTHETIC-BROWSER',2,1,'overcharging','2026-01-01','Synthetic isolated browser complaint','submitted')");
  server=require('../src/app').listen(5299,'127.0.0.1',()=>console.log('Disposable E2E API ready on 5299'));
}
process.once('SIGTERM',()=>close().then(()=>process.exit(0)));process.once('SIGINT',()=>close().then(()=>process.exit(0)));
main().catch(async error=>{console.error(error.code || error.message);await close();process.exitCode=1;});
