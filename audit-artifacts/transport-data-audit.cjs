const fs=require('node:fs'),path=require('node:path');
const db=require('../server/src/config/db'),env=require('../server/src/config/env');
const service=require('../server/src/modules/routes/route.service'),journey=require('../server/src/modules/routes/journey.service');
const {lineDistance}=require('../server/src/modules/routes/route-path.service');
const {publicTerminalSql}=require('../server/src/modules/terminals/terminal-policy');
(async()=>{try{
const out={checks:[],paths:[],searches:[],terminalPairs:[],benchmarks:[]};
const routes=await service.loadRoutes();const all=await service.loadRoutes({includeInactive:true});
const terminals=await db.query(`SELECT t.id,t.name,t.latitude,t.longitude FROM terminals t WHERE ${publicTerminalSql('t')} ORDER BY t.id`);
for(const route of all){
 const segments=route.path?.segments || [];const coords=segments.flatMap(s=>s.geometry?.coordinates || []);
 const hops=coords.slice(1).map((p,i)=>lineDistance([coords[i],p]));
 const first=route.stops[0],last=route.stops.at(-1);
 out.paths.push({id:route.id,code:route.code,name:route.name,origin:route.origin,destination:route.destination,vertices:coords.length,saved_km:route.distance_km,trace_km:coords.length?lineDistance(coords):null,chord_km:first&&last?lineDistance([[first.longitude,first.latitude],[last.longitude,last.latitude]]):null,max_hop_km:Math.max(0,...hops),providers:segments.map(s=>s.provider||null),start_gap_km:coords.length?lineDistance([[first.longitude,first.latitude],coords[0]]):null,end_gap_km:coords.length?lineDistance([coords.at(-1),[last.longitude,last.latitude]]):null,first_terminal_gap_km:first?.terminal_id?journey.distance(first,{latitude:first.terminal_latitude,longitude:first.terminal_longitude}):null,reviewed:segments.every(s=>s.road_reviewed),bidirectional:route.bidirectional});
 const r=await service.search({from:route.origin,to:route.destination,fromLocation:{stop_id:first.id},toLocation:{stop_id:last.id}});
 const found=r.results.some(r=>r.id===route.id)||r.connections.some(c=>c.legs.some(l=>l.id===route.id));out.checks.push({id:'ROUTE-'+route.id,module:'routing',name:'Saved route '+route.id+' searchable by endpoint IDs',status:found?'PASSED':'FAILED',evidence:{direct:r.results.map(r=>r.id),connections:r.connections.map(c=>c.legs.map(l=>l.id))}});
 out.searches.push({route:route.id,found,from:route.origin,to:route.destination});
 const reverse=await service.search({from:route.destination,to:route.origin,fromLocation:{stop_id:last.id},toLocation:{stop_id:first.id}});const reverseFound=reverse.results.some(r=>r.id===route.id&&r.reverse);out.checks.push({id:'REVERSE-'+route.id,module:'routing',name:'Reverse respects bidirectional flag for route '+route.id,status:reverseFound===route.bidirectional?'PASSED':'FAILED',evidence:{bidirectional:route.bidirectional,reverseFound}});
}
for(const t of terminals){const linked=routes.filter(r=>r.stops.some(s=>Number(s.terminal_id)===t.id));out.terminalPairs.push({id:t.id,name:t.name,linked_public_routes:linked.map(r=>r.id),services:linked.map(r=>r.destination)});}
for(const [name,params]of [['terminal21-to-PITX',{from:'Naic Jeepney Terminal',to:'PITX',fromLocation:{terminal_id:21}}],['Saulog-to-PITX',{from:'Saulog Transit — Naic Terminal',to:'PITX',fromLocation:{terminal_id:19}}],['Hillsview-to-Indang',{from:'Hillsview',to:'Indang',fromLocation:{terminal_id:32}}],['draft-terminal-Timalan',{from:'Timalan',to:'Naic Junction',fromLocation:{terminal_id:33}}]]){try{const r=await service.search(params);out.searches.push({name,results:r.results.map(r=>r.id),connections:r.connections.map(c=>c.legs.map(l=>l.id)),suggestions:r.suggestions?.map(r=>r.id)});}catch(e){out.searches.push({name,error:e.message,status:e.status});}}
for(const [name,fn]of [['loadRoutes',()=>service.loadRoutes()],['search-full',()=>service.search({from:'Hillsview',to:'Indang'})],['places',async()=>journey.searchLocations(await journey.locations(await service.loadRoutes()),'Naic')]]){const times=[];for(let i=0;i<15;i++){const start=performance.now();await fn();times.push(performance.now()-start);}times.sort((a,b)=>a-b);out.benchmarks.push({name,n:times.length,min_ms:times[0],median_ms:times[7],p95_ms:times[14]});}
fs.writeFileSync(path.join(__dirname,'transport-data-results.json'),JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));
}finally{await db.pool.end();}})().catch(e=>{console.error(e.code,e.message);process.exitCode=1;});
