-- Mengganti URL gambar placeholder (placehold.co) pada data seed dengan gambar lokal di public/images.
-- Jalankan sekali jika database dibuat dari schema.sql versi lama. Gambar yang kamu unggah sendiri TIDAK diubah.
update public.categories set image_url = '/images/categories/' || slug || '.svg' where image_url like 'https://placehold.co/%';
update public.brands set logo_url = '/images/brands/' || slug || '.svg' where logo_url like 'https://placehold.co/%';
update public.banners set image_url = case title
  when 'Step Into the Dark' then '/images/banners/banner-1.svg'
  when 'Midnight Flash Sale' then '/images/banners/banner-2.svg'
  when 'New Arrivals' then '/images/banners/banner-3.svg' else image_url end
 where image_url like 'https://placehold.co/%';
update public.product_images pi
   set image_url = '/images/products/' || lower(p.sku) || '-' || lower(replace(c.name, ' ', '-')) || '-' || pi.sort_order || '.svg'
  from public.products p, public.colors c
 where pi.product_id = p.id and pi.color_id = c.id and p.sku like 'BL-%' and pi.image_url like 'https://placehold.co/%' and pi.sort_order in (1, 2);
update public.site_settings set value = jsonb_set(value, '{logo_url}', '"/logo-black.svg"') where key = 'store' and (value->>'logo_url') is null;
