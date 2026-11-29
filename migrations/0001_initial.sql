PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS businesses (
 id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 contact_whatsapp TEXT, active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, full_name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
 password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer',
 business_id TEXT REFERENCES businesses(id), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id), name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', price_minor INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'NGN',
 stock_quantity INTEGER, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS carts (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 business_id TEXT NOT NULL REFERENCES businesses(id), updated_at TEXT NOT NULL, UNIQUE(user_id,business_id)
);
CREATE TABLE IF NOT EXISTS cart_items (
 id TEXT PRIMARY KEY, cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
 product_id TEXT NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 50),
 UNIQUE(cart_id,product_id)
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id),
 business_id TEXT NOT NULL REFERENCES businesses(id), status TEXT NOT NULL, payment_status TEXT NOT NULL DEFAULT 'unpaid',
 currency TEXT NOT NULL, total_minor INTEGER NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS order_items (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 product_id TEXT NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL, unit_price_minor INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS enquiries (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), business_id TEXT NOT NULL REFERENCES businesses(id),
 kind TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
 id TEXT PRIMARY KEY, enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
 sender_user_id TEXT NOT NULL REFERENCES users(id), message TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id,active);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id,created_at);
CREATE INDEX IF NOT EXISTS idx_enquiries_business ON enquiries(business_id,status,created_at);
INSERT OR IGNORE INTO businesses(id,slug,name,description,contact_whatsapp,sort_order) VALUES
 ('creation','creation','YOU & I CREATION','Interior design, decoration, 3D visualization, renovation and home products','2349162534308',1),
 ('management','management','YOU & I MANAGEMENT','Business management, branding, marketing, PR and digital services','2349162534308',2),
 ('sweep','sweep','SWEEP FEET CLEANING SERVICES','Residential and commercial cleaning, fumigation and cleaning products','2349162534308',3),
 ('autos','autos','YOU & I AUTOS','Vehicle listings and sales enquiries','2349162534308',4),
 ('structural','structural','STRUCTURAL','Civil engineering, construction and project consultation','2349162534308',5);
