const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const isolated=await require('./isolated-app.cjs')();
 const {q}=isolated,bcrypt=require('../server/node_modules/bcrypt'),crypto=require('node:crypto');
 const password='Audit-'+crypto.randomBytes(18).toString('hex');
 const hash=await bcrypt.hash(password,12),accounts={};
 for(const role of ['admin','commuter','driver']){
  const username='audit_'+role;
  const r=await q("INSERT INTO users (username,email,password_hash,full_name,role,status,email_verified_at,terms_accepted_at) VALUES (?,?,?, ?,?,'active',NOW(),NOW())",[username,username+'@example.test',hash,'Audit '+role,role]);
  accounts[role]={id:r.insertId,username};
  if(role==='commuter')await q('INSERT INTO commuter_profiles (user_id) VALUES (?)',[r.insertId]);
  if(role==='driver')await q("INSERT INTO driver_profiles (user_id,vehicle_type_id,approval_status) SELECT ?,id,'approved' FROM vehicle_types WHERE code='bus'",[r.insertId]);
 }
 const report=await q("INSERT INTO driver_reports (reference_no,commuter_id,vehicle_type_id,incident_date,category,description) SELECT 'AUDIT-SYNTHETIC-REPORT',?,id,CURDATE(),'other','Synthetic isolated audit report; no real allegation.' FROM vehicle_types WHERE code='bus'",[accounts.commuter.id]);
 const [bus]=await q("SELECT id FROM vehicle_types WHERE code='bus'");
 const vehicle=await q("INSERT INTO vehicles (identifier,vehicle_type_id,status) VALUES ('AUDIT-ONLY-BUS',?,'active')",[bus.id]);
 const [route]=await q('SELECT id FROM routes WHERE vehicle_type_id=? AND status=\'active\' LIMIT 1',[bus.id]);
 if(route)await q('INSERT INTO vehicle_assignments (driver_id,vehicle_id,route_id,start_date,is_active) VALUES (?,?,?,CURDATE(),1)',[accounts.driver.id,vehicle.insertId,route.id]);
 const api=await new Promise(resolve=>{const s=isolated.app.listen(5077,'127.0.0.1',()=>resolve(s));});
 process.chdir(path.resolve(__dirname,'../client'));
 const {createServer}=await import('../client/node_modules/vite/dist/node/index.js');
 const vite=await createServer({root:path.resolve(__dirname,'../client'),server:{host:'127.0.0.1',port:5177,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:5077',changeOrigin:false}}}});await vite.listen();
 // Sensitive runtime material is kept in memory and exposed only to the local harness over IPC.
 const net=require('node:net');
 const socket=net.createServer(s=>{s.end(JSON.stringify({password,accounts,reportId:report.insertId,vehicleId:vehicle.insertId,database:isolated.name}));});
 socket.listen('\\\\.\\pipe\\naicgo-audit-local');
 fs.writeFileSync(path.join(__dirname,'runtime-status.json'),JSON.stringify({api:'http://127.0.0.1:5077',frontend:'http://127.0.0.1:5177',database:isolated.name,source:isolated.source,syntheticReportId:report.insertId}));
 console.log('AUDIT_READY: isolated API 5077, React/Vite 5177; original data untouched.');
 let closing=false;async function close(){if(closing)return;closing=true;await vite.close();await new Promise(r=>api.close(r));socket.close();await isolated.close();console.log('AUDIT_CLEANED: isolated database dropped.');process.exit(0);}
 process.on('SIGINT',close);process.on('SIGTERM',close);
 socket.on('error',e=>console.error(e.message));
})().catch(e=>{console.error(e.code,e.message);process.exitCode=1;});
