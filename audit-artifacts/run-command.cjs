// Audit-only command recorder. Does not change application source or configuration.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const [label, cwd, command, ...args] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(label || '')) throw new Error('Use a safe log label');
const dir = __dirname;
const started = new Date().toISOString();
const log = fs.createWriteStream(path.join(dir, label + '.log'));
const child = spawn(command, args, { cwd: path.resolve(cwd), shell: false, windowsHide: true });
for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { const safe=data.toString().replace(/token=[a-f0-9]{64}/g,'token=[REDACTED]');log.write(safe); process.stdout.write(safe); });
child.on('error', err => { log.write(err.message); process.stderr.write(err.message); });
child.on('close', code => {
  const entry = { label, cwd: path.resolve(cwd), command, args, started, ended: new Date().toISOString(), exitCode: code };
  fs.appendFileSync(path.join(dir, 'commands.jsonl'), JSON.stringify(entry) + '\n');
  log.end();
  process.exitCode = code || 0;
});
