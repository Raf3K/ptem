-- Perbaikan: variant_price memakai SELECT ... FOR UPDATE sehingga tidak boleh STABLE.
alter function public.variant_price(uuid, integer) volatile;
