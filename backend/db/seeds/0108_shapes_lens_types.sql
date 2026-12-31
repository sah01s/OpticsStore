-- Frame shapes and lens types as categories, so a product can be put in them
-- (admin > Designs > Interest) and customers can filter by them.
INSERT INTO public.categories (category_name, category_slug, description, display_order, category_status, is_trending)
VALUES
  ('Round',        'round',             'Round frames',             10, 'active', false),
  ('Rectangle',    'rectangle',         'Rectangle frames',         11, 'active', false),
  ('Square',       'square',            'Square frames',            12, 'active', false),
  ('Aviator',      'aviator',           'Aviator frames',           13, 'active', false),
  ('Cat-Eye',      'cat-eye',           'Cat-eye frames',           14, 'active', false),
  ('Oval',         'oval',              'Oval frames',              15, 'active', false),
  ('Rimless',      'rimless',           'Rimless frames',           16, 'active', false),
  ('Half-Rim',     'half-rim',          'Half-rim frames',          17, 'active', false),
  ('Transparent Lenses',  'transparent-lens',  'Clear (transparent) lenses',          20, 'active', false),
  ('Colored Lenses',      'colored-lens',      'Colored lenses',                      21, 'active', false),
  ('Blue-Cut Lenses',     'blue-cut-lens',     'Blue light protection lenses',        22, 'active', false),
  ('Photochromic Lenses', 'photochromic-lens', 'Lenses that darken in the sun',       23, 'active', false)
ON CONFLICT (category_slug) DO UPDATE SET category_status = 'active', category_name = EXCLUDED.category_name, display_order = EXCLUDED.display_order;
