import type { Config } from 'tailwindcss';
export default { darkMode: 'class', content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { accent: '#6B1E2E' }, fontFamily: { sans: ['var(--font-inter)'], serif: ['var(--font-playfair)'] } } }, plugins: [] } satisfies Config;
