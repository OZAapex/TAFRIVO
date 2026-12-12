ALTER TABLE public.menu_items
 ADD COLUMN IF NOT EXISTS salad_choices_enabled boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS public.restaurant_salad_options(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
 name_ar text NOT NULL CHECK (char_length(btrim(name_ar)) BETWEEN 2 AND 70),
 name_he text NOT NULL DEFAULT '' CHECK(char_length(name_he)<=70),
 name_en text NOT NULL DEFAULT '' CHECK(char_length(name_en)<=70),
 is_available boolean NOT NULL DEFAULT true,
 sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(restaurant_id,name_ar)
);
CREATE INDEX IF NOT EXISTS restaurant_salad_options_rest_sort ON public.restaurant_salad_options(restaurant_id,sort_order);
ALTER TABLE public.restaurant_salad_options ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.restaurant_salad_options FROM anon,authenticated;
GRANT SELECT ON public.restaurant_salad_options TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.restaurant_salad_options TO authenticated;
CREATE POLICY salad_options_public_read ON public.restaurant_salad_options
 FOR SELECT TO anon,authenticated USING (
 is_available AND EXISTS(SELECT 1 FROM public.restaurants r WHERE r.id=restaurant_id AND r.status='approved' AND r.is_published)
 );
CREATE POLICY salad_options_owner_all ON public.restaurant_salad_options
 FOR ALL TO authenticated USING (
 EXISTS(SELECT 1 FROM public.restaurants r WHERE r.id=restaurant_id
 AND (r.owner_id=(SELECT auth.uid()) OR EXISTS(SELECT 1 FROM public.account_profiles a
 WHERE a.user_id=(SELECT auth.uid()) AND a.role='super_admin')))
 ) WITH CHECK (
 EXISTS(SELECT 1 FROM public.restaurants r WHERE r.id=restaurant_id
 AND (r.owner_id=(SELECT auth.uid()) OR EXISTS(SELECT 1 FROM public.account_profiles a
 WHERE a.user_id=(SELECT auth.uid()) AND a.role='super_admin')))
 );
ALTER TABLE public.pager_order_items ADD COLUMN IF NOT EXISTS salad_names jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.pager_order_items ADD CONSTRAINT pager_salad_names_array CHECK(jsonb_typeof(salad_names)='array' AND jsonb_array_length(salad_names)<=8);
ALTER TABLE public.pager_order_items DROP CONSTRAINT IF EXISTS pager_order_items_order_id_menu_item_id_bread_option_key;
UPDATE public.menu_items SET salad_choices_enabled=true WHERE restaurant_id=(SELECT id FROM public.restaurants WHERE slug='las-vegas') AND bread_choices_enabled;
-- Example toppings for LAS VEGAS, subject to restaurant manager review.
INSERT INTO public.restaurant_salad_options(restaurant_id,name_ar,name_he,name_en,sort_order)
SELECT r.id,x.ar,x.he,x.en,x.ord FROM public.restaurants r CROSS JOIN
 (VALUES
 ('خس','חסה','Lettuce',1),
 ('بندورة','עגבנייה','Tomato',2),
 ('خيار مخلل','מלפפון חמוץ','Pickles',3),
 ('بصل','בצל','Onion',4),
 ('ملفوف','כרוב','Cabbage',5),
 ('حمص','חומוס','Hummus',6),
 ('طحينة','טחינה','Tahini',7),
 ('شطة','חריף','Hot sauce',8),
 ('سلطة عربية','סלט ערבי','Arabic salad',9)
 ) AS x(ar,he,en,ord)
WHERE r.slug='las-vegas'
ON CONFLICT(restaurant_id,name_ar) DO NOTHING;
