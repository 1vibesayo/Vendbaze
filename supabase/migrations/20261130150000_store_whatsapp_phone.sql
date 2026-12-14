-- Vendbaze: WhatsApp contact number in General store settings.
-- Checkout reads this field; it is not edited from the Checkout settings page.

ALTER TABLE public.stores
ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT;
