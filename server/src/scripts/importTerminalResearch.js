const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const mysql = require('mysql2/promise');
const env = require('../config/env');
const { importResearch, validateDataset, matchExisting } = require('../modules/terminals/research-import.service');
const root = path.resolve(__dirname, '../../..');
const dataset = require('../../../database/research/naic-terminals.json');
const fingerprint = (rows) => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');

async function main() {
  validateDataset(dataset);
  if (env.db.name !== 'naicgo_db' || !['127.0.0.1', 'localhost', '::1'].includes(env.db.host)) throw Error('This importer is restricted to the configured local naicgo_db.');
  const conn = await mysql.createConnection({ host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password,
    database: env.db.name, dateStrings: true, decimalNumbers: true, multipleStatements: false });
  let locked = false;
  try {
    const [lock] = await conn.query("SELECT GET_LOCK('naicgo_terminal_research_import',10) AS acquired");
    if (lock[0].acquired !== 1) throw Error('Another research import is running.');
    locked = true;
    const [before] = await conn.query('SELECT * FROM terminals ORDER BY id');
    const [beforeTypes] = await conn.query('SELECT * FROM terminal_vehicle_types ORDER BY terminal_id,vehicle_type_id');
    const plan = dataset.terminals.map((item) => ({ key: item.key, name: item.name, action: item.possible_alias_of ? 'hold possible alias; no second physical record' : matchExisting(item, before) ? 'link evidence; preserve existing record' : 'create inactive unverified candidate' }));
    if (!process.argv.includes('--apply')) { console.log(JSON.stringify({ mode: 'dry-run', existing_terminals: before.length, plan, operators: dataset.operators.map((o) => o.name) }, null, 2)); return; }
    const backupDir = path.join(root, 'database/backups'); fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backup = path.join(backupDir, `naicgo_before_research_${stamp}.sql`);
    const dump = process.env.MYSQLDUMP_PATH || 'C:\\xampp\\mysql\\bin\\mysqldump.exe';
    if (!fs.existsSync(dump)) throw Error('mysqldump is unavailable; no schema or data changes made.');
    const result = spawnSync('rtk', ['proxy', dump, '--host', env.db.host, '--port', String(env.db.port), '--user', env.db.user,
      '--single-transaction', '--quick', '--routines', '--events', '--triggers', '--hex-blob', '--databases', env.db.name, `--result-file=${backup}`],
    { env: { ...process.env, MYSQL_PWD: env.db.password }, encoding: 'utf8', windowsHide: true, timeout: 60000 });
    if (result.error || result.status !== 0) throw Error('Backup failed. No schema or data changes made.');
    const dumpText = fs.readFileSync(backup, 'utf8');
    const [tables] = await conn.query('SHOW TABLES');
    if (!dumpText.includes('Dump completed on') || tables.some((row) => !dumpText.includes(`CREATE TABLE \`${Object.values(row)[0]}\``))) throw Error('Backup validation failed. No schema or data changes made.');
    const sql = fs.readFileSync(path.join(root, 'database/migrations/002_terminal_research.sql'), 'utf8');
    for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) await conn.query(statement);
    await conn.beginTransaction();
    try {
      const report = await importResearch(dataset, async (sql, params = []) => (await conn.query(sql, params))[0]);
      const [after] = await conn.query('SELECT * FROM terminals WHERE id IN (?) ORDER BY id', [before.map((row) => row.id).length ? before.map((row) => row.id) : [0]]);
      const [afterTypes] = await conn.query('SELECT * FROM terminal_vehicle_types WHERE terminal_id IN (?) ORDER BY terminal_id,vehicle_type_id', [before.map((row) => row.id).length ? before.map((row) => row.id) : [0]]);
      if (fingerprint(before) !== fingerprint(after) || fingerprint(beforeTypes) !== fingerprint(afterTypes)) throw Error('Existing terminal values or vehicle-type relationships changed; import rolled back.');
      const [summary] = await conn.query(`SELECT COUNT(*) AS physical_terminals,SUM(t.verification_status <> 'verified') AS unverified_terminals,
        SUM(t.latitude IS NOT NULL AND t.longitude IS NOT NULL) AS terminals_with_coordinates,
        SUM(p.publication_status='review') AS publication_reviews FROM terminals t JOIN terminal_research_profiles p ON p.terminal_id=t.id`);
      report.summary = summary[0]; report.existing_rows_unchanged = before.length; report.backup = backup;
      report.backup_sha256 = crypto.createHash('sha256').update(fs.readFileSync(backup)).digest('hex'); report.applied_at = new Date().toISOString();
      await conn.commit();
      const reportPath = backup.replace(/\.sql$/, '.json'); fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
      console.log(JSON.stringify({ ...report, report: reportPath }, null, 2));
    } catch (error) { await conn.rollback(); throw error; }
  } finally {
    if (locked) await conn.query("SELECT RELEASE_LOCK('naicgo_terminal_research_import')");
    await conn.end();
  }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
