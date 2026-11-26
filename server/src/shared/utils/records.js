const { query } = require('../../config/db');
const { ApiError } = require('./http');

/** Build "col = ?" pairs for whitelisted keys present in body. */
function pick(body, keys) {
  const cols = [];
  const vals = [];
  for (const k of keys) {
    if (body[k] !== undefined) {
      cols.push(`${k} = ?`);
      let v = body[k];
      if (v === '') v = null;
      if (typeof v === 'boolean') v = v ? 1 : 0;
      vals.push(v);
    }
  }
  return { cols, vals };
}

async function getOr404(table, id, label) {
  const [row] = await query(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  if (!row) throw ApiError.notFound(`${label} not found.`);
  return row;
}

module.exports = { pick, getOr404 };
