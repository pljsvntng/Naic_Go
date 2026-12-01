const fs=require('node:fs'),path=require('node:path');
const input=JSON.parse(fs.readFileSync(path.join(__dirname,'database-before.json'),'utf8'));
const env=require('../server/src/config/env');
const out={started:new Date().toISOString(),checks:[]};
async function run(id,name,fn){const start=performance.now();try{out.checks.push({id,name,status:'PASSED',evidence:await fn(),ms:Math.round(performance.now()-start)});}catch(e){out.checks.push({id,name,status:e.status===503?'BLOCKED':'FAILED',evidence:e.message,ms:Math.round(performance.now()-start)});}fs.writeFileSync(path.join(__dirname,'live-routing-results.json'),JSON.stringify(out,null,2));}
(async()=>{
const points=id=>{const s=input.stops.filter(s=>s.route_id===id);return [s[0],s.at(-1)].map(s=>[s.longitude,s.latitude]);};
await run('LIVE-OSRM','Live free OSRM road routing for existing route 11',async()=>{const r=await require('../server/src/modules/routes/osrm.service').suggestOsrm(points(11),{baseUrl:env.routing.osrmBaseUrl,transport:'bus'});if(r.geometry.coordinates.length<=2)throw Error('No road-following geometry returned');return {provider:r.provider,vertices:r.geometry.coordinates.length,distance_km:r.distance_km,duration_seconds:r.duration_seconds,approved:r.approved};});
await run('LIVE-TRICYCLE','Live free Valhalla tricycle routing for existing route 17',async()=>{const r=await require('../server/src/modules/routes/tricycle-routing.service').suggestTricycle(points(17));return {provider:r.provider,vertices:r.geometry.coordinates.length,distance_km:r.distance_km,duration_seconds:r.duration_seconds,approved:r.approved};});
await run('LIVE-WALK','Live walking service between existing nearby terminals',async()=>{const a=input.terminals.find(t=>t.id===19),b=input.terminals.find(t=>t.id===22);const r=await require('../server/src/modules/terminals/directions.service').walkingDirections({latitude:a.latitude,longitude:a.longitude},b);return {provider:r.provider,distance_meters:r.distance_meters,duration_seconds:r.duration_seconds,vertices:r.geometry?.coordinates?.length};});
await run('LIVE-TILE','OpenStreetMap tile endpoint availability',async()=>{const r=await fetch('https://tile.openstreetmap.org/14/13688/7533.png',{headers:{'User-Agent':'NaicGo local audit/1.0'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);return {http:r.status,type:r.headers.get('content-type')};});
console.log(JSON.stringify(out,null,2));await require('../server/src/config/db').pool.end();
})().catch(e=>{console.error(e.message);process.exitCode=1;});
