import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';

const required = ['DATABASE_URL','JWT_ACCESS_SECRET','JWT_REFRESH_SECRET'];
for (const key of required) if (!process.env[key]) throw new Error(`${key} is required`);
if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
  throw new Error('JWT secrets must each be at least 32 characters');
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined });
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean);
if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) throw new Error('CORS_ORIGINS must be configured in production');
app.use(cors({ origin(origin, done) {
  if (!origin || allowedOrigins.includes(origin)) return done(null, true);
  return done(new Error('Origin not allowed'));
}}));
app.use(express.json({ limit: '64kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: true, legacyHeaders: false }));

const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;
const signAccess = user => jwt.sign({ sub: user.id, type: user.account_type }, accessSecret, { expiresIn: '15m' });
const signRefresh = user => jwt.sign({ sub: user.id, type: 'refresh', nonce: randomBytes(16).toString('hex') }, refreshSecret, { expiresIn: '30d' });
const auth = async (req,res,next) => {
  try {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i,'');
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    const claims = jwt.verify(token, accessSecret);
    const result = await pool.query('SELECT id,email,phone,full_name,account_type,is_active FROM users WHERE id=$1',[claims.sub]);
    if (!result.rowCount || !result.rows[0].is_active) return res.status(401).json({ error: 'Account unavailable' });
    req.user = result.rows[0];
    next();
  } catch { return res.status(401).json({ error: 'Invalid or expired access token' }); }
};
const companyAccess = permission => async (req,res,next) => {
  try {
    const company = await pool.query(
      `SELECT c.id,c.slug,c.name,r.key AS role_key, bool_or(p.key=$3) AS allowed
       FROM companies c
       JOIN company_memberships m ON m.company_id=c.id AND m.user_id=$2
       JOIN roles r ON r.id=m.role_id
       LEFT JOIN role_permissions rp ON rp.role_id=r.id
       LEFT JOIN permissions p ON p.id=rp.permission_id
       WHERE c.slug=$1 AND c.is_active=TRUE
       GROUP BY c.id,r.key`,
      [req.params.companySlug,req.user.id,permission]
    );
    if (!company.rowCount) return res.status(403).json({ error: 'No access to this company workspace' });
    if (!company.rows[0].allowed && company.rows[0].role_key !== 'group_owner') return res.status(403).json({ error: 'Permission denied' });
    req.company = company.rows[0];
    next();
  } catch (error) { next(error); }
};
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);

app.get('/health', asyncRoute(async (_req,res) => {
  await pool.query('SELECT 1');
  res.json({ status:'ok', service:'you-i-group-platform-api', database:'connected' });
}));
app.get('/api/v1/companies', asyncRoute(async (_req,res) => {
  const result = await pool.query('SELECT slug,name,summary FROM companies WHERE is_active=TRUE ORDER BY name');
  res.json({ companies: result.rows });
}));

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).optional(),
  phone: z.string().trim().min(7).max(40).optional(),
  password: z.string().min(10).max(128)
}).refine(v => v.email || v.phone, { message:'Email or phone is required' });
app.post('/api/v1/auth/register', rateLimit({ windowMs: 60*60*1000, limit: 10 }), asyncRoute(async (req,res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:'Invalid registration details', details:parsed.error.flatten() });
  const v = parsed.data;
  const passwordHash = await bcrypt.hash(v.password, 12);
  try {
    const created = await pool.query(
      `INSERT INTO users(email,phone,password_hash,full_name,account_type)
       VALUES($1,$2,$3,$4,'customer') RETURNING id,email,phone,full_name,account_type`,
      [v.email?.toLowerCase() || null,v.phone || null,passwordHash,v.fullName]
    );
    await pool.query('INSERT INTO customer_profiles(user_id) VALUES($1)',[created.rows[0].id]);
    const user = created.rows[0];
    res.status(201).json({ user, accessToken:signAccess(user), refreshToken:signRefresh(user) });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error:'An account with that email or phone already exists' });
    throw error;
  }
}));
app.post('/api/v1/auth/login', rateLimit({ windowMs: 15*60*1000, limit: 20 }), asyncRoute(async (req,res) => {
  const parsed = z.object({ identifier:z.string().trim().min(3).max(254), password:z.string().min(1).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:'Email/phone and password are required' });
  const {identifier,password} = parsed.data;
  const found = await pool.query('SELECT id,email,phone,full_name,account_type,password_hash,is_active FROM users WHERE lower(email)=lower($1) OR phone=$1 LIMIT 1',[identifier]);
  if (!found.rowCount || !found.rows[0].is_active || !(await bcrypt.compare(password,found.rows[0].password_hash))) {
    return res.status(401).json({ error:'Invalid login details' });
  }
  const {password_hash,...user} = found.rows[0];
  res.json({ user, accessToken:signAccess(user), refreshToken:signRefresh(user) });
}));
app.post('/api/v1/auth/refresh', asyncRoute(async (req,res) => {
  const parsed = z.object({ refreshToken:z.string().min(20) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:'Refresh token required' });
  try {
    const claims = jwt.verify(parsed.data.refreshToken,refreshSecret);
    if (claims.type !== 'refresh') throw new Error('Wrong token type');
    const found = await pool.query('SELECT id,email,phone,full_name,account_type,is_active FROM users WHERE id=$1',[claims.sub]);
    if (!found.rowCount || !found.rows[0].is_active) return res.status(401).json({ error:'Account unavailable' });
    res.json({ accessToken:signAccess(found.rows[0]), refreshToken:signRefresh(found.rows[0]) });
  } catch { res.status(401).json({ error:'Invalid or expired refresh token' }); }
}));
app.get('/api/v1/me', auth, (req,res) => res.json({ user:req.user }));

