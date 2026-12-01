const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),report=fs.readFileSync(path.join(root,'NAICGO_FULL_SYSTEM_AUDIT_REPORT.md'),'utf8');
const cases=require('./test-results.json'),summary=require('./audit-summary.json'),findings=require('./findings.json');
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
const counts={};for(const c of cases)counts[c.status]=(counts[c.status]||0)+1;
assert.equal(cases.length,summary.listed);assert.equal(counts.PASSED,summary.passed);assert.equal(counts.FAILED,summary.failed);
assert.equal(summary.executed,summary.passed+summary.failed+summary.partiallyWorking);
assert.equal(summary.listed,summary.executed+summary.blocked+summary.notTested+summary.notImplemented);
assert.equal(counts.BLOCKED,summary.blocked);assert.equal(counts['NOT TESTED'],summary.notTested);assert.equal(counts['NOT IMPLEMENTED'],summary.notImplemented);
assert.equal((report.match(/^\| (?:SERVER|CLIENT|GATE|ROLE|GET|CSV|INPUT|SEC|DATA|OUTAGE|ERROR|ROUTE|REVERSE|RESTORE|SCHEMA|PRESERVE|SOURCE|LIVE|FARE|XSS|DRIVER|UI|FLOW|MODAL|AXE|SYNTAX|LINT|BUILD|DEPS|DB|LIMIT|SCOPE|TYPE|EXPIRED|EMAIL|PUBLIC|PROFILE)-[^|]+\|/gm)||[]).length,cases.length);
for(let i=1;i<=22;i++)assert.ok(new RegExp('^## '+i+'\\.','m').test(report),'Missing section '+i);
for(const f of findings)for(const loc of f.locations){const lines=fs.readFileSync(path.join(root,loc.file),'utf8').split('\n');assert.ok(loc.line>=1&&loc.line<=lines.length);}
const broken=[];for(const m of report.matchAll(/\]\(([^)]+)\)/g)){const target=m[1].split('#')[0];if(!target||/^[a-z]+:/i.test(target))continue;if(!fs.existsSync(path.resolve(root,target)))broken.push(target);}assert.deepEqual(broken,[]);
assert.ok(!/token=[a-f0-9]{64}/.test(report),'Unredacted token URL');
assert.ok(!fs.existsSync(path.join(__dirname,'temporary-fixture-session.json')));
const preserved=require('./integrity-results.json');assert.ok(preserved.checks.every(c=>c.status==='PASSED'));
console.log(JSON.stringify({verified:true,...summary,requiredSections:22,uniqueTestIds:cases.length,brokenLinks:broken.length,originalFilesAndTablesPreserved:true,fixesImplemented:false},null,2));
