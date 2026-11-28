import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { z } from 'zod';
import { randomBytes, createHmac } from 'node:crypto';

 
// Cloudflare Workers cannot start timers during module initialization.
// This lightweight per-isolate limiter uses request-time expiry instead.
const rateLimit = ({ windowMs = 60_000, limit = 100 } = {}) => {
  const buckets = new Map();
  let requestCount = 0;
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) bucket = { count: 0, resetAt: now + windowMs };
    bucket.count += 1;
    buckets.set(key, bucket);
    requestCount += 1;
    if (requestCount % 100 === 0 && buckets.size > 5000) {
      for (const [ip, entry] of buckets) {
        if (entry.resetAt <= now) buckets.delete(ip);
      }
    }
    const remaining = Math.max(0, limit - bucket.count);
    const reset = Math.max(0, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('RateLimit-Policy', `${limit};w=${Math.ceil(windowMs / 1000)}`);
    res.setHeader('RateLimit', `limit=${limit}, remaining=${remaining}, reset=${reset}`);
    if (bucket.count > limit) {
      return res.status(429).json({ error: 'Too many requests, please try again later.' });
    }
    return next();
  };
};

const required = ['DATABASE_URL','JWT_ACCESS_SECRET','JWT_REFRESH_SECRET'];
for (const key of required) if (!process.env[key]) throw new Error(`${key} is required`);
if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
  throw new Error('JWT secrets must each be at least 32 characters');
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined });
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origin = req.get('origin');
  // Same-origin browser requests do not need CORS headers. In particular,
  // never turn an origin mismatch into an application HTTP 500: browsers
  // enforce CORS themselves when a cross-origin response lacks permission.
  if (!origin) return next();
  const requestHost = req.get('host');
  let isAllowed = allowedOrigins.includes(origin);
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host === requestHost) isAllowed = true;
  } catch {}
  if (!isAllowed) return next();
  return cors({ origin: true })(req, res, next);
});
// Parse JSON without body-parser/iconv-lite, whose Node stream bridge is not
// compatible with the Workers runtime. Keep the same 64 KB request limit.
app.use((req, res, next) => {
  const contentType = (req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (req.method === 'GET' || req.method === 'HEAD' || (contentType !== 'application/json' && !contentType.endsWith('+json'))) {
    req.body = {};
    return next();
  }
  let raw = '';
  let size = 0;
  let tooLarge = false;
  req.setEncoding('utf8');
  req.on('data', chunk => {
    size += new TextEncoder().encode(chunk).length;
    if (size > 64 * 1024) {
      tooLarge = true;
      return;
    }
    raw += chunk;
  });
  req.on('end', () => {
    if (tooLarge) return res.status(413).json({ error: 'Request body is too large' });
    if (!raw.trim()) {
      req.body = {};
      return next();
    }
    try {
      req.body = JSON.parse(raw);
      return next();
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body' });
    }
  });
  req.on('error', next);
});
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
    const result = await pool.query('SELECT id,email,phone,full_name,account_type,is_active,two_factor_enabled FROM users WHERE id=$1',[claims.sub]);
    if (!result.rowCount || !result.rows[0].is_active) return res.status(401).json({ error: 'Account unavailable' });
    req.user = result.rows[0];
    next();
  } catch { return res.status(401).json({ error: 'Invalid or expired access token' }); }
};

const b32e=b=>{const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,v=0,o='';for(const x of b){v=(v<<8)|x;bits+=8;while(bits>=5){o+=a[(v>>>(bits-5))&31];bits-=5;}}if(bits)o+=a[(v<<(5-bits))&31];return o};
const b32d=t=>{const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,v=0,o=[];for(const c of t.replace(/=+$/,'').toUpperCase()){const n=a.indexOf(c);if(n<0)throw Error('Invalid secret');v=(v<<5)|n;bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8;}}return Buffer.from(o)};
const totp=(secret,counter)=>{const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));const h=createHmac('sha1',b32d(secret)).update(msg).digest();const o=h[h.length-1]&15;const n=((h[o]&127)<<24)|((h[o+1]&255)<<16)|((h[o+2]&255)<<8)|(h[o+3]&255);return String(n%1000000).padStart(6,'0')};
const verifyTotp=(secret,code)=>/^\d{6}$/.test(String(code||''))&&[-1,0,1].some(d=>totp(secret,Math.floor(Date.now()/30000)+d)===String(code));
const managementTokens=user=>{const {two_factor_secret,...safeUser}=user;return {user:safeUser,accessToken:signAccess(safeUser),refreshToken:signRefresh(safeUser)}};

