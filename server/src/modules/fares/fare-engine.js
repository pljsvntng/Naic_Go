const decimal=(s,scale=4)=>{if(!/^\d+(\.\d{1,4})?$/.test(String(s)))throw Error('Use nonnegative decimal strings with at most four fractional digits.');const [a,b='']=String(s).split('.');return BigInt(a)*10n**BigInt(scale)+BigInt(b.padEnd(scale,'0'));};
const tariffDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function rounded(n,step,mode){const q=n/step,r=n%step;return (q+(mode==='ceil'&&r>0n||mode==='nearest_half_up'&&r*2n>=step?1n:0n))*step;}
function rationalRound(n,den,step,mode){const unit=den*step,q=n/unit,r=n%unit;return (q+(mode==='ceil'&&r>0n||mode==='nearest_half_up'&&r*2n>=unit?1n:0n))*step;}
function validateRule(rule){
 const f=typeof rule.formula_json==='string'?JSON.parse(rule.formula_json):rule.formula_json;
 if(!['distance','fixed'].includes(rule.fare_type)||rule.currency!=='PHP'||!validDate(rule.effective_from)||(rule.effective_until&&!validDate(rule.effective_until))||(rule.effective_until&&rule.effective_until<rule.effective_from)||!f||!['floor','ceil','nearest_half_up'].includes(f.rounding)||!['before_rounding','after_rounding'].includes(f.discount_order))throw Error('Complete tariff dates, currency and rounding rules are required.');
 decimal(rule.rounding_increment);if(decimal(rule.rounding_increment)<100n||decimal(rule.rounding_increment)%100n!==0n)throw Error('Rounding increment must use whole centavos.');
 if(rule.fare_type==='fixed')decimal(rule.fixed_fare);else{decimal(rule.base_fare);decimal(rule.additional_rate);if(decimal(rule.base_distance_km)%10n!==0n)throw Error('Document base distance in whole metres.');if(!['ceil_km','exact_metre'].includes(f.distance_rounding))throw Error('Document distance rounding.');}
 if(!f.discount_bps||Object.values(f.discount_bps).some(x=>!Number.isInteger(x)||x<0||x>10000))throw Error('Document passenger discount rules.');return f;
}
function calculateFare(rule,distanceMetres,passenger='regular',date=tariffDate()){
 if(rule.verification_status!=='verified'||date<rule.effective_from||(rule.effective_until&&date>rule.effective_until))throw Error('No currently verified applicable tariff.');
 const f=validateRule(rule);let amount,den=1000n;
 if(rule.fare_type==='fixed')amount=decimal(rule.fixed_fare)*den;
 else {if(!Number.isSafeInteger(distanceMetres)||distanceMetres<0)throw Error('A validated fare distance in whole metres is required.');const baseMetres=decimal(rule.base_distance_km,4)/10n;let extra=BigInt(distanceMetres)>baseMetres?BigInt(distanceMetres)-baseMetres:0n;if(f.distance_rounding==='ceil_km')extra=((extra+999n)/1000n)*1000n;amount=decimal(rule.base_fare)*den+decimal(rule.additional_rate)*extra;}
 const step=decimal(rule.rounding_increment);const bps=passenger==='regular'?0:f.discount_bps[passenger];if(bps===undefined)throw Error('Discount applicability is undocumented.');
 if(f.discount_order==='after_rounding'){amount=rationalRound(amount,den,step,f.rounding);den=1n;}
 amount=amount*BigInt(10000-bps);den*=10000n;amount=rationalRound(amount,den,step,f.rounding);
 const cents=rounded(amount,100n,f.rounding)/100n;
 return {amount:`${cents/100n}.${String(cents%100n).padStart(2,'0')}`,currency:'PHP',label:'Calculated from official fare matrix',passenger,rule_id:rule.id,effective_from:rule.effective_from,last_reviewed_at:rule.last_reviewed_at,computation:{distance_metres:distanceMetres,discount_bps:bps,formula:f}};
}
function totalFares(segments){if(!segments.length||segments.some(s=>!s?.amount))return {amount:null,label:'Fare not available'};let cents=segments.reduce((n,s)=>n+decimal(s.amount,4)/100n,0n);return {amount:`${cents/100n}.${String(cents%100n).padStart(2,'0')}`,currency:'PHP',segments};}
module.exports={calculateFare,validateRule,totalFares,tariffDate,validDate};
