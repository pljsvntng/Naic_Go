const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const env=require('../server/src/config/env'),mysql=require('../server/node_modules/mysql2/promise');
const {publicTerminalSql,isWithinNaic}=require('../server/src/modules/terminals/terminal-policy');
const {publicRouteSql}=require('../server/src/modules/routes/route.service');
const ident=s=>{if(!/^[a-zA-Z0-9_]+$/.test(s))throw Error('Invalid identifier');return '`'+s+'`';};
(async()=>{
 const c=await mysql.createConnection({host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password,database:env.db.name,dateStrings:true,decimalNumbers:true});
 const q=async(s,p=[])=>(await c.query(s,p))[0];
 const out={at:new Date().toISOString(),counts:{},hashes:{},orphans:[],indexes:{},checks:{}};
 try {
 await c.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');
 const tables=(await q('SHOW TABLES')).map(r=>Object.values(r)[0]);
 for(const t of tables){const rows=await q('SELECT * FROM '+ident(t));out.counts[t]=rows.length;out.hashes[t]=crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');out.indexes[t]=(await q('SHOW INDEX FROM '+ident(t))).map(i=>({name:i.Key_name,column:i.Column_name,unique:!i.Non_unique}));}
 const keys=await q('SELECT TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[env.db.name]);
 for(const k of keys){const rows=await q(`SELECT COUNT(*) AS n FROM ${ident(k.TABLE_NAME)} child LEFT JOIN ${ident(k.REFERENCED_TABLE_NAME)} parent ON child.${ident(k.COLUMN_NAME)}=parent.${ident(k.REFERENCED_COLUMN_NAME)} WHERE child.${ident(k.COLUMN_NAME)} IS NOT NULL AND parent.${ident(k.REFERENCED_COLUMN_NAME)} IS NULL`);if(rows[0].n)out.orphans.push({...k,count:rows[0].n});}
 out.foreignKeyCount=keys.length;
 out.terminals=await q(`SELECT t.id,t.name,t.status,t.verification_status,t.publication_state,t.published_by IS NOT NULL AS has_publisher,t.latitude,t.longitude,t.is_demo,(${publicTerminalSql('t')}) AS is_public,p.publication_status AS research_publication,p.coordinate_status,(SELECT GROUP_CONCAT(v.code) FROM terminal_vehicle_types tv JOIN vehicle_types v ON v.id=tv.vehicle_type_id WHERE tv.terminal_id=t.id) AS vehicle_types,(SELECT COUNT(*) FROM route_stops s WHERE s.terminal_id=t.id) AS linked_stops FROM terminals t LEFT JOIN terminal_research_profiles p ON p.terminal_id=t.id ORDER BY t.id`);
 out.routes=await q(`SELECT r.id,r.code,r.name,r.origin,r.destination,r.status,r.verification_status,r.is_demo,r.bidirectional,r.distance_km,(${publicRouteSql('r')}) AS is_public,v.code AS type,(SELECT COUNT(*) FROM route_stops s WHERE s.route_id=r.id) AS stops,(SELECT COUNT(*) FROM route_terminals rt WHERE rt.route_id=r.id) AS terminals,p.approved AS path_approved,p.needs_recalculation,JSON_LENGTH(p.segments) AS segments FROM routes r JOIN vehicle_types v ON v.id=r.vehicle_type_id LEFT JOIN route_paths p ON p.route_id=r.id ORDER BY r.id`);
 out.stops=await q('SELECT id,route_id,stop_order,name,terminal_id,latitude,longitude,is_boarding,is_dropoff FROM route_stops ORDER BY route_id,stop_order');
 out.fares=await q('SELECT id,route_id,fare_type,passenger_category,service_type,amount_min,amount_max,is_current,verification_status,effective_date,origin_stop_id,destination_stop_id FROM fares ORDER BY route_id,id');
 out.checks.invalidStops=await q('SELECT id,route_id FROM route_stops WHERE latitude IS NULL OR longitude IS NULL OR latitude NOT BETWEEN -90 AND 90 OR longitude NOT BETWEEN -180 AND 180');
 out.checks.duplicateTerminalNames=await q('SELECT LOWER(TRIM(name)) AS name,COUNT(*) AS n FROM terminals GROUP BY LOWER(TRIM(name)) HAVING COUNT(*)>1');
 out.checks.duplicateCurrentFares=await q('SELECT route_id,passenger_category,service_type,origin_stop_id,destination_stop_id,COUNT(*) AS n FROM fares WHERE is_current=1 GROUP BY route_id,passenger_category,service_type,origin_stop_id,destination_stop_id HAVING COUNT(*)>1');
 out.checks.crossRouteFareStops=await q('SELECT f.id FROM fares f LEFT JOIN route_stops a ON a.id=f.origin_stop_id LEFT JOIN route_stops b ON b.id=f.destination_stop_id WHERE (a.id IS NOT NULL AND a.route_id<>f.route_id) OR (b.id IS NOT NULL AND b.route_id<>f.route_id)');
 out.checks.assignmentTypeMismatch=await q('SELECT a.id FROM vehicle_assignments a JOIN vehicles v ON v.id=a.vehicle_id JOIN routes r ON r.id=a.route_id WHERE v.vehicle_type_id<>r.vehicle_type_id');
 out.checks.demoCounts={};for(const t of ['terminals','routes','vehicles','road_obstruction_reports'])out.checks.demoCounts[t]=(await q('SELECT COUNT(*) AS n FROM '+ident(t)+' WHERE is_demo=1'))[0].n;
 out.checks.userRoles=await q('SELECT role,status,COUNT(*) AS n FROM users GROUP BY role,status');
 out.checks.passwordStorage=await q("SELECT COUNT(*) AS users,SUM(password_hash NOT REGEXP '^[$]2[aby][$]') AS non_bcrypt FROM users");
 out.checks.checkConstraints=await q('SELECT TABLE_NAME,CONSTRAINT_NAME,CHECK_CLAUSE FROM information_schema.CHECK_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=?',[env.db.name]);
 out.queryPlans={routeSearch:await q('EXPLAIN SELECT r.id FROM routes r WHERE '+publicRouteSql('r')),publicTerminals:await q('EXPLAIN SELECT t.id FROM terminals t WHERE '+publicTerminalSql('t'))};
 await c.rollback();
 fs.writeFileSync(path.join(__dirname,process.argv[2]||'database-before.json'),JSON.stringify(out,null,2));
 console.log(JSON.stringify({counts:out.counts,foreignKeys:out.foreignKeyCount,orphans:out.orphans,checks:out.checks,terminals:out.terminals.map(t=>({id:t.id,name:t.name,public:t.is_public,status:t.status,publication:t.publication_state,types:t.vehicle_types,stops:t.linked_stops})),routes:out.routes},null,2));
 }finally{await c.end();await require('../server/src/config/db').pool.end();}
})().catch(e=>{console.error(e.code,e.message);process.exitCode=1;});
