/** @type {import('next').NextConfig} */
export default {
  images: { remotePatterns: [{ protocol: 'https', hostname: 'placehold.co' }, { protocol: 'https', hostname: '**.supabase.co' }] },
  experimental: { serverComponentsExternalPackages: ['exceljs', 'jspdf'] },
};
