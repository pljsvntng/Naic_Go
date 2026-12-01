const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.tmpdir(),'naicgo-ui-check/node_modules/playwright'));
const dir=__dirname,base='http://127.0.0.1:5177',widths=[360,390,768,1024,1280,1440,1920];
const results={started:new Date().toISOString(),checks:[],pageErrors:[],consoleErrors:[],requestsFailed:[],accessibility:[],performance:[]};
function save(){for(let retry=0;;retry++){try{fs.writeFileSync(path.join(dir,'browser-results.json'),JSON.stringify(results,null,2));return;}catch(e){if(retry>=30)throw e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,50);}}}
async function check(id,module,fn){try{const detail=await fn();results.checks.push({id,module,status:'PASSED',detail});}catch(e){results.checks.push({id,module,status:'FAILED',detail:e.message});}save();}
function assert(v,message){if(!v)throw Error(message);}
(async()=>{
 const runtime=await require('./runtime-client.cjs')();
 const browser=await chromium.launch({channel:'msedge',headless:true});
 let axe;try{axe=fs.readFileSync(path.join(dir,'tooling/node_modules/axe-core/axe.min.js'),'utf8');}catch{}
 const publicPages=['/','/routes','/terminals','/transport/bus','/transport/jeepney','/transport/tricycle','/fares','/advisories','/about','/contact','/privacy','/terms','/login','/register','/register/driver','/forgot-password','/reset-password','/verify-email','/missing-page','/terminals/19','/routes/11'];
 const pages={guest:publicPages,commuter:['/commuter/dashboard','/commuter/profile','/commuter/reports','/commuter/reports/new','/commuter/reports/'+runtime.reportId,'/notifications'],driver:['/driver/dashboard','/driver/vehicles','/driver/assignments','/driver/update-requests','/driver/profile','/notifications'],admin:['/admin/dashboard','/admin/terminals','/admin/routes','/admin/fares','/admin/transportation-types','/admin/availability','/admin/research','/admin/vehicles','/admin/assignments','/admin/drivers','/admin/users','/admin/update-requests','/admin/reports','/admin/reports/'+runtime.reportId,'/admin/obstructions','/admin/analytics','/admin/audit-logs','/admin/profile','/notifications']};
 let n=0;
 for(const [role,urls] of Object.entries(pages)){
  const ctx=await browser.newContext({reducedMotion:'reduce'}),page=await ctx.newPage();
  page.on('pageerror',e=>results.pageErrors.push({role,url:page.url(),message:e.message}));
  page.on('console',msg=>{if(msg.type()==='error')results.consoleErrors.push({role,url:page.url(),message:msg.text().slice(0,350)});});
  page.on('requestfailed',req=>{if(!req.failure()?.errorText?.includes('ABORTED'))results.requestsFailed.push({role,url:req.url(),error:req.failure()?.errorText});});
  if(role!=='guest'){
   const response=await ctx.request.post(base+'/api/auth/login',{data:{identifier:runtime.accounts[role].username,password:runtime.password}});
   assert(response.ok(),'Cannot authenticate '+role);
  }
  for(const width of widths)for(const url of urls){
   await check('UI-'+(++n).toString().padStart(3,'0'),role,async()=>{
    await page.setViewportSize({width,height:900});
    await page.goto(base+url,{waitUntil:'domcontentloaded'});
    await page.locator('h1').first().waitFor({timeout:20000});
    await page.waitForFunction(()=>!document.querySelector('.skeleton'),{timeout:20000});
    await page.waitForTimeout(100);
    const d=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,title:document.querySelector('h1')?.textContent,url:location.pathname,
     cropped:[...document.querySelectorAll('main input,main select,main textarea')].filter(e=>e.getClientRects().length&&!e.closest('.data-scroll')&&(e.getBoundingClientRect().left< -1||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.getAttribute('aria-label')||e.name||e.id),
     alerts:[...document.querySelectorAll('main [role=alert]')].map(e=>e.textContent)}));
    assert(d.url===url,'Unexpected redirect: '+d.url+' expected '+url);
    assert(d.scroll<=width+1,'Horizontal overflow: '+JSON.stringify(d));
    assert(!d.cropped.length,'Cropped controls: '+JSON.stringify(d));
    assert(!d.alerts.some(t=>/Something went wrong|database.*unavailable|Unable to load|failed to load/i.test(t)),'API error state: '+d.alerts.join(';'));
    if(width===390||width===1440){
     if(['/','/routes','/terminals','/admin/dashboard','/admin/routes','/admin/terminals','/driver/dashboard','/commuter/dashboard','/contact'].includes(url))await page.screenshot({path:path.join(dir,'screenshots',role+'-'+url.replaceAll('/','_')+'-'+width+'.png'),fullPage:true});
     if(axe&&width===390){await page.addScriptTag({content:axe});const a=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,help:v.help,nodes:v.nodes.map(n=>({html:n.html,target:n.target,failureSummary:n.failureSummary}))})),passes:r.passes.length,incomplete:r.incomplete.map(i=>i.id)};});results.accessibility.push({role,url,width,...a});}
    }
    return {...d,width};
   });
   if(n%30===0)console.log('Responsive checks completed: '+n);
  }
  if(role==='guest'){
   await check('FLOW-01','guest',async()=>{await page.goto(base+'/routes');await page.getByLabel('Starting location',{exact:true}).fill('Saulog');await page.getByRole('option').filter({hasText:'Saulog Transit'}).first().click();await page.getByLabel('Destination',{exact:true}).fill('PITX');await page.getByRole('option').filter({hasText:'PITX'}).first().click();await page.getByRole('button',{name:/Search routes|Find Your Route/}).click();await page.waitForFunction(()=>location.search.includes('fromTerminalId'));await page.waitForFunction(()=>!document.querySelector('.skeleton'));assert((await page.locator('main').innerText()).includes('Saulog'),'Saved-terminal route not shown');return {url:page.url(),text:(await page.locator('main').innerText()).slice(0,2000)};});
   await check('FLOW-02','guest',async()=>{await page.goto(base+'/routes?from=Nonexistent123&to=Nowhere456');await page.getByText(/No.*route|No registered/i).first().waitFor();return (await page.locator('main').innerText()).slice(0,1200);});
   await check('FLOW-03','guest',async()=>{await page.goto(base+'/terminals/19');await page.locator('.leaflet-container').waitFor();await page.locator('.leaflet-marker-icon').first().click();assert(await page.locator('.leaflet-popup').count(),'Marker popup unavailable');await page.getByRole('button',{name:'Zoom in',exact:true}).click();return {map:true,markerPopup:true};});
   await check('FLOW-04','guest',async()=>{await page.goto(base+'/admin/dashboard');await page.waitForURL(/\/login/);return 'Unauthorized dashboard redirects to login';});
   await check('FLOW-05','guest',async()=>{await page.route('**/api/terminals?*',r=>r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({success:false,message:'Audit simulated database failure'})}));await page.goto(base+'/terminals');await page.getByText('Audit simulated database failure').waitFor();await page.unroute('**/api/terminals?*');return 'Error state displayed after injected API failure';});
   await check('FLOW-06','guest',async()=>{await page.goto(base+'/routes');await page.getByLabel('Starting location',{exact:true}).fill('Saulog');await page.getByLabel('Starting location',{exact:true}).press('ArrowDown');await page.waitForTimeout(350);await page.getByLabel('Starting location',{exact:true}).press('ArrowDown');await page.getByLabel('Starting location',{exact:true}).press('Enter');return {value:await page.getByLabel('Starting location',{exact:true}).inputValue()};});
  }
  if(role==='admin'){
   for(const [url,button] of [['/admin/terminals',/Add terminal/i],['/admin/routes',/Add route/i],['/admin/fares',/Add fare/i],['/admin/vehicles',/Add vehicle/i],['/admin/assignments',/Assign|Add assignment/i],['/admin/drivers',/Add driver/i]]){
    await check('MODAL-'+url.split('/').at(-1),'admin',async()=>{await page.setViewportSize({width:360,height:800});await page.goto(base+url);await page.getByRole('button',{name:button}).first().click();await page.getByRole('dialog').waitFor();await page.screenshot({path:path.join(dir,'screenshots','modal-'+url.split('/').at(-1)+'-360.png'),fullPage:true});const d=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,fields:[...document.querySelectorAll('[role=dialog] input,[role=dialog] select,[role=dialog] textarea')].map(e=>({label:e.name||e.id,required:e.required,visible:!!e.getClientRects().length})),text:document.querySelector('[role=dialog]')?.textContent}));assert(d.scroll<=361,'Modal overflows viewport');return d;});
   }
  }
  await ctx.close();save();
 }
 await browser.close();results.ended=new Date().toISOString();save();console.log(JSON.stringify({checks:results.checks.length,failed:results.checks.filter(c=>c.status==='FAILED'),pageErrors:results.pageErrors.length,a11y:results.accessibility.length},null,2));
})().catch(e=>{results.fatal=e.message;save();console.error(e.message);process.exitCode=1;});
