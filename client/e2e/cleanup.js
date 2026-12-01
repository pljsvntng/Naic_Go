import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
export default async function cleanup(){
  const file=path.resolve('../docs/remediation/evidence/e2e-current.json');
  if(!fs.existsSync(file))return;
  const record=JSON.parse(fs.readFileSync(file,'utf8'));
  if(record.cleaned)return;
  if(!/^naicgo_api_test_[a-f0-9]{16}$/.test(record.name))throw Error('Unsafe E2E cleanup target');
  const env=require('../../server/src/config/env'),mysql=require('../../server/node_modules/mysql2/promise');
  if(record.name===env.db.name)throw Error('Refusing to clean installed database');
  const conn=await mysql.createConnection({host:env.db.host,port:env.db.port,user:env.db.user,password:env.db.password});
  try{
    const [accounts]=await conn.query(`SELECT username FROM \`${record.name}\`.users WHERE username='e2e_admin' AND full_name='Synthetic admin' AND role='admin'`);
    if(accounts.length!==1)throw Error('E2E fixture identity does not match');
    await conn.query(`DROP DATABASE \`${record.name}\``);record.cleaned=true;
    fs.writeFileSync(file,JSON.stringify(record,null,2));
  }finally{await conn.end();}
}
