-- Enable existing optional salad/topping picker for all LAS VEGAS burgers.
-- Data change was already applied to production on 2026-12-12.
-- This migration records the chosen menu configuration and is safe to repeat.
UPDATE public.menu_items i
SET salad_choices_enabled = true, updated_at = now()
FROM public.menu_categories c
JOIN public.restaurants r ON r.id = c.restaurant_id
WHERE i.category_id = c.id
  AND i.restaurant_id = r.id
  AND r.slug = 'las-vegas'
  AND (c.name_ar = 'برجر' OR c.name_he = 'בורגר')
  AND i.salad_choices_enabled IS DISTINCT FROM true;