const optionalAuth = async (req,res,next) => {
  try {
    const token=(req.get('authorization')||'').replace(/^Bearer\s+/i,'');
    if(!token) return next();
    const claims=jwt.verify(token,accessSecret);
    const result=await pool.query('SELECT id,email,phone,full_name,account_type,is_active FROM users WHERE id=$1',[claims.sub]);
    if(!result.rowCount||!result.rows[0].is_active) return res.status(401).json({error:'Account unavailable'});
    req.user=result.rows[0];next();
  } catch { return res.status(401).json({error:'Invalid or expired access token'}); }
};
const companyAccess = permission => async (req,res,next) => {
  try {
    if (!['owner','staff'].includes(req.user.account_type)) return res.status(403).json({ error: 'Management account required' });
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
const publicCompanyDirectory = [
  { slug:'structural', name:'STRUCTURAL', summary:'Company workspace. Business scope and service details to be confirmed by management.' },
  { slug:'sweep-feet-cleaning-services', name:'SWEEP FEET CLEANING SERVICES', summary:'Residential and commercial cleaning, fumigation/pest control, upholstery and rug washing, and cleaning products.' },
  { slug:'you-and-i-autos', name:'YOU & I AUTOS', summary:'Company workspace. Service and inventory details to be configured by management.' },
  { slug:'you-and-i-creation', name:'YOU & I CREATION', summary:'Interior design, decoration, 3D visualisation, space planning, renovation and home/interior products.' },
  { slug:'you-and-i-management', name:'YOU & I MANAGEMENT', summary:'Talent, PR, marketing, branding and digital media.' }
];
app.get('/api/v1/companies', asyncRoute(async (_req,res) => {
  try {
    const result = await pool.query('SELECT slug,name,summary FROM companies WHERE is_active=TRUE ORDER BY name');
    return res.json({ companies: result.rows.length ? result.rows : publicCompanyDirectory });
  } catch (error) {
    // The public directory must remain available even if the catalogue database
    // is temporarily unavailable. Product and order operations still use the DB.
    console.error('Company directory database lookup failed; serving canonical directory:', error);
    return res.json({ companies: publicCompanyDirectory, directoryFallback: true });
  }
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
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const created = await client.query(
      `INSERT INTO users(email,phone,password_hash,full_name,account_type)
       VALUES($1,$2,crypt($3,gen_salt('bf',12)),$4,'customer') RETURNING id,email,phone,full_name,account_type`,
      [v.email?.toLowerCase() || null,v.phone || null,v.password,v.fullName]
    );
    await client.query('INSERT INTO customer_profiles(user_id) VALUES($1)',[created.rows[0].id]);
    await client.query('COMMIT');
    const user = created.rows[0];
    res.status(201).json({ user, accessToken:signAccess(user), refreshToken:signRefresh(user) });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ error:'An account with that email or phone already exists' });
    throw error;
  } finally {
    client.release();
  }
}));
app.post('/api/v1/auth/management-login',rateLimit({windowMs:15*60*1000,limit:5}),asyncRoute(async(req,res)=>{
 const p=z.object({identifier:z.string().trim().min(3).max(254),password:z.string().min(1).max(128)}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:'Email/phone and password are required'});
 const q=await pool.query("SELECT id,email,phone,full_name,account_type,is_active,two_factor_secret,two_factor_enabled FROM users WHERE (lower(email)=lower($1) OR phone=$1) AND account_type IN ('owner','staff') AND password_hash=crypt($2,password_hash) LIMIT 1",[p.data.identifier,p.data.password]);
 if(!q.rowCount||!q.rows[0].is_active)return res.status(401).json({error:'Invalid management sign-in details'});
 const r=q.rows[0],u={id:r.id,email:r.email,phone:r.phone,full_name:r.full_name,account_type:r.account_type};
 if(!r.two_factor_enabled){
  const secret=r.two_factor_secret||b32e(randomBytes(20));
  if(!r.two_factor_secret)await pool.query('UPDATE users SET two_factor_secret=$1 WHERE id=$2',[secret,r.id]);
  const setupToken=jwt.sign({sub:r.id,purpose:'management-2fa-setup'},refreshSecret,{expiresIn:'10m'});
  return res.json({twoFactorSetupRequired:true,setupToken,secret});
 }
 const challengeToken=jwt.sign({sub:r.id,purpose:'management-2fa-challenge'},refreshSecret,{expiresIn:'5m'});
 res.json({twoFactorRequired:true,challengeToken});
}));
app.post('/api/v1/auth/management-2fa/enable',rateLimit({windowMs:15*60*1000,limit:8}),asyncRoute(async(req,res)=>{
 const p=z.object({setupToken:z.string().min(20),code:z.string().length(6)}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:'Setup token and six-digit code required'});
 try{const c=jwt.verify(p.data.setupToken,refreshSecret);if(c.purpose!=='management-2fa-setup')throw Error();
 const q=await pool.query("SELECT id,email,phone,full_name,account_type,two_factor_secret FROM users WHERE id=$1 AND account_type IN ('owner','staff') AND is_active=TRUE",[c.sub]);
 if(!q.rowCount||!q.rows[0].two_factor_secret||!verifyTotp(q.rows[0].two_factor_secret,p.data.code))return res.status(401).json({error:'Authenticator code is incorrect'});
 await pool.query('UPDATE users SET two_factor_enabled=TRUE WHERE id=$1',[c.sub]);return res.json({message:'Two-factor enabled',...managementTokens(q.rows[0])});
 }catch{return res.status(401).json({error:'Setup session expired. Sign in again.'})}
}));
app.post('/api/v1/auth/management-2fa/verify',rateLimit({windowMs:15*60*1000,limit:8}),asyncRoute(async(req,res)=>{
 const p=z.object({challengeToken:z.string().min(20),code:z.string().length(6)}).safeParse(req.body);
 if(!p.success)return res.status(400).json({error:'Challenge token and six-digit code required'});
 try{const c=jwt.verify(p.data.challengeToken,refreshSecret);if(c.purpose!=='management-2fa-challenge')throw Error();
 const q=await pool.query("SELECT id,email,phone,full_name,account_type,two_factor_secret FROM users WHERE id=$1 AND account_type IN ('owner','staff') AND is_active=TRUE AND two_factor_enabled=TRUE",[c.sub]);
 if(!q.rowCount||!verifyTotp(q.rows[0].two_factor_secret,p.data.code))return res.status(401).json({error:'Authenticator code is incorrect'});
 return res.json(managementTokens(q.rows[0]));
 }catch{return res.status(401).json({error:'Verification expired. Sign in again.'})}
}));
app.post('/api/v1/auth/login', rateLimit({ windowMs: 15*60*1000, limit: 20 }), asyncRoute(async (req,res) => {
  const parsed = z.object({ identifier:z.string().trim().min(3).max(254), password:z.string().min(1).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:'Email/phone and password are required' });
  const {identifier,password} = parsed.data;
  const found = await pool.query("SELECT id,email,phone,full_name,account_type,is_active FROM users WHERE (lower(email)=lower($1) OR phone=$1) AND account_type='customer' AND password_hash=crypt($2,password_hash) LIMIT 1",[identifier,password]);
  if (!found.rowCount || !found.rows[0].is_active) {
    return res.status(401).json({ error:'Invalid login details' });
  }
  const user = found.rows[0];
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
app.post('/api/v1/companies/:companySlug/enquiries', optionalAuth, rateLimit({windowMs:15*60*1000,limit:25}), asyncRoute(async (req,res) => {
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
app.post('/api/v1/companies/:companySlug/service-requests', optionalAuth, rateLimit({windowMs:15*60*1000,limit:20}), asyncRoute(async (req,res) => {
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
  let products=[];
  let services=[];
  let servicesUnavailable=false;
  try {
    const result=await pool.query(
      'SELECT id,sku,name,slug,description,category,price,currency,stock_quantity FROM products WHERE company_id=$1 AND is_published=TRUE ORDER BY category,name',
      [company.rows[0].id]
    );
    products=result.rows;
  } catch(error) {
    console.error('Customer product catalogue query failed:',{companySlug:req.params.companySlug,code:error.code,message:error.message,stack:error.stack});
    return res.status(503).json({error:'Products are temporarily unavailable. Please try again shortly.',code:'PRODUCT_CATALOGUE_UNAVAILABLE'});
  }
  try {
    const result=await pool.query(
      'SELECT id,name,slug,description,starting_price,requires_inspection FROM service_offerings WHERE company_id=$1 AND is_published=TRUE ORDER BY name',
      [company.rows[0].id]
    );
    services=result.rows;
  } catch(error) {
    servicesUnavailable=true;
    console.error('Customer service catalogue query failed:',{companySlug:req.params.companySlug,code:error.code,message:error.message,stack:error.stack});
  }
  res.setHeader('Cache-Control','no-store');
  res.json({products,services,servicesUnavailable});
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


const orderSchema=z.object({
  items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(50)})).min(1).max(30),
  deliveryAddress:z.object({
    recipientName:z.string().trim().min(2).max(120),phone:z.string().trim().min(7).max(40),
    line1:z.string().trim().min(3).max(250),line2:z.string().trim().max(250).default(''),
    city:z.string().trim().min(2).max(100),state:z.string().trim().min(2).max(100),
    country:z.string().trim().min(2).max(80).default('Nigeria'),postalCode:z.string().trim().max(20).default('')
  }),
  deliveryFee:z.number().nonnegative().max(10000000).default(0)
});
app.post('/api/v1/companies/:companySlug/orders',auth,rateLimit({windowMs:15*60*1000,limit:15}),asyncRoute(async(req,res)=>{
  if(req.user.account_type!=='customer') return res.status(403).json({error:'Customer account required'});
  const parsed=orderSchema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Please check your order details',details:parsed.error.flatten()});
  const company=await pool.query('SELECT id FROM companies WHERE slug=$1 AND is_active=TRUE',[req.params.companySlug]);
  if(!company.rowCount) return res.status(404).json({error:'Company not found'});
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const orderLines=[];let subtotal=0;
    for(const item of parsed.data.items){
      const found=await client.query(
        'SELECT id,name,price,currency,stock_quantity FROM products WHERE id=$1 AND company_id=$2 AND is_published=TRUE FOR UPDATE',
        [item.productId,company.rows[0].id]);
      if(!found.rowCount) throw Object.assign(new Error('A selected product is unavailable'),{status:409});
      const product=found.rows[0];
      if(product.stock_quantity!==null && product.stock_quantity<item.quantity) throw Object.assign(new Error('Insufficient stock for '+product.name),{status:409});
      const unit=Number(product.price),line=unit*item.quantity;
      if(!Number.isFinite(line)||line<0) throw Object.assign(new Error('Invalid product price'),{status:409});
      subtotal+=line;orderLines.push({product,...item,unit,line});
    }
    const currency=orderLines[0].product.currency;
    if(orderLines.some(x=>x.product.currency!==currency)) throw Object.assign(new Error('Products with different currencies cannot be combined'),{status:400});
    const deliveryFee=parsed.data.deliveryFee,total=subtotal+deliveryFee;
    const orderNumber='YI-'+Date.now().toString(36).toUpperCase()+'-'+randomBytes(3).toString('hex').toUpperCase();
    const order=await client.query(
      `INSERT INTO orders(order_number,company_id,customer_id,subtotal,delivery_fee,total,currency,delivery_address)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,order_number,status,subtotal,delivery_fee,total,currency,created_at`,
      [orderNumber,company.rows[0].id,req.user.id,subtotal,deliveryFee,total,currency,JSON.stringify(parsed.data.deliveryAddress)]);
    for(const line of orderLines){
      await client.query('INSERT INTO order_items(order_id,product_id,product_name,quantity,unit_price,line_total) VALUES($1,$2,$3,$4,$5,$6)',
        [order.rows[0].id,line.product.id,line.product.name,line.quantity,line.unit,line.line]);
    }
    await client.query('INSERT INTO activity_log(company_id,actor_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,$4,$5,$6)',
      [company.rows[0].id,req.user.id,'order.created','order',order.rows[0].id,JSON.stringify({orderNumber,total,currency})]);
    await client.query('COMMIT');
    res.status(201).json({message:'Order created. Payment is not yet collected and inventory is not deducted until payment is verified.',order:order.rows[0],items:orderLines.map(x=>({name:x.product.name,quantity:x.quantity,unitPrice:x.unit,lineTotal:x.line}))});
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}));
app.get('/api/v1/me/orders',auth,asyncRoute(async(req,res)=>{
  const result=await pool.query(
    `SELECT o.id,o.order_number,o.status,o.subtotal,o.delivery_fee,o.total,o.currency,o.created_at,c.name AS company_name,c.slug AS company_slug,
      COALESCE(json_agg(json_build_object('name',i.product_name,'quantity',i.quantity,'unitPrice',i.unit_price,'lineTotal',i.line_total))
      FILTER(WHERE i.id IS NOT NULL),'[]'::json) AS items
     FROM orders o JOIN companies c ON c.id=o.company_id LEFT JOIN order_items i ON i.order_id=o.id
     WHERE o.customer_id=$1 GROUP BY o.id,c.name,c.slug ORDER BY o.created_at DESC LIMIT 100`,[req.user.id]);
  res.json({orders:result.rows});
}));
app.get('/api/v1/me/service-requests',auth,asyncRoute(async(req,res)=>{
  const result=await pool.query(
    'SELECT reference,service_type,description,status,inspection_required,inspection_fee,quoted_amount,payment_plan,created_at,updated_at FROM service_requests WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 100',[req.user.id]);
  res.json({requests:result.rows});
}));
const bookingSchema=z.object({
  serviceOfferingId:z.string().uuid().optional(),customerName:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(7).max(40),scheduledAt:z.string().datetime().optional(),
  location:z.object({address:z.string().trim().max(300).default(''),city:z.string().trim().max(100).default(''),state:z.string().trim().max(100).default('')}).default({}),
  notes:z.string().trim().max(2000).default('')
});
app.post('/api/v1/companies/:companySlug/bookings',optionalAuth,rateLimit({windowMs:15*60*1000,limit:20}),asyncRoute(async(req,res)=>{
  const parsed=bookingSchema.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Please check the booking details',details:parsed.error.flatten()});
  const company=await pool.query('SELECT id FROM companies WHERE slug=$1 AND is_active=TRUE',[req.params.companySlug]);
  if(!company.rowCount)return res.status(404).json({error:'Company not found'});
  const v=parsed.data;
  if(v.serviceOfferingId){
    const service=await pool.query('SELECT id FROM service_offerings WHERE id=$1 AND company_id=$2 AND is_published=TRUE',[v.serviceOfferingId,company.rows[0].id]);
    if(!service.rowCount)return res.status(404).json({error:'Service offering not found'});
  }
  const reference='YI-BK-'+randomBytes(5).toString('hex').toUpperCase();
  const result=await pool.query(
    `INSERT INTO bookings(company_id,customer_id,service_offering_id,reference,customer_name,phone,scheduled_at,location,notes)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING reference,status,created_at`,
    [company.rows[0].id,req.user?.id||null,v.serviceOfferingId||null,reference,v.customerName,v.phone,v.scheduledAt||null,JSON.stringify(v.location),v.notes]);
  res.status(201).json({message:'Booking request received. The team will confirm the appointment.',booking:result.rows[0]});
}));


app.get('/api/v1/companies/:companySlug/orders',auth,companyAccess('orders.manage'),asyncRoute(async(req,res)=>{
  const result=await pool.query(
    `SELECT o.id,o.order_number,o.status,o.subtotal,o.delivery_fee,o.total,o.currency,o.created_at,
      u.full_name AS customer_name,u.phone,u.email,
      COALESCE(json_agg(json_build_object('name',i.product_name,'quantity',i.quantity,'unitPrice',i.unit_price,'lineTotal',i.line_total))
      FILTER(WHERE i.id IS NOT NULL),'[]'::json) AS items
     FROM orders o JOIN users u ON u.id=o.customer_id LEFT JOIN order_items i ON i.order_id=o.id
     WHERE o.company_id=$1 GROUP BY o.id,u.full_name,u.phone,u.email ORDER BY o.created_at DESC LIMIT 150`,[req.company.id]);
  res.json({orders:result.rows});
}));
app.patch('/api/v1/companies/:companySlug/orders/:orderId',auth,companyAccess('orders.manage'),asyncRoute(async(req,res)=>{
  const parsed=z.object({status:z.enum(['processing','ready','shipped','delivered','cancelled'])}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid order status. Payment status can only be changed by verified payment processing.'});
  const updated=await pool.query(
    'UPDATE orders SET status=$1,updated_at=NOW() WHERE id=$2 AND company_id=$3 AND status NOT IN (\'pending_payment\',\'cancelled\',\'refunded\') RETURNING id,order_number,status,updated_at',
    [parsed.data.status,req.params.orderId,req.company.id]);
  if(!updated.rowCount)return res.status(404).json({error:'Eligible order not found'});
  await pool.query('INSERT INTO activity_log(company_id,actor_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,$4,$5,$6)',
    [req.company.id,req.user.id,'order.status_changed','order',req.params.orderId,JSON.stringify({status:parsed.data.status})]);
  res.json({order:updated.rows[0]});
}));
app.get('/api/v1/companies/:companySlug/service-requests',auth,companyAccess('projects.manage'),asyncRoute(async(req,res)=>{
  const result=await pool.query(
    'SELECT id,reference,customer_name,phone,service_type,description,service_location,inspection_required,inspection_fee,quoted_amount,payment_plan,status,created_at FROM service_requests WHERE company_id=$1 ORDER BY created_at DESC LIMIT 150',[req.company.id]);
  res.json({requests:result.rows});
}));
app.patch('/api/v1/companies/:companySlug/service-requests/:requestId',auth,companyAccess('projects.manage'),asyncRoute(async(req,res)=>{
  const parsed=z.object({
    status:z.enum(['received','reviewing','inspection_scheduled','quoted','approved','in_progress','completed','cancelled']).optional(),
    inspectionFee:z.number().nonnegative().optional(),quotedAmount:z.number().nonnegative().optional(),
    paymentPlan:z.enum(['full_upfront','60_30_10','custom']).optional()
  }).refine(v=>Object.keys(v).length>0).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Provide a valid service request update'});
  const v=parsed.data;
  const updated=await pool.query(
    `UPDATE service_requests SET status=COALESCE($1,status),inspection_fee=COALESCE($2,inspection_fee),
      quoted_amount=COALESCE($3,quoted_amount),payment_plan=COALESCE($4,payment_plan),updated_at=NOW()
     WHERE id=$5 AND company_id=$6 RETURNING id,reference,status,inspection_fee,quoted_amount,payment_plan,updated_at`,
    [v.status||null,v.inspectionFee??null,v.quotedAmount??null,v.paymentPlan||null,req.params.requestId,req.company.id]);
  if(!updated.rowCount)return res.status(404).json({error:'Service request not found'});
  await pool.query('INSERT INTO activity_log(company_id,actor_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,$4,$5,$6)',
    [req.company.id,req.user.id,'service_request.updated','service_request',req.params.requestId,JSON.stringify(v)]);
  res.json({request:updated.rows[0]});
}));


app.get('/api/v1/companies/:companySlug/products',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const result=await pool.query(
    'SELECT id,sku,name,slug,description,category,price,currency,stock_quantity,is_published,created_at FROM products WHERE company_id=$1 ORDER BY created_at DESC',
    [req.company.id]);
  res.json({products:result.rows});
}));
app.get('/api/v1/companies/:companySlug/service-offerings',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const result=await pool.query(
    'SELECT id,name,slug,description,starting_price,requires_inspection,is_published,created_at FROM service_offerings WHERE company_id=$1 ORDER BY created_at DESC',
    [req.company.id]);
  res.json({services:result.rows});
}));
const productInput=z.object({
  sku:z.string().trim().max(80).optional(),name:z.string().trim().min(2).max(180),
  slug:z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description:z.string().trim().max(5000).default(''),category:z.string().trim().min(2).max(100),
  price:z.number().nonnegative(),currency:z.string().length(3).default('NGN'),
  stockQuantity:z.number().int().nonnegative().nullable().optional(),isPublished:z.boolean().default(false)
});
app.post('/api/v1/companies/:companySlug/products',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const parsed=productInput.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid product details',details:parsed.error.flatten()});
  const v=parsed.data;
  try{
    const result=await pool.query(
      `INSERT INTO products(company_id,sku,name,slug,description,category,price,currency,stock_quantity,is_published)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id,sku,name,slug,price,currency,stock_quantity,is_published`,
      [req.company.id,v.sku||null,v.name,v.slug,v.description,v.category,v.price,v.currency.toUpperCase(),v.stockQuantity??null,v.isPublished]);
    res.status(201).json({product:result.rows[0]});
  }catch(error){if(error.code==='23505')return res.status(409).json({error:'A product with this SKU or URL name already exists'});throw error;}
}));
app.patch('/api/v1/companies/:companySlug/products/:productId',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const parsed=productInput.partial().safeParse(req.body);if(!parsed.success||!Object.keys(parsed.data||{}).length)return res.status(400).json({error:'Provide valid product fields'});
  const v=parsed.data;
  const updated=await pool.query(
    `UPDATE products SET sku=COALESCE($1,sku),name=COALESCE($2,name),slug=COALESCE($3,slug),description=COALESCE($4,description),
      category=COALESCE($5,category),price=COALESCE($6,price),currency=COALESCE($7,currency),
      stock_quantity=CASE WHEN $8 THEN $9 ELSE stock_quantity END,is_published=COALESCE($10,is_published),updated_at=NOW()
     WHERE id=$11 AND company_id=$12 RETURNING id,sku,name,slug,price,currency,stock_quantity,is_published`,
    [v.sku??null,v.name??null,v.slug??null,v.description??null,v.category??null,v.price??null,v.currency?.toUpperCase()??null,
     Object.hasOwn(v,'stockQuantity'),v.stockQuantity??null,v.isPublished??null,req.params.productId,req.company.id]);
  if(!updated.rowCount)return res.status(404).json({error:'Product not found'});
  res.json({product:updated.rows[0]});
}));
const serviceInput=z.object({
  name:z.string().trim().min(2).max(180),slug:z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description:z.string().trim().max(5000).default(''),startingPrice:z.number().nonnegative().nullable().optional(),
  requiresInspection:z.boolean().default(false),isPublished:z.boolean().default(false)
});
app.post('/api/v1/companies/:companySlug/service-offerings',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const parsed=serviceInput.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid service details',details:parsed.error.flatten()});
  const v=parsed.data;
  try{
    const result=await pool.query(
      `INSERT INTO service_offerings(company_id,name,slug,description,starting_price,requires_inspection,is_published)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,name,slug,starting_price,requires_inspection,is_published`,
      [req.company.id,v.name,v.slug,v.description,v.startingPrice??null,v.requiresInspection,v.isPublished]);
    res.status(201).json({service:result.rows[0]});
  }catch(error){if(error.code==='23505')return res.status(409).json({error:'A service with this URL name already exists'});throw error;}
}));
app.patch('/api/v1/companies/:companySlug/service-offerings/:serviceId',auth,companyAccess('catalogue.manage'),asyncRoute(async(req,res)=>{
  const parsed=serviceInput.partial().safeParse(req.body);
  if(!parsed.success||!Object.keys(parsed.data||{}).length)return res.status(400).json({error:'Provide valid service fields'});
  const v=parsed.data;
  const updated=await pool.query(
    `UPDATE service_offerings SET name=COALESCE($1,name),slug=COALESCE($2,slug),description=COALESCE($3,description),
      starting_price=CASE WHEN $4 THEN $5 ELSE starting_price END,
      requires_inspection=COALESCE($6,requires_inspection),is_published=COALESCE($7,is_published),updated_at=NOW()
     WHERE id=$8 AND company_id=$9 RETURNING id,name,slug,starting_price,requires_inspection,is_published`,
    [v.name??null,v.slug??null,v.description??null,Object.hasOwn(v,'startingPrice'),v.startingPrice??null,
     v.requiresInspection??null,v.isPublished??null,req.params.serviceId,req.company.id]);
  if(!updated.rowCount)return res.status(404).json({error:'Service offering not found'});
  res.json({service:updated.rows[0]});
}));


app.use((err,_req,res,_next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error:status >= 500 ? 'An unexpected server error occurred' : err.message });
});
export default app;

