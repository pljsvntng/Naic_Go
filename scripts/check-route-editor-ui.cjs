/* Live imported-data UI check. Creates/removes only a temporary administrator;
 * terminal/operator edits are inspected and cancelled, never saved.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || path.join(os.tmpdir(),'naicgo-ui-check/node_modules/playwright'));
process.env.NODE_ENV='test';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5174';
process.env.CLIENT_ORIGIN=base;
const { query,pool } = require('../server/src/config/db');
const { signSession } = require('../server/src/shared/utils/tokens');
const env = require('../server/src/config/env');
const app = require('../server/src/app');
const widths=[320,360,375,390,430,768,1024,1440];
const checks=[];
const errors=[];
let browser, server, userId;
const artifacts=process.env.UI_ARTIFACT_DIR || path.join(os.tmpdir(),'naicgo-route-editor-ui');

async function ready(page) {
  await page.locator('main').waitFor();
  await page.waitForFunction(() => !document.querySelector('.skeleton'));
}
async function fits(page,width,label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),`${label}: page overflow at ${width}`);
  checks.push({ width,check:label,result:'pass' });
}
async function close(page) { await page.getByRole('dialog').getByRole('button',{name:'Close dialog',exact:true}).click(); }

(async () => {
  try {
    await fs.mkdir(artifacts,{recursive:true});
    const run=Date.now().toString(36);
    userId=(await query("INSERT INTO users (username,email,password_hash,full_name,role,status) VALUES (?,?,?,'Temporary UI reviewer','admin','active')",[`research_ui_${run}`,`research_ui_${run}@test.local`,'not-a-login-password'])).insertId;
    server=await new Promise((resolve) => { const s=app.listen(0,'127.0.0.1',() => resolve(s)); });
    const apiBase=`http://127.0.0.1:${server.address().port}`;
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({reducedMotion:'reduce'});
    await context.addCookies([{name:env.cookieName,value:signSession({id:userId,role:'admin'}),url:base,httpOnly:true,sameSite:'Lax'}]);
    await context.route('**/api/**',async (route) => {
      const response=await route.fetch({url:route.request().url().replace(base,apiBase)});
      await route.fulfill({response});
    });
    const page=await context.newPage();
    page.on('pageerror',(e) => errors.push(e.message));
    for(const width of widths) {
      await page.setViewportSize({width,height:900});await page.goto(base+'/admin/routes');await ready(page);
      await page.getByRole('button',{name:'Add route',exact:true}).click();const dialog=page.getByRole('dialog');await dialog.waitFor();
      await fits(page,width,'route modal');
      await dialog.getByRole('button',{name:'Add segment',exact:true}).click();
      const map=dialog.getByRole('region',{name:'Route editor map: click to add waypoints',exact:true});await map.scrollIntoViewIfNeeded();
      await map.click({position:{x:100,y:130}});await map.click({position:{x:130,y:160}});
      await dialog.getByText(/Point 2:/).waitFor();await fits(page,width,'map point editing');
      const geo=dialog.getByLabel('Import / replace documented GeoJSON LineString');
      await geo.fill(JSON.stringify({type:'LineString',coordinates:[[120.77,14.32],[120.771,14.321],[120.772,14.322]]}));
      await dialog.getByLabel('Route evidence / authorization reference').focus();
      await dialog.getByText('Imported trace needs road and service review.',{exact:true}).waitFor();
      await fits(page,width,'GeoJSON preview');
      if(width===390||width===1440){await map.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(artifacts,'route-editor-'+width+'.png')});}
      await dialog.getByRole('button',{name:'Restore saved geometry',exact:true}).click();
      await dialog.getByRole('button',{name:'Add segment',exact:true}).waitFor();await close(page);
    }
    assert.deepEqual(errors,[]);
  } catch(error) { checks.push({failure:error.stack}); process.exitCode=1; }
  finally {
    await browser?.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (userId) await query('DELETE FROM users WHERE id=?',[userId]);
    await pool.end();
    await fs.writeFile(path.join(artifacts,'results.json'),JSON.stringify({checks,errors},null,2));
    console.log(JSON.stringify({checks:checks.length,errors,failure:checks.find((c) => c.failure),artifacts},null,2));
  }
})();
