insert into public.themes (name, slug, description, configuration, is_active, sort_order)
values ('Editorial', 'editorial', 'A bold, image-led editorial storefront theme.', '{"schema_version":2}'::jsonb, true, 1)
on conflict (slug) do nothing;

-- Vendbaze storefront customization assets.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('storefront-assets', 'storefront-assets', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 8388608, allowed_mime_types = excluded.allowed_mime_types;

create policy "Merchants can upload their storefront assets"
on storage.objects for insert to authenticated
with check (bucket_id = 'storefront-assets' and (storage.foldername(name))[1] in (select id::text from public.stores where merchant_id = auth.uid()));

create policy "Merchants can update their storefront assets"
on storage.objects for update to authenticated
using (bucket_id = 'storefront-assets' and (storage.foldername(name))[1] in (select id::text from public.stores where merchant_id = auth.uid()))
with check (bucket_id = 'storefront-assets' and (storage.foldername(name))[1] in (select id::text from public.stores where merchant_id = auth.uid()));

create policy "Public can view storefront assets"
on storage.objects for select to public using (bucket_id = 'storefront-assets');

create policy "Merchants can delete their storefront assets"
on storage.objects for delete to authenticated
using (bucket_id = 'storefront-assets' and (storage.foldername(name))[1] in (select id::text from public.stores where merchant_id = auth.uid()));

-- Normalize legacy empty configuration records into the new versioned contract.
update public.storefront_designs
set draft_config = jsonb_build_object(
  'schema_version', 2,
  'appearance', jsonb_build_object('primaryColor','#222222','secondaryColor','#F5F4F0','fontFamily','Plus Jakarta Sans','logoUrl',null),
  'homepage', jsonb_build_object('heroImage',null,'heroHeading','','heroDescription','','ctaLabel','Shop now','ctaUrl','#collection','announcementEnabled',false,'announcementText','Welcome to our store','announcementBackground','#222222','announcementColor','#FFFFFF'),
  'products', jsonb_build_object('columnsDesktop',3,'columnsMobile',2,'imageRatio','portrait','sort','newest','showName',true,'showPrice',true,'showDescription',false),
  'interaction', jsonb_build_object('enabled',false,'channel','instagram','greeting','Hi there! How can we help you today?','position','right')
) || coalesce(draft_config, '{}'::jsonb)
where jsonb_typeof(draft_config) = 'object';

update public.storefront_designs
set published_config = jsonb_build_object(
  'schema_version', 2,
  'appearance', jsonb_build_object('primaryColor','#222222','secondaryColor','#F5F4F0','fontFamily','Plus Jakarta Sans','logoUrl',null),
  'homepage', jsonb_build_object('heroImage',null,'heroHeading','','heroDescription','','ctaLabel','Shop now','ctaUrl','#collection','announcementEnabled',false,'announcementText','Welcome to our store','announcementBackground','#222222','announcementColor','#FFFFFF'),
  'products', jsonb_build_object('columnsDesktop',3,'columnsMobile',2,'imageRatio','portrait','sort','newest','showName',true,'showPrice',true,'showDescription',false),
  'interaction', jsonb_build_object('enabled',false,'channel','instagram','greeting','Hi there! How can we help you today?','position','right')
) || coalesce(published_config, '{}'::jsonb)
where published_config is not null and jsonb_typeof(published_config) = 'object';
