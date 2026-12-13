import type { SupabaseClient } from '@supabase/supabase-js';
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// Validasi tipe & ukuran di client; bucket juga membatasi tipe & ukuran di sisi server (lihat schema.sql).
export async function uploadImage(sb: SupabaseClient, bucket: string, folder: string, file: File, maxMb = 5) {
  if (!EXT[file.type]) throw new Error('Format gambar harus JPG, PNG, atau WEBP.');
  if (file.size > maxMb * 1024 * 1024) throw new Error(`Ukuran gambar maksimal ${maxMb} MB.`);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[file.type]}`;
  const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type });
  if (error) throw new Error('Gagal mengunggah gambar. Pastikan kamu login sebagai admin.');
  return { path, url: sb.storage.from(bucket).getPublicUrl(path).data.publicUrl };
}
