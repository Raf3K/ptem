-- Perbaikan: trigger harus BEFORE agar alamat default lama dilepas sebelum unique index diperiksa.
drop trigger if exists trg_single_default_address on public.addresses;
create trigger trg_single_default_address before insert or update of is_default on public.addresses
  for each row when (new.is_default) execute function public.ensure_single_default_address();
