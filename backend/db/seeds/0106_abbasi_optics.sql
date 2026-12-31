-- Abbasi Optics store setup. A seed, so on a fresh install it runs AFTER the T-shirt seeds (0100-0105)
-- and switches them off.
-- The 4 store pages: Frames, Lenses, Shades, Kids. The T-shirt products are archived (kept for the
--    database's history, never shown). Each page gets one base product; the eyewear items come in phase 2.

UPDATE public.products SET product_status = 'archived'
WHERE product_type IN ('tshirt','hoodie','sweatshirt','tank_top','sweatpants','long_sleeve');

INSERT INTO public.products (product_code, product_type, product_name, product_slug, description,
                             needs_color, needs_size, production_days_min, production_days_max, product_status)
VALUES
  ('FRAME001', 'frame', 'Eyeglass Frame', 'eyeglass-frame', 'Eyeglass frame. Add lenses made to your prescription.', true, true, 1, 3, 'active'),
  ('LENS001',  'lens',  'Prescription Lenses', 'prescription-lenses', 'Lenses made to your prescription.', false, false, 2, 5, 'active'),
  ('SHADE001', 'shade', 'Sunglasses', 'sunglasses', 'Sunglasses with UV400 protection.', true, true, 1, 2, 'active'),
  ('KIDS001',  'kids',  'Kids Frame', 'kids-frame', 'Strong, comfortable frames for kids.', true, true, 1, 3, 'active')
ON CONFLICT DO NOTHING;

-- T-shirt interests and collections are hidden; eyewear categories come in phase 2
UPDATE public.categories SET category_status = 'inactive';
UPDATE public.collections SET collection_status = 'inactive';

-- No offers for now (admin > Discounts / Promo codes can turn them on later)
UPDATE public.discount_rules SET rule_status = 'paused';
UPDATE public.promo_codes SET status = 'paused', show_on_site = false;
