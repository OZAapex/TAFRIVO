-- Preserve existing category-level RLS and storage rules.
ALTER TABLE public.menu_categories
  ADD COLUMN IF NOT EXISTS image_url text
    CHECK (image_url IS NULL OR (char_length(image_url) <= 2048 AND image_url ~* '^https://'));
COMMENT ON COLUMN public.menu_categories.image_url IS 'Optional public HTTPS category image, editable by the restaurant owner or platform administrator.';
