-- Guest-first commerce, independent company carts, public-safe order tracking,
-- business-specific operating models, and structured vehicle inventory.

ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS business_model TEXT NOT NULL DEFAULT 'services'
    CHECK (business_model IN ('hybrid','products','services','vehicles','projects'));

UPDATE companies SET
  business_model = CASE slug
    WHEN 'you-and-i-creation' THEN 'hybrid'
    WHEN 'you-and-i-management' THEN 'services'
    WHEN 'sweep-feet-cleaning-services' THEN 'hybrid'
    WHEN 'you-and-i-autos' THEN 'vehicles'
    WHEN 'structural' THEN 'projects'
    ELSE business_model
  END,
  summary = CASE slug
    WHEN 'you-and-i-autos' THEN 'Car sales: browse available vehicles, specifications, prices and arrange purchase enquiries or inspections.'
    WHEN 'structural' THEN 'Civil engineering: explore capabilities and projects, request site inspections, quotations and project consultations.'
    ELSE summary
  END;

ALTER TABLE company_settings
  ADD COLUMN IF NOT EXISTS whatsapp_booking_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS whatsapp_booking_message TEXT NOT NULL DEFAULT '';

-- A company-scoped cart can belong to a registered customer OR a guest browser
-- session. The guest token is opaque and only its SHA-256 hash is stored.
CREATE TABLE IF NOT EXISTS shopping_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES users(id) ON DELETE CASCADE,
  guest_token_hash CHAR(64),
  currency CHAR(3) NOT NULL DEFAULT 'NGN',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((customer_id IS NOT NULL AND guest_token_hash IS NULL)
      OR (customer_id IS NULL AND guest_token_hash IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_shopping_carts_customer_company
  ON shopping_carts(customer_id, company_id) WHERE customer_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_shopping_carts_guest_company
  ON shopping_carts(guest_token_hash, company_id) WHERE guest_token_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS shopping_cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES shopping_carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cart_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON shopping_cart_items(cart_id);

-- Guest orders are first-class. Tracking uses a random credential whose hash
-- is stored; the raw credential is shown to the customer only at order creation.
ALTER TABLE orders ALTER COLUMN customer_id DROP NOT NULL;
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_phone TEXT,
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS tracking_token_hash CHAR(64),
  ADD COLUMN IF NOT EXISTS tracking_token_expires_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_token
  ON orders(tracking_token_hash) WHERE tracking_token_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_guest_contact
  ON orders(company_id, customer_phone, created_at DESC) WHERE customer_id IS NULL;

CREATE TABLE IF NOT EXISTS order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  customer_message TEXT NOT NULL DEFAULT '',
  internal_note TEXT NOT NULL DEFAULT '',
  is_customer_visible BOOLEAN NOT NULL DEFAULT TRUE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_events_public
  ON order_status_events(order_id, created_at DESC)
  WHERE is_customer_visible = TRUE;

-- Product media and categories are company-scoped; image files live in the
-- configured object-storage provider, not inside PostgreSQL.
CREATE TABLE IF NOT EXISTS product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, slug)
);

CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, media_asset_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_one_primary_image
  ON product_images(product_id) WHERE is_primary = TRUE;

-- Cars are listings with their own enquiry/inspection/sales lifecycle, not
-- generic shippable products in the retail cart.
CREATE TABLE IF NOT EXISTS vehicle_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  trim TEXT NOT NULL DEFAULT '',
  model_year INTEGER NOT NULL CHECK (model_year BETWEEN 1950 AND 2100),
  mileage_km INTEGER CHECK (mileage_km IS NULL OR mileage_km >= 0),
  condition TEXT NOT NULL CHECK (condition IN ('new','used','certified_preowned','other')),
  transmission TEXT NOT NULL DEFAULT '',
  fuel_type TEXT NOT NULL DEFAULT '',
  body_type TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  price NUMERIC(14,2) CHECK (price IS NULL OR price >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN',
  location TEXT NOT NULL DEFAULT '',
  availability TEXT NOT NULL DEFAULT 'available'
    CHECK (availability IN ('available','reserved','sold','unlisted')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, slug)
);

CREATE TABLE IF NOT EXISTS vehicle_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicle_listings(id) ON DELETE CASCADE,
  media_asset_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(vehicle_id, media_asset_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicle_one_primary_image
  ON vehicle_images(vehicle_id) WHERE is_primary = TRUE;
CREATE INDEX IF NOT EXISTS idx_vehicle_public_inventory
  ON vehicle_listings(company_id, availability, is_published, model_year DESC);
