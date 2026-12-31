-- Abbasi Optics: Pakistan only, prices in PKR, delivery charge per city, pay by COD / bank / JazzCash / Easypaisa.

-- 1) Ship only to Pakistan
UPDATE public.countries SET is_shipping_enabled = false;
UPDATE public.countries SET is_shipping_enabled = true, display_order = 1 WHERE country_code = 'PK';
UPDATE public.states SET is_active = false WHERE country_code <> 'PK';

-- 2) Provinces / territories and cities
INSERT INTO public.states (country_code, state_code, state_name) VALUES
  ('PK','PB','Punjab'),
  ('PK','SD','Sindh'),
  ('PK','KP','Khyber Pakhtunkhwa'),
  ('PK','BA','Balochistan'),
  ('PK','IS','Islamabad Capital Territory'),
  ('PK','GB','Gilgit-Baltistan'),
  ('PK','JK','Azad Jammu and Kashmir')
ON CONFLICT (country_code, state_code) DO UPDATE SET state_name = EXCLUDED.state_name, is_active = true;

INSERT INTO public.cities (state_id, city_name)
SELECT s.state_id, v.city FROM (VALUES
  ('PB','Lahore'),
  ('PB','Faisalabad'),
  ('PB','Rawalpindi'),
  ('PB','Multan'),
  ('PB','Gujranwala'),
  ('PB','Sialkot'),
  ('PB','Bahawalpur'),
  ('PB','Sargodha'),
  ('PB','Sheikhupura'),
  ('PB','Jhang'),
  ('PB','Rahim Yar Khan'),
  ('PB','Gujrat'),
  ('PB','Kasur'),
  ('PB','Sahiwal'),
  ('PB','Okara'),
  ('PB','Wah Cantt'),
  ('PB','Dera Ghazi Khan'),
  ('PB','Chiniot'),
  ('PB','Kamoke'),
  ('PB','Mandi Bahauddin'),
  ('PB','Jhelum'),
  ('PB','Sadiqabad'),
  ('PB','Khanewal'),
  ('PB','Hafizabad'),
  ('PB','Muzaffargarh'),
  ('PB','Khanpur'),
  ('PB','Attock'),
  ('PB','Vehari'),
  ('PB','Pakpattan'),
  ('PB','Narowal'),
  ('PB','Mianwali'),
  ('PB','Bahawalnagar'),
  ('PB','Lodhran'),
  ('PB','Chakwal'),
  ('PB','Toba Tek Singh'),
  ('PB','Layyah'),
  ('PB','Bhakkar'),
  ('PB','Khushab'),
  ('PB','Rajanpur'),
  ('PB','Murree'),
  ('SD','Karachi'),
  ('SD','Hyderabad'),
  ('SD','Sukkur'),
  ('SD','Larkana'),
  ('SD','Nawabshah'),
  ('SD','Mirpur Khas'),
  ('SD','Jacobabad'),
  ('SD','Shikarpur'),
  ('SD','Khairpur'),
  ('SD','Dadu'),
  ('SD','Thatta'),
  ('SD','Badin'),
  ('SD','Tando Adam'),
  ('SD','Tando Allahyar'),
  ('SD','Umerkot'),
  ('SD','Sanghar'),
  ('SD','Ghotki'),
  ('SD','Kashmore'),
  ('SD','Matiari'),
  ('SD','Jamshoro'),
  ('KP','Peshawar'),
  ('KP','Mardan'),
  ('KP','Abbottabad'),
  ('KP','Swat'),
  ('KP','Mingora'),
  ('KP','Kohat'),
  ('KP','Dera Ismail Khan'),
  ('KP','Bannu'),
  ('KP','Mansehra'),
  ('KP','Nowshera'),
  ('KP','Charsadda'),
  ('KP','Swabi'),
  ('KP','Haripur'),
  ('KP','Chitral'),
  ('KP','Timergara'),
  ('KP','Karak'),
  ('KP','Lakki Marwat'),
  ('KP','Hangu'),
  ('KP','Batkhela'),
  ('KP','Parachinar'),
  ('BA','Quetta'),
  ('BA','Turbat'),
  ('BA','Khuzdar'),
  ('BA','Hub'),
  ('BA','Gwadar'),
  ('BA','Chaman'),
  ('BA','Sibi'),
  ('BA','Zhob'),
  ('BA','Loralai'),
  ('BA','Dera Murad Jamali'),
  ('BA','Kalat'),
  ('BA','Mastung'),
  ('BA','Pishin'),
  ('BA','Nushki'),
  ('IS','Islamabad'),
  ('GB','Gilgit'),
  ('GB','Skardu'),
  ('GB','Hunza'),
  ('GB','Ghizer'),
  ('GB','Chilas'),
  ('JK','Muzaffarabad'),
  ('JK','Mirpur'),
  ('JK','Kotli'),
  ('JK','Bhimber'),
  ('JK','Rawalakot'),
  ('JK','Bagh')
) AS v(code, city)
JOIN public.states s ON s.country_code = 'PK' AND s.state_code = v.code
ON CONFLICT DO NOTHING;


-- 3) Delivery charge per city (empty = the standard charge from admin > Settings)
ALTER TABLE public.cities ADD COLUMN IF NOT EXISTS delivery_charge numeric(10,2) CHECK (delivery_charge IS NULL OR delivery_charge >= 0);

-- 4) Store settings: Rs 400 standard delivery, no free-delivery offer, no express, no sales tax
INSERT INTO public.system_settings (setting_key, setting_value, value_type, description, is_public) VALUES
  ('standard_shipping_price', '400', 'number', 'Standard delivery charge (Rs) for cities without their own charge', true),
  ('free_shipping_threshold', '0', 'number', 'Free delivery over this order amount (Rs); 0 = off', true),
  ('express_shipping_enabled', 'false', 'boolean', 'Offer express delivery', true),
  ('standard_shipping_days', '{"min":3,"max":5}', 'json', 'Delivery days (min/max)', true),
  ('sales_tax_enabled', 'false', 'boolean', 'Charge sales tax at checkout', false),
  ('payment_accounts', '{"bank_name":"","account_title":"","account_number":"","iban":"","jazzcash_number":"","jazzcash_title":"","easypaisa_number":"","easypaisa_title":""}',
   'json', 'Where customers send Bank / JazzCash / Easypaisa payments (shown at checkout)', true)
ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, description = EXCLUDED.description;

-- 5) How each order is paid
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method varchar(20) NOT NULL DEFAULT 'cod'
  CHECK (payment_method IN ('cod','bank_transfer','jazzcash','easypaisa','card'));
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference varchar(80);   -- transaction ID the customer typed


-- 6) Product types of the 4 store pages
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS chk_products_type;
ALTER TABLE public.products ADD CONSTRAINT chk_products_type
  CHECK (product_type IN ('frame','lens','shade','kids','tshirt','hoodie','sweatshirt','tank_top','sweatpants','long_sleeve','top','mug','tote_bag','dtf_transfer','other'));
