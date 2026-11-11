
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS download_instructions TEXT;
