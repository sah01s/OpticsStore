-- Who the eyewear is for: Men, Women, Kids (the right side of the header bar).
-- Products are put in one of these in admin > Designs (Interest); kids eyewear goes in Kids.
INSERT INTO public.categories (category_name, category_slug, description, display_order, category_status, is_trending)
VALUES
  ('Men',   'men',   'Eyewear for men',   1, 'active', true),
  ('Women', 'women', 'Eyewear for women', 2, 'active', true),
  ('Kids',  'kids',  'Eyewear for kids',  3, 'active', true)
ON CONFLICT (category_slug) DO UPDATE SET category_status = 'active', category_name = EXCLUDED.category_name;

-- The Kids product page is now the Kids category
UPDATE public.products SET product_status = 'hidden' WHERE product_code = 'KIDS001';
