-- Enable existing salad/topping chooser for all ciabatta sandwiches at LAS VEGAS.
-- Already applied to production menu data on 2026-12-12; this is an idempotent record.
UPDATE public.menu_items i
SET salad_choices_enabled=true, updated_at=now()
FROM public.restaurants r
WHERE i.restaurant_id=r.id
  AND r.slug='las-vegas'
  AND (i.name_ar LIKE 'جابيتا%' OR i.name_ar LIKE 'جيبيتا%')
  AND i.salad_choices_enabled IS DISTINCT FROM true;
