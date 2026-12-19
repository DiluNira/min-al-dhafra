-- Min Al Dhafra — Idempotent Seed Data for Neon Serverless Postgres
-- Safe to run repeatedly via `DATABASE_URL="postgres://..." npm run db:setup`

-- 1. Three Al Dhafra Productive Family Vendors
INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source)
VALUES
  ('umm-saeed', 'Umm Saeed''s Liwa Kitchen', 'مطبخ أم سعيد في ليوا', 'Dukhoon & Khalas Dates', 'Mezaira''a', '+971500000000', 'LIF-B14-DUK', 'MAD-2026-0142', 'simulated'),
  ('um-rashid', 'Um Rashid''s Sadu Loom', 'نول أم راشد للسدو', 'Al Sadu Crafts', 'Madinat Zayed', '+971500000000', 'LIF-C07-SAD', 'MAD-2026-0098', 'simulated'),
  ('abu-hamdan', 'Al Dhafra Desert Apiary', 'منحل صحراء الظفرة', 'Sidr Honey & Ghee', 'Liwa Oasis', '+971500000000', 'LIF-A19-HNY', 'MAD-2026-0116', 'simulated')
ON CONFLICT (id) DO NOTHING;

-- 2. Default Admin Account (LOCAL DEV SEEDING ONLY — rotate password_hash & phone immediately in production; email: admin@minaldhafra.ae | phone: +971500000000 placeholder, override via ADMIN_WHATSAPP_NUMBER | PIN: 4040)
INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
VALUES
  (
    'usr-admin-dhafra',
    'Al Dhafra Ops Admin',
    '+971500000000',
    'admin@minaldhafra.ae',
    'pbkdf2_sha256$100000$7a9f3e12c8b44019d2e6f5a18c3b7d90$88dac621afa7af824bc50438b691ab23667537555cb671e9b6c813b84c69975b',
    'admin',
    'umm-saeed'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Initial Orders with Exact 80/10/10 Splits (80% Family, 10% Youth Runner, 10% Platform)
INSERT INTO orders (
  id, vendor_id, customer_name, customer_phone, customer_city, item_name,
  total_aed, family_share_aed, runner_share_aed, platform_share_aed,
  status, runner_name, data_source
)
VALUES
  ('ORD-8844', 'umm-saeed', 'Sharjah Tourist', '+971509981122', 'Sharjah', 'Royal Liwa Dukhoon Refill (250g)', 200, 160, 20, 20, 'new', 'Hamdan Al Dhaheri', 'simulated'),
  ('ORD-8843', 'umm-saeed', 'Al Ain Guest', '+971509981123', 'Al Ain', 'Liwa Bezzer Spice & Ghee Duo', 150, 120, 15, 15, 'preparing', 'Khaled Al Mazrouei', 'simulated'),
  ('ORD-8842', 'umm-saeed', 'Jumeirah Family', '+971509981124', 'Dubai (Jumeirah)', '3kg Khalas Dates Gift Box', 180, 144, 18, 18, 'runner_assigned', 'Rashid Al Mansoori', 'simulated'),
  ('ORD-8841', 'umm-saeed', 'Saadiyat Collector', '+971509981125', 'Abu Dhabi (Saadiyat)', 'Royal Liwa Dukhoon + Sidr Honey', 250, 200, 25, 25, 'delivered', 'Khaled Al Mazrouei', 'simulated'),
  ('ORD-8839', 'umm-saeed', 'Marina Visitor', '+971509981128', 'Dubai (Marina)', '2kg Khalas Dates + Emirati Ghee', 220, 176, 22, 22, 'delivered', 'Khaled Al Mazrouei', 'simulated'),
  ('ORD-8836', 'um-rashid', 'Abu Dhabi Patron', '+971509981126', 'Abu Dhabi', 'Handwoven Al Sadu Table Runner (120cm)', 240, 192, 24, 24, 'runner_assigned', 'Rashid Al Mansoori', 'simulated'),
  ('ORD-8833', 'um-rashid', 'Dubai Collector', '+971509981129', 'Dubai', 'Al Sadu Camel Wool Cushion Pair', 180, 144, 18, 18, 'preparing', 'Saif Al Qubaisi', 'simulated'),
  ('ORD-8829', 'um-rashid', 'Downtown Patron', '+971509981130', 'Dubai (Downtown)', 'Al Sadu Heritage Wall Hanging + Tote', 400, 320, 40, 40, 'delivered', 'Rashid Al Mansoori', 'simulated'),
  ('ORD-8835', 'abu-hamdan', 'Dubai Visitor', '+971509981127', 'Dubai', 'Liwa Samr & Sidr Raw Honey Duo (500g)', 220, 176, 22, 22, 'preparing', 'Khaled Al Mazrouei', 'simulated'),
  ('ORD-8831', 'abu-hamdan', 'Abu Dhabi Guest', '+971509981131', 'Abu Dhabi', 'Artisan Mountain Ghee & Honey Jar', 160, 128, 16, 16, 'new', 'Hamdan Al Dhaheri', 'simulated'),
  ('ORD-8827', 'abu-hamdan', 'Al Ain Collector', '+971509981132', 'Al Ain', 'Liwa Sidr Reserve Gift Box (750g)', 300, 240, 30, 30, 'delivered', 'Khaled Al Mazrouei', 'simulated')
ON CONFLICT (id) DO NOTHING;

-- 4. Initial QR Jar & Apple/Google Wallet Passes
INSERT INTO wallet_passes (id, vendor_id, pass_code, holder_phone, reorder_count, data_source)
VALUES
  ('PASS-0142', 'umm-saeed', 'MAD-2026-0142', '+971509981122', 3, 'simulated'),
  ('PASS-0098', 'um-rashid', 'MAD-2026-0098', '+971509981126', 2, 'simulated'),
  ('PASS-0116', 'abu-hamdan', 'MAD-2026-0116', '+971509981127', 1, 'simulated')
ON CONFLICT (id) DO NOTHING;
