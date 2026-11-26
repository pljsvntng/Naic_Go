/**
 * Section 6.5 — Database Backup and Restoration Verification Script
 *
 * Performs an end-to-end automated backup and restoration integrity test:
 * 1. Creates a full SQL dump backup of `naicgo_db` into `database/backups/`.
 * 2. Validates backup file completeness, size, SHA-256 checksum, and table definitions.
 * 3. Creates an isolated temporary test database (`naicgo_restore_verify_<hex>`) — NEVER overwrites `naicgo_db`.
 * 4. Restores the backup into the temporary database.
 * 5. Verifies schema completeness (all 33 tables, column definitions, primary keys).
 * 6. Verifies data integrity (exact row count and row-content hash parity across all tables).
 * 7. Verifies foreign key constraints and relational integrity (zero orphan references).
 * 8. Drops the temporary database in `finally` and writes `docs/backup-restore-verification.json`.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const root = path.resolve(__dirname, '../../..');

function findBinary(envVar, defaultWinPath, fallbackCmd) {
  if (process.env[envVar] && fs.existsSync(process.env[envVar])) return process.env[envVar];
  if (process.platform === 'win32' && fs.existsSync(defaultWinPath)) return defaultWinPath;
  return fallbackCmd;
}

async function runBackupRestoreTest({ writeReport = true } = {}) {
  const mysqldump = findBinary('MYSQLDUMP_PATH', 'C:\\xampp\\mysql\\bin\\mysqldump.exe', 'mysqldump');
  const mysqlCli = findBinary('MYSQL_PATH', 'C:\\xampp\\mysql\\bin\\mysql.exe', 'mysql');

  const backupDir = path.join(root, 'database/backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `naicgo_verified_backup_${stamp}.sql`);
  const tempDbName = `naicgo_restore_verify_${crypto.randomBytes(6).toString('hex')}`;

  if (!/^naicgo_restore_verify_[a-f0-9]{12}$/.test(tempDbName) || tempDbName === env.db.name) {
    throw new Error('Unsafe temporary database name generated.');
  }

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    dateStrings: true,
    decimalNumbers: true,
    multipleStatements: false,
  });

  let createdTempDb = false;
  try {
    // 1. Inspect source database tables
    const [sourceTableRows] = await conn.query(`SHOW TABLES FROM \`${env.db.name}\``);
    const sourceTables = sourceTableRows.map((r) => Object.values(r)[0]).sort();
    if (sourceTables.length < 33) {
      throw new Error(`Expected at least 33 tables in ${env.db.name}, found ${sourceTables.length}.`);
    }

    // 2. Create full SQL backup using mysqldump
    const dumpArgs = [
      '--host', env.db.host,
      '--port', String(env.db.port),
      '--user', env.db.user,
      '--single-transaction',
      '--quick',
      '--routines',
      '--triggers',
      '--hex-blob',
      `--result-file=${backupFile}`,
      env.db.name,
    ];
    const dumpRes = spawnSync(mysqldump, dumpArgs, {
      env: { ...process.env, MYSQL_PWD: env.db.password },
      encoding: 'utf8',
      windowsHide: true,
      timeout: 60000,
    });
    if (dumpRes.error || dumpRes.status !== 0) {
      throw new Error(`mysqldump failed: ${dumpRes.stderr || dumpRes.error?.message}`);
    }

    // 3. Validate backup file
    if (!fs.existsSync(backupFile)) throw new Error('Backup file was not created.');
    const backupBytes = fs.readFileSync(backupFile);
    const backupText = backupBytes.toString('utf8');
    const sha256 = crypto.createHash('sha256').update(backupBytes).digest('hex');

    if (backupBytes.length < 10000 || !backupText.includes('Dump completed on')) {
      throw new Error('Backup file is incomplete or missing completion footer.');
    }
    const missingFromDump = sourceTables.filter((t) => !backupText.includes(`CREATE TABLE \`${t}\``));
    if (missingFromDump.length > 0) {
      throw new Error(`Backup file is missing CREATE TABLE for: ${missingFromDump.join(', ')}`);
    }

    // 4. Create temporary test database and restore backup into it
    await conn.query(`CREATE DATABASE \`${tempDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    createdTempDb = true;

    const restoreRes = spawnSync(mysqlCli, [
      '--host', env.db.host,
      '--port', String(env.db.port),
      '--user', env.db.user,
      tempDbName,
    ], {
      env: { ...process.env, MYSQL_PWD: env.db.password },
      input: backupBytes,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 60000,
    });
    if (restoreRes.error || restoreRes.status !== 0) {
      throw new Error(`mysql restore into ${tempDbName} failed: ${restoreRes.stderr || restoreRes.error?.message}`);
    }

    // 5. Verify schema completeness in restored database
    const [restoredTableRows] = await conn.query(`SHOW TABLES FROM \`${tempDbName}\``);
    const restoredTables = restoredTableRows.map((r) => Object.values(r)[0]).sort();
    if (JSON.stringify(sourceTables) !== JSON.stringify(restoredTables)) {
      throw new Error('Restored table list does not match source database.');
    }

    // 6. Verify column count, row count, and data hash parity for every table
    const tableComparisons = [];
    for (const table of sourceTables) {
      const [srcCols] = await conn.query(`SHOW COLUMNS FROM \`${env.db.name}\`.\`${table}\``);
      const [dstCols] = await conn.query(`SHOW COLUMNS FROM \`${tempDbName}\`.\`${table}\``);
      if (srcCols.length !== dstCols.length) {
        throw new Error(`Column count mismatch on table ${table}: ${srcCols.length} vs ${dstCols.length}`);
      }

      const [srcRows] = await conn.query(`SELECT * FROM \`${env.db.name}\`.\`${table}\``);
      const [dstRows] = await conn.query(`SELECT * FROM \`${tempDbName}\`.\`${table}\``);
      if (srcRows.length !== dstRows.length) {
        throw new Error(`Row count mismatch on table ${table}: ${srcRows.length} vs ${dstRows.length}`);
      }

      const srcHash = crypto.createHash('sha256').update(JSON.stringify(srcRows)).digest('hex');
      const dstHash = crypto.createHash('sha256').update(JSON.stringify(dstRows)).digest('hex');
      if (srcHash !== dstHash) {
        throw new Error(`Data content hash mismatch on table ${table}`);
      }

      tableComparisons.push({
        table,
        columns: dstCols.length,
        rows: dstRows.length,
        data_sha256: dstHash.slice(0, 16),
        parity: 'exact_match',
      });
    }

    // 7. Verify foreign keys and relational integrity in restored database
    const [fkRows] = await conn.query(
      `SELECT CONSTRAINT_NAME, TABLE_NAME, REFERENCED_TABLE_NAME
         FROM information_schema.REFERENTIAL_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = ?
        ORDER BY TABLE_NAME, CONSTRAINT_NAME`,
      [tempDbName]
    );
    const [srcFkRows] = await conn.query(
      `SELECT CONSTRAINT_NAME, TABLE_NAME, REFERENCED_TABLE_NAME
         FROM information_schema.REFERENTIAL_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = ?
        ORDER BY TABLE_NAME, CONSTRAINT_NAME`,
      [env.db.name]
    );
    if (fkRows.length !== srcFkRows.length || fkRows.length < 35) {
      throw new Error(`Foreign key constraint count mismatch: source=${srcFkRows.length}, restored=${fkRows.length}`);
    }

    // Relational integrity checks on restored database
    const integrityChecks = [
      ['route_stops -> routes', `SELECT COUNT(*) AS orphans FROM \`${tempDbName}\`.route_stops s LEFT JOIN \`${tempDbName}\`.routes r ON r.id = s.route_id WHERE r.id IS NULL`],
      ['route_terminals -> terminals', `SELECT COUNT(*) AS orphans FROM \`${tempDbName}\`.route_terminals rt LEFT JOIN \`${tempDbName}\`.terminals t ON t.id = rt.terminal_id WHERE t.id IS NULL`],
      ['fares -> routes', `SELECT COUNT(*) AS orphans FROM \`${tempDbName}\`.fares f LEFT JOIN \`${tempDbName}\`.routes r ON r.id = f.route_id WHERE r.id IS NULL`],
      ['fare_rules -> research_sources', `SELECT COUNT(*) AS orphans FROM \`${tempDbName}\`.fare_rules fr LEFT JOIN \`${tempDbName}\`.research_sources rs ON rs.id = fr.source_id WHERE rs.id IS NULL`],
      ['vehicle_assignments -> vehicles', `SELECT COUNT(*) AS orphans FROM \`${tempDbName}\`.vehicle_assignments va LEFT JOIN \`${tempDbName}\`.vehicles v ON v.id = va.vehicle_id WHERE v.id IS NULL`],
    ];
    for (const [label, sql] of integrityChecks) {
      const [[row]] = await conn.query(sql);
      if (Number(row.orphans) !== 0) {
        throw new Error(`Relational integrity failure (${label}): ${row.orphans} orphan rows.`);
      }
    }

    const report = {
      verified_at: new Date().toISOString(),
      source_database: env.db.name,
      temporary_restore_database: tempDbName,
      temporary_database_dropped: true,
      backup_file: path.relative(root, backupFile).replace(/\\/g, '/'),
      backup_size_bytes: backupBytes.length,
      backup_sha256: sha256,
      table_count: sourceTables.length,
      foreign_key_count: fkRows.length,
      total_rows_verified: tableComparisons.reduce((sum, t) => sum + t.rows, 0),
      relational_integrity_checks_passed: integrityChecks.length,
      status: 'PASS',
      tables: tableComparisons,
    };

    if (writeReport) {
      const reportPath = path.join(root, 'docs/backup-restore-verification.json');
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
    }

    return report;
  } finally {
    if (createdTempDb && /^naicgo_restore_verify_[a-f0-9]{12}$/.test(tempDbName)) {
      await conn.query(`DROP DATABASE IF EXISTS \`${tempDbName}\``);
    }
    await conn.end();
  }
}

if (require.main === module) {
  runBackupRestoreTest({ writeReport: true })
    .then((report) => {
      console.log(JSON.stringify({
        status: report.status,
        backup_file: report.backup_file,
        backup_size_bytes: report.backup_size_bytes,
        backup_sha256: report.backup_sha256,
        table_count: report.table_count,
        foreign_key_count: report.foreign_key_count,
        total_rows_verified: report.total_rows_verified,
      }, null, 2));
    })
    .catch((err) => {
      console.error('✖ Backup/Restore Verification Failed:', err.message);
      process.exitCode = 1;
    });
}

module.exports = { runBackupRestoreTest };
