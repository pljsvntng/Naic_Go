const {query,transaction}=require('../../config/db');const {asyncHandler,ok,created,ApiError}=require('../../shared/utils/http');const {audit}=require('../../shared/utils/audit');
const { terminalSuggestions, routeSuggestions } = require('./research-suggestions');
const {completeness,runPipeline}=require('./research-pipeline.service');const {validateRule,calculateFare,totalFares,tariffDate,validDate}=require('../fares/fare-engine');
exports.completeness=asyncHandler(async(req,res)=>ok(res,await completeness()));
exports.startResearch=asyncHandler(async(req,res)=>{const run=await query("INSERT INTO research_runs (status,actor_id) VALUES ('running',?)",[req.user.id]);created(res,{id:run.insertId,status:'running'});runPipeline(run.insertId).catch(()=>{});});
exports.researchRun=asyncHandler(async(req,res)=>{const [run]=await query('SELECT * FROM research_runs WHERE id=?',[req.params.id]);if(!run)throw ApiError.notFound('Research run not found.');ok(res,{...run,summary:typeof run.summary_json==='string'?JSON.parse(run.summary_json):run.summary_json});});
exports.reviewQueue=asyncHandler(async(req,res)=>{const params=[];let where='1=1';if(['pending','reviewed','rejected'].includes(req.query.status)){where='q.review_status=?';params.push(req.query.status);}ok(res,await query(`SELECT q.*,s.document_title,s.document_url FROM research_reviews q LEFT JOIN research_sources s ON s.id=q.source_id WHERE ${where} ORDER BY q.id DESC LIMIT 200`,params));});
exports.reviewResearch=asyncHandler(async(req,res)=>{const {ids,status}=req.body;if(!Array.isArray(ids)||!ids.length||ids.length>100||ids.some(id=>!Number.isInteger(id)||id<1)||!['reviewed','rejected'].includes(status))throw ApiError.badRequest('Select valid research records and a review decision.');await query('UPDATE research_reviews SET review_status=?,reviewed_by=?,reviewed_at=NOW() WHERE id IN (?)',[status,req.user.id,ids]);await audit(req,'research.reviewed','research_queue',null,{ids,status});ok(res,{reviewed:ids.length,notice:'Research review does not verify terminal data or approve fares.'});});
exports.autofill=asyncHandler(async(req,res)=>{
 const q=String(req.query.q||'').trim().slice(0,150);if(q.length<3)return ok(res,{matches:[]});
 const matches=await query(`SELECT t.*,p.source_url,p.admin_notes FROM terminals t LEFT JOIN terminal_research_profiles p ON p.terminal_id=t.id
 WHERE t.name LIKE ? OR t.address LIKE ? OR EXISTS (SELECT 1 FROM terminal_research_entries e WHERE e.terminal_id=t.id AND e.claimed_name LIKE ?) LIMIT 10`,Array(3).fill('%'+q+'%'));
 for(const t of matches){t.vehicle_type_ids=(await query('SELECT vehicle_type_id FROM terminal_vehicle_types WHERE terminal_id=?',[t.id])).map(r=>r.vehicle_type_id);t.operator_links=await query('SELECT * FROM terminal_operators WHERE terminal_id=?',[t.id]);}
 const candidates = await terminalSuggestions(q, matches, query);
 ok(res,{matches,candidates});
});
exports.routeAutofill=asyncHandler(async(req,res)=>{const service=require('../routes/route.service');const from=String(req.query.from||'').slice(0,150),to=String(req.query.to||'').slice(0,150);if(!from&&!to)return ok(res,{matches:[]});const matches=(await service.loadRoutes({includeInactive:true})).filter(r=>(!from||service.placeMatches(from,r.origin))&&(!to||service.placeMatches(to,r.destination)));ok(res,{matches:matches.slice(0,10),candidates:await routeSuggestions(from,to,matches,query)});});
exports.registerSource=asyncHandler(async(req,res)=>{
 const b=req.body;let url;try{url=new URL(b.document_url);}catch{throw ApiError.badRequest('Provide an official document URL.');}
 if(url.protocol!=='https:'||!/(^|\.)(gov\.ph|sbnaic\.com)$/.test(url.hostname)||!['fare_matrix','ordinance_fulltext'].includes(b.source_type)||typeof b.document_title!=='string'||b.document_title.length>255||typeof b.evidence_excerpt!=='string'||b.evidence_excerpt.length<20||b.evidence_excerpt.length>5000)throw ApiError.badRequest('Provide a reviewed official full document and its page/extraction reference.');
 const key=require('node:crypto').createHash('sha256').update(b.document_url).digest('hex');await query('INSERT IGNORE INTO research_sources (source_key,source_type,document_title,document_url,organization,evidence_excerpt,confidence,retrieval_status,retrieved_at,verification_notes) VALUES (?,?,?,?,?,?,\'official_primary\',\'staff_document_review\',NOW(),?)',[key,b.source_type,b.document_title,b.document_url,url.hostname,b.evidence_excerpt,'Registered by administrator after document review; not automatically verified.']);await audit(req,'source.registered','research_source',null,{key});ok(res,{key});
});
exports.saveRule=asyncHandler(async(req,res)=>{
 const [before]=await query('SELECT * FROM fare_rules WHERE id=?',[req.params.id]);if(!before)throw ApiError.notFound('Rule not found.');const b={...before,...req.body,id:before.id};
 if(!Number.isInteger(Number(b.source_id))||Number(b.source_id)<1||typeof b.vehicle_class!=='string'||b.vehicle_class.length>80||b.currency!=='PHP')throw ApiError.badRequest('Invalid tariff identity or currency.');
 const scales={base_fare:2,base_distance_km:3,additional_rate:4,fixed_fare:2,rounding_increment:2};
 for(const [field,scale] of Object.entries(scales))if(b[field]!=null&&!new RegExp('^\\d{1,7}(\\.\\d{1,'+scale+'})?$').test(String(b[field])))throw ApiError.badRequest('Use documented nonnegative decimals: whole centavos for fares and rounding, whole metres for base distance, and up to four decimal places for the per-km rate.');
 for(const field of ['effective_from','effective_until'])if(b[field]!=null&&!validDate(b[field]))throw ApiError.badRequest('Use a valid effective date.');
 if(!['distance','fixed'].includes(b.fare_type))throw ApiError.badRequest('Invalid fare type.');
 try{b.formula_json=typeof b.formula_json==='string'?JSON.parse(b.formula_json):b.formula_json;}catch{throw ApiError.badRequest('Invalid fare formula JSON.');}
 if(!['unverified','verified','rejected'].includes(b.verification_status))throw ApiError.badRequest('Invalid verification.');
 if(b.verification_status==='verified'){try{validateRule(b);}catch(e){throw ApiError.badRequest(e.message);}const [source]=await query('SELECT * FROM research_sources WHERE id=?',[b.source_id]);if(!source||source.confidence!=='official_primary'||!['fare_matrix','ordinance_fulltext'].includes(source.source_type))throw ApiError.badRequest('A government announcement or index is insufficient: register and select the complete official matrix/ordinance.');}
 const fields=['source_id','vehicle_class','fare_type','base_fare','base_distance_km','additional_rate','fixed_fare','rounding_increment','effective_from','effective_until','verification_status','notes'];
 if(b.effective_until&&b.effective_from>b.effective_until)throw ApiError.badRequest('Invalid tariff effective period.');
 await transaction(async conn=>{
 await conn.query(`UPDATE fare_rules SET ${fields.map(k=>k+'=?').join(',')},formula_json=?,reviewed_by=?,last_reviewed_at=NOW() WHERE id=?`,[...fields.map(k=>b[k]??null),JSON.stringify(b.formula_json||null),req.user.id,b.id]);
 // A tariff review may change its class, dates or formula. Prior route-specific
 // approval cannot authorize the changed terms; retain evidence for reapproval.
 await conn.query('UPDATE route_fare_rules SET approved_by=NULL WHERE rule_id=?',[b.id]);
 });await audit(req,'fare_rule.reviewed','fare_rule',b.id,{verification_status:b.verification_status,route_reapproval_required:true});ok(res,{id:b.id});
});
exports.linkRule=asyncHandler(async(req,res)=>{
 const b=req.body;const [rule]=await query('SELECT * FROM fare_rules WHERE id=?',[b.rule_id]);const [route]=await query('SELECT r.*,vt.code AS vehicle_type FROM routes r JOIN vehicle_types vt ON vt.id=r.vehicle_type_id WHERE r.id=?',[b.route_id]);
 if(!rule||!route||rule.verification_status!=='verified'||b.vehicle_class!==rule.vehicle_class||typeof b.applicability_evidence!=='string'||b.applicability_evidence.length<20||!Number.isSafeInteger(b.distance_metres)||b.distance_metres<0||typeof b.distance_evidence!=='string'||b.distance_evidence.length<10)throw ApiError.badRequest('Route applicability, matching service class and documented fare distance are required.');
 if(!rule.vehicle_class.includes(route.vehicle_type==='jeepney'?'jeepney':route.vehicle_type))throw ApiError.badRequest('Vehicle class does not match the route.');
 await query('INSERT INTO route_fare_rules (route_id,rule_id,applicability_evidence,approved_by,distance_metres,distance_evidence) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE applicability_evidence=VALUES(applicability_evidence),approved_by=VALUES(approved_by),distance_metres=VALUES(distance_metres),distance_evidence=VALUES(distance_evidence)',[route.id,rule.id,b.applicability_evidence,req.user.id,b.distance_metres,b.distance_evidence]);await audit(req,'fare_rule.assigned','route',route.id,{rule_id:rule.id});ok(res,{linked:true});
});
exports.quote=asyncHandler(async(req,res)=>{
 const ids=String(req.query.routes||'').split(',').map(Number);if(!ids.length||ids.length>12||ids.some(n=>!Number.isInteger(n)||n<1))throw ApiError.badRequest('Select up to twelve route segments.');
 const passenger=req.query.passenger||'regular';if(!['regular','student','senior','pwd'].includes(passenger))throw ApiError.badRequest('Select an individual passenger category.');
 const date=tariffDate();const segments=[];for(const id of ids){const rules=await query(`SELECT f.*,x.distance_metres,s.document_title,s.document_url FROM route_fare_rules x JOIN fare_rules f ON f.id=x.rule_id JOIN research_sources s ON s.id=f.source_id JOIN routes r ON r.id=x.route_id WHERE x.route_id=? AND x.approved_by IS NOT NULL AND r.status='active' AND r.verification_status='verified' AND f.verification_status='verified' AND f.effective_from<=? AND (f.effective_until IS NULL OR f.effective_until>=?)`,[id,date,date]);
 if(rules.length!==1){segments.push({route_id:id,amount:null,label:'Official fare not yet available.'});continue;}try{segments.push({...calculateFare(rules[0],rules[0].distance_metres,passenger,date),regular_amount:calculateFare(rules[0],rules[0].distance_metres,'regular',date).amount,verification_status:'verified',route_id:id,source:rules[0].document_title,source_url:rules[0].document_url});}catch{segments.push({route_id:id,amount:null,label:'Official fare not yet available.'});}}
 ok(res,{segments,total:totalFares(segments)});
});
