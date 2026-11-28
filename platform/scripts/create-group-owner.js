import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';

const required=['DATABASE_URL','OWNER_NAME','OWNER_PASSWORD'];
for(const key of required) if(!process.env[key]) throw new Error(`${key} is required`);
if(!process.env.OWNER_EMAIL && !process.env.OWNER_PHONE) throw new Error('Set OWNER_EMAIL or OWNER_PHONE');
if(process.env.OWNER_PASSWORD.length<14) throw new Error('OWNER_PASSWORD must be at least 14 characters');

const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:undefined});
const client=await pool.connect();
try {
  await client.query('BEGIN');
  const hash=await bcrypt.hash(process.env.OWNER_PASSWORD,12);
  const created=await client.query(
    `INSERT INTO users(email,phone,password_hash,full_name,account_type)
     VALUES($1,$2,$3,$4,'owner') RETURNING id,email,phone,full_name`,
    [process.env.OWNER_EMAIL?.toLowerCase()||null,process.env.OWNER_PHONE||null,hash,process.env.OWNER_NAME]
  );
  const role=await client.query("SELECT id FROM roles WHERE key='group_owner'");
  if(!role.rowCount) throw new Error('Run database migrations before creating the owner');
  await client.query(
    `INSERT INTO company_memberships(company_id,user_id,role_id)
     SELECT id,$1,$2 FROM companies WHERE is_active=TRUE
     ON CONFLICT(company_id,user_id) DO NOTHING`,
    [created.rows[0].id,role.rows[0].id]
  );
  await client.query('COMMIT');
  process.stdout.write(`Group owner created: ${created.rows[0].email||created.rows[0].phone}\n`);
} catch(error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