const enquirySchema = z.object({
  customerName:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(7).max(40),
  email:z.string().trim().email().max(254).optional().or(z.literal('')),
  type:z.enum(['product','service','both','general','vehicle','project']),
  details:z.string().trim().max(4000).default(''),
  location:z.string().trim().max(250).default(''),
  budget:z.number().nonnegative().optional()
});
app.post('/api/v1/companies/:companySlug/enquiries', rateLimit({windowMs:15*60*1000,limit:25}), asyncRoute(async (req,res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error:'Please check the enquiry details',details:parsed.error.flatten()});
  const company = await pool.query('SELECT id FROM companies WHERE slug=$1 AND is_active=TRUE',[req.params.companySlug]);
  if (!company.rowCount) return res.status(404).json({error:'Company not found'});
  const v = parsed.data;
  const result = await pool.query(
    `INSERT INTO enquiries(company_id,customer_id,customer_name,phone,email,enquiry_type,details,location,budget)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,status,created_at`,
    [company.rows[0].id,req.user?.id || null,v.customerName,v.phone,v.email || null,v.type,v.details,v.location,v.budget ?? null]
  );
  res.status(201).json({message:'Your enquiry has been received. The team will review it and follow up.',enquiry:result.rows[0]});
}));

app.get('/api/v1/companies/:companySlug/workspace', auth, companyAccess('company.read'), (req,res) => {
  res.json({ company:req.company, message:'Company workspace access verified' });
});


const serviceRequestSchema = z.object({
  customerName:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(7).max(40),
  serviceType:z.string().trim().min(2).max(120),
  description:z.string().trim().max(4000).default(''),
  location:z.object({address:z.string().trim().max(300).default(''),city:z.string().trim().max(100).default(''),state:z.string().trim().max(100).default('')}).default({}),
  inspectionRequired:z.boolean().default(false)
});
app.post('/api/v1/companies/:companySlug/service-requests', rateLimit({windowMs:15*60*1000,limit:20}), asyncRoute(async (req,res) => {
  const parsed=serviceRequestSchema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Please check the service request details',details:parsed.error.flatten()});
  const company=await pool.query('SELECT id FROM companies WHERE slug=$1 AND is_active=TRUE',[req.params.companySlug]);
  if(!company.rowCount) return res.status(404).json({error:'Company not found'});
  const v=parsed.data;
  const reference='YI-SR-'+randomBytes(5).toString('hex').toUpperCase();
  const created=await pool.query(
    `INSERT INTO service_requests(company_id,customer_id,reference,customer_name,phone,service_type,description,service_location,inspection_required)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,reference,status,created_at`,
    [company.rows[0].id,req.user?.id || null,reference,v.customerName,v.phone,v.serviceType,v.description,JSON.stringify(v.location),v.inspectionRequired]
  );
  res.status(201).json({message:'Your service request has been received.',request:created.rows[0]});
}));
app.get('/api/v1/companies/:companySlug/catalogue', asyncRoute(async (req,res) => {
  const company=await pool.query('SELECT id FROM companies WHERE slug=$1 AND is_active=TRUE',[req.params.companySlug]);
  if(!company.rowCount) return res.status(404).json({error:'Company not found'});
  const [products,services]=await Promise.all([
    pool.query('SELECT id,sku,name,slug,description,category,price,currency,stock_quantity FROM products WHERE company_id=$1 AND is_published=TRUE ORDER BY category,name',[company.rows[0].id]),
    pool.query('SELECT id,name,slug,description,starting_price,requires_inspection FROM service_offerings WHERE company_id=$1 AND is_published=TRUE ORDER BY name',[company.rows[0].id])
  ]);
  res.json({products:products.rows,services:services.rows});
}));
app.get('/api/v1/companies/:companySlug/enquiries', auth, companyAccess('enquiries.manage'), asyncRoute(async (req,res) => {
  const result=await pool.query(
    `SELECT id,customer_name,phone,email,enquiry_type,details,location,budget,status,created_at
     FROM enquiries WHERE company_id=$1 ORDER BY created_at DESC LIMIT 100`,[req.company.id]
  );
  res.json({enquiries:result.rows});
}));
app.patch('/api/v1/companies/:companySlug/enquiries/:enquiryId', auth, companyAccess('enquiries.manage'), asyncRoute(async (req,res) => {
  const parsed=z.object({status:z.enum(['new','qualified','contacted','proposal_sent','converted','closed'])}).safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Invalid enquiry status'});
  const updated=await pool.query(
    'UPDATE enquiries SET status=$1,updated_at=NOW() WHERE id=$2 AND company_id=$3 RETURNING id,status,updated_at',
    [parsed.data.status,req.params.enquiryId,req.company.id]
  );
  if(!updated.rowCount) return res.status(404).json({error:'Enquiry not found'});
  await pool.query('INSERT INTO activity_log(company_id,actor_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,$4,$5,$6)',
    [req.company.id,req.user.id,'enquiry.status_changed','enquiry',req.params.enquiryId,JSON.stringify({status:parsed.data.status})]);
  res.json({enquiry:updated.rows[0]});
}));

app.use((err,_req,res,_next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error:status >= 500 ? 'An unexpected server error occurred' : err.message });
});
const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`YOU & I Group API listening on ${port}`));
