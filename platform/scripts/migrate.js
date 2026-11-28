import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:undefined});
try {
 await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY,applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
 for(const name of ['001_initial_schema.sql','002_operations_and_customer_experience.sql','003_management_two_factor.sql','004_guest_commerce_and_business_models.sql']){
  const done=await pool.query('SELECT 1 FROM schema_migrations WHERE name=$1',[name]); if(done.rowCount)continue;
  const sql=await readFile(path.join(dir,'..','db','migrations',name),'utf8'); const client=await pool.connect();
  try{await client.query('BEGIN');await client.query(sql);await client.query('INSERT INTO schema_migrations(name) VALUES($1)',[name]);await client.query('COMMIT');}
  catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  console.log('Applied',name);
 }
} finally {await pool.end();}
