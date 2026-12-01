import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./e2e',fullyParallel:false,workers:1,timeout:45000,
  globalTeardown:'./e2e/cleanup.js',
  expect:{timeout:10000},
  reporter:[['list'],['json',{outputFile:'../docs/remediation/evidence/browser-results.json'}]],
  use:{baseURL:'http://127.0.0.1:4188',headless:true,trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:[
    {command:'node ../server/scripts/e2e-server.js',url:'http://127.0.0.1:5299/api/health',reuseExistingServer:false,timeout:60000},
    {command:'npm run preview',url:'http://127.0.0.1:4188',env:{E2E_API_ORIGIN:'http://127.0.0.1:5299'},reuseExistingServer:false},
  ],
  projects:[
    {name:'chromium',use:{browserName:'chromium',...(process.platform==='win32'?{channel:'msedge'}:{})}},
    {name:'firefox',use:{browserName:'firefox'},grep:/@crossbrowser/},
    {name:'webkit',use:{browserName:'webkit'},grep:/@crossbrowser/},
  ],
});
