#!/usr/bin/env python3
"""Membuat gambar ilustrasi placeholder BLACK LOVE ke public/images.
Jalankan dari root proyek:  python3 scripts/generate-images.py   (PNG ikon/OG butuh: pip install cairosvg)
Ganti hasilnya dengan foto asli sesuai PANDUAN-GAMBAR.md."""
import os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PUB = os.path.join(ROOT, 'public'); IMG = os.path.join(PUB, 'images'); APP = os.path.join(ROOT, 'src', 'app')
for d in ['products', 'categories', 'brands', 'banners', 'ui']: os.makedirs(os.path.join(IMG, d), exist_ok=True)
FONT = "Inter, Helvetica, Arial, sans-serif"

def rgb(h): h = h.lstrip('#'); return [int(h[i:i+2], 16) for i in (0, 2, 4)]
def hexc(c): return '#%02x%02x%02x' % tuple(max(0, min(255, int(x))) for x in c)
def shade(h, f):  # f<0 gelapkan, f>0 terangkan
    c = rgb(h); t = 255 if f > 0 else 0; return hexc([x + (t - x) * abs(f) for x in c])
def lum(h): r, g, b = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255

COLORS = {'Hitam': '#111111', 'Putih': '#FFFFFF', 'Abu-abu': '#808080', 'Merah Marun': '#6B1E2E', 'Navy': '#1F2A44', 'Cokelat': '#5B3A29'}
cslug = lambda n: n.lower().replace(' ', '-')

def shoe(kind, base):
    up = base; light = shade(base, .28); st = shade(base, -.55); l = lum(base)
    sole = '#e9e9e9' if l < .75 else '#cfcfcf'; accent = '#ffffff' if l < .5 else '#1a1a1a'; lace = '#ffffff' if l < .7 else '#9a9a9a'
    S = f'stroke="{st}" stroke-width="4" stroke-linejoin="round"'
    def laces(x0, y0, n, dx, dy):
        return ''.join(f'<line x1="{x0+i*dx-14}" y1="{y0+i*dy+9}" x2="{x0+i*dx+14}" y2="{y0+i*dy-9}" stroke="{lace}" stroke-width="7" stroke-linecap="round"/>' for i in range(n))
    if kind == 'sneaker':
        return (f'<path d="M108 462 L708 462 Q712 520 650 524 L170 524 Q108 520 108 462Z" fill="{sole}" {S}/>'
          f'<path d="M132 462 L132 352 Q132 322 165 320 L262 312 Q305 304 335 272 Q355 252 385 252 L478 332 Q528 366 604 386 Q694 402 708 462Z" fill="{up}" {S}/>'
          f'<path d="M560 382 Q690 402 708 462 L566 462 Q580 420 560 382Z" fill="{light}" opacity=".55"/>'
          f'<path d="M338 268 L372 214 Q392 206 402 226 L392 292Z" fill="{light}" {S}/>{laces(412,296,5,26,18)}'
          f'<path d="M196 438 Q310 386 446 420" stroke="{accent}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M214 456 Q320 412 440 440" stroke="{accent}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>')
    if kind == 'high':
        return (f'<path d="M104 452 L712 452 Q716 528 652 530 L168 530 Q104 526 104 452Z" fill="{sole}" {S}/>'
          f'<path d="M130 452 L126 205 Q126 182 156 182 L322 182 L338 252 Q378 262 420 298 Q520 366 604 388 Q694 404 708 452Z" fill="{up}" {S}/>'
          f'<path d="M126 224 L322 224" stroke="{st}" stroke-width="4"/><circle cx="196" cy="320" r="30" fill="{accent}" opacity=".92"/>'
          f'<path d="M560 384 Q690 404 708 452 L566 452 Q580 420 560 384Z" fill="{light}" opacity=".55"/>{laces(352,262,6,26,17)}')
    if kind == 'run':
        return (f'<path d="M98 468 Q100 530 176 530 L650 530 Q716 530 718 468 L718 446 L112 446Z" fill="{sole}" {S}/>'
          f'<path d="M132 458 L136 350 Q140 324 172 322 L252 318 Q302 312 338 286 Q362 270 396 278 L520 346 Q604 382 694 412 Q714 432 708 458Z" fill="{up}" {S}/>'
          f'<path d="M182 436 Q336 362 520 424" stroke="{accent}" stroke-width="14" fill="none" stroke-linecap="round"/>'
          f'<path d="M250 400 L330 372 M280 420 L370 388" stroke="{light}" stroke-width="10" stroke-linecap="round" opacity=".8"/>{laces(402,292,4,28,18)}'
          f'<path d="M120 478 Q420 500 710 478" stroke="{st}" stroke-width="3" fill="none" opacity=".4"/>')
    if kind == 'casual':
        return (f'<path d="M128 462 L714 462 L714 488 Q714 496 706 496 L140 496 Q128 496 128 486Z" fill="#b98b5a" {S}/>'
          f'<path d="M136 462 L136 362 Q140 336 172 334 L300 330 Q352 330 384 348 Q470 372 560 388 Q692 404 708 462Z" fill="{up}" {S}/>'
          f'<path d="M330 335 L520 392 L520 424 L330 368Z" fill="{light}" {S}/>'
          f'<path d="M150 452 L690 452" stroke="{st}" stroke-width="3" stroke-dasharray="8 8" opacity=".7"/>')
    if kind == 'formal':
        return (f'<path d="M130 462 L726 462 L726 482 L130 482Z" fill="#1b1b1b"/><path d="M130 482 L252 482 L252 508 L130 508Z" fill="#1b1b1b"/>'
          f'<path d="M136 462 L136 336 Q140 318 166 316 L270 312 Q330 298 380 298 L472 348 Q604 380 722 432 L724 462Z" fill="{up}" {S}/>'
          f'<path d="M560 372 Q640 396 696 436" stroke="{st}" stroke-width="4" fill="none"/>'
          f'<path d="M150 340 Q300 310 470 354 Q560 380 650 408 L650 392 Q540 350 470 332 Q300 296 150 330Z" fill="#fff" opacity=".14"/>{laces(398,318,3,30,16)}')
    if kind == 'sandal':
        return (f'<path d="M110 470 L690 470 Q722 470 716 492 L702 508 L130 508 Q104 508 110 470Z" fill="{sole}" {S}/>'
          f'<path d="M300 470 Q380 340 490 470" fill="none" stroke="{st}" stroke-width="50" stroke-linecap="round"/><path d="M470 470 Q560 390 650 470" fill="none" stroke="{st}" stroke-width="46" stroke-linecap="round"/><path d="M165 470 Q168 390 235 378" fill="none" stroke="{st}" stroke-width="38" stroke-linecap="round"/>'
          f'<path d="M300 470 Q380 340 490 470" fill="none" stroke="{up}" stroke-width="40" stroke-linecap="round"/><path d="M470 470 Q560 390 650 470" fill="none" stroke="{up}" stroke-width="36" stroke-linecap="round"/>'
          f'<path d="M165 470 Q168 390 235 378" fill="none" stroke="{up}" stroke-width="28" stroke-linecap="round"/>')
    raise ValueError(kind)

def product_svg(name, sku, kind, color_hex, n):
    dark = n == 2
    bg0, bg1 = ('#cfcfcf', '#8f8f8f') if dark else ('#f6f6f6', '#dcdcdc'); tx = '#222' if dark else '#444'
    body = shoe(kind, color_hex)
    if n == 2: body = f'<g transform="translate(800 0) scale(-1 1) rotate(-6 400 470)">{body}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="{name}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{bg0}"/><stop offset="1" stop-color="{bg1}"/></linearGradient></defs>'
      f'<rect width="800" height="800" fill="url(#g)"/><ellipse cx="410" cy="548" rx="300" ry="20" fill="#000" opacity=".16"/>{body}'
      f'<text x="40" y="64" font-family="{FONT}" font-size="28" font-weight="600" fill="{tx}">{name}</text>'
      f'<text x="40" y="760" font-family="{FONT}" font-size="20" letter-spacing="6" fill="{tx}" opacity=".6">BLACK LOVE  ·  {sku}</text></svg>')

# (idx, nama, bentuk) - selaras dengan seed produk di schema.sql
PRODUCTS = [(1,'Noir Classic Low','sneaker'),(2,'Noir High Top','high'),(3,'Eclipse Runner','run'),(4,'Eclipse Runner W','run'),(5,'Sprint Pro 2','run'),
  (6,'Court Master','high'),(7,'Dunk Shadow','high'),(8,'Urban Walk','casual'),(9,'Urban Loafer','casual'),(10,'Street Lite','sneaker'),
  (11,'Heritage Oxford','formal'),(12,'Heritage Derby','formal'),(13,'Royal Pump','formal'),(14,'Trail Force','run'),(15,'Gym Trainer X','run'),
  (16,'Peak Hiker','high'),(17,'Calm Slide','sandal'),(18,'Calm Strap','sandal'),(19,'Kids Dash','sneaker'),(20,'Retro 88','sneaker')]
def w(path, s): open(path, 'w', encoding='utf-8').write(s)
for idx, name, kind in PRODUCTS:
    sku = f'BL-{idx:03d}'
    for cn, ch in COLORS.items():
        for n in (1, 2): w(f'{IMG}/products/{sku.lower()}-{cslug(cn)}-{n}.svg', product_svg(name, sku, kind, ch, n))

# kategori
CATS = {'sneakers':('Sneakers','sneaker','#FFFFFF'),'running-shoes':('Running Shoes','run','#6B1E2E'),'basketball-shoes':('Basketball Shoes','high','#FFFFFF'),
  'casual-shoes':('Casual Shoes','casual','#5B3A29'),'formal-shoes':('Formal Shoes','formal','#111111'),'sports-shoes':('Sports Shoes','run','#1F2A44'),'sandals':('Sandals','sandal','#808080')}
for slug, (label, kind, ch) in CATS.items():
    w(f'{IMG}/categories/{slug}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="{label}"><defs><radialGradient id="r" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#3a1019"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient></defs>'
      f'<rect width="600" height="600" fill="url(#r)"/><g transform="translate(40 120) scale(.65)">{shoe(kind, ch)}</g>'
      f'</svg>')

# brand
BR = {'black-love-originals':('BLACK LOVE','ORIGINALS'),'velocity':('VELOCITY',''),'urban-stride':('URBAN','STRIDE'),'northline':('NORTHLINE',''),
  'atlas-footwear':('ATLAS','FOOTWEAR'),'monarch':('MONARCH',''),'kinetic':('KINETIC',''),'solace':('Solace','')}
for slug, (a, b) in BR.items():
    sub = f'<text x="150" y="86" text-anchor="middle" font-family="{FONT}" font-size="14" letter-spacing="8" fill="#bbb">{b}</text>' if b else ''
    w(f'{IMG}/brands/{slug}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" role="img" aria-label="{a} {b}"><rect width="300" height="120" rx="10" fill="#111"/>'
      f'<text x="150" y="{70 if b else 72}" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-weight="700" letter-spacing="5" fill="#fff">{a}</text>{sub}</svg>')

# banner 1600x700 (tanpa teks: judul ditulis oleh halaman)
def banner(n, bg0, bg1, kind, col, ring):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Banner {n}"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{bg0}"/><stop offset="1" stop-color="{bg1}"/></linearGradient></defs>'
      f'<rect width="1600" height="700" fill="url(#b)"/><circle cx="1150" cy="360" r="300" fill="none" stroke="{ring}" stroke-width="3" opacity=".6"/><circle cx="1150" cy="360" r="230" fill="{ring}" opacity=".08"/>'
      f'<ellipse cx="1150" cy="520" rx="380" ry="22" fill="#000" opacity=".35"/><g transform="translate(755 20) scale(.95)">{shoe(kind, col)}</g></svg>')
w(f'{IMG}/banners/banner-1.svg', banner(1, '#0a0a0a', '#2b2b2b', 'sneaker', '#FFFFFF', '#6B1E2E'))
w(f'{IMG}/banners/banner-2.svg', banner(2, '#6B1E2E', '#240a10', 'run', '#111111', '#ffffff'))
w(f'{IMG}/banners/banner-3.svg', banner(3, '#161616', '#2a2a2a', 'high', '#6B1E2E', '#C9A227'))

# logo, ikon, ilustrasi UI
HEART = 'M20 35 C5 24 3 12 12 8 C17 6 20 10 20 12 C20 10 23 6 28 8 C37 12 35 24 20 35Z'
for nm, c in (('black', '#111111'), ('white', '#ffffff')):
    w(f'{PUB}/logo-{nm}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 270 44" role="img" aria-label="BLACK LOVE"><path d="{HEART}" fill="#6B1E2E" transform="translate(0 2)"/>'
      f'<text x="48" y="32" font-family="Georgia, serif" font-size="26" font-weight="700" letter-spacing="5" fill="{c}">BLACK LOVE</text></svg>')
ICON = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#111"/><path d="{HEART}" fill="#c0364f" transform="translate(7 8) scale(1.15)"/></svg>'
w(f'{APP}/icon.svg', ICON)
w(f'{IMG}/ui/empty-box.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" role="img" aria-label="Kosong"><path d="M30 60 L100 30 L170 60 L170 120 L100 150 L30 120Z" fill="#e5e5e5" stroke="#999" stroke-width="3" stroke-linejoin="round"/><path d="M30 60 L100 90 L170 60 M100 90 L100 150" fill="none" stroke="#999" stroke-width="3"/><path d="M62 45 L132 75" stroke="#6B1E2E" stroke-width="5"/></svg>')
w(f'{IMG}/ui/avatar-placeholder.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Foto profil"><rect width="100" height="100" fill="#d4d4d4"/><circle cx="50" cy="38" r="18" fill="#9a9a9a"/><path d="M14 100 Q14 66 50 66 Q86 66 86 100Z" fill="#9a9a9a"/></svg>')

# PNG: apple-icon & Open Graph (butuh cairosvg)
try:
    import cairosvg
    cairosvg.svg2png(bytestring=ICON.encode(), write_to=f'{APP}/apple-icon.png', output_width=180, output_height=180)
    og = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0d0d0d"/><circle cx="930" cy="300" r="260" fill="#6B1E2E" opacity=".35"/><g transform="translate(420 90) scale(.85)">{shoe("sneaker","#FFFFFF")}</g>'
      f'<text x="80" y="300" font-family="Georgia, serif" font-size="88" font-weight="700" letter-spacing="10" fill="#fff">BLACK LOVE</text><text x="84" y="360" font-family="Georgia, serif" font-size="32" letter-spacing="6" fill="#bbb">STEP INTO THE DARK</text></svg>')
    cairosvg.svg2png(bytestring=og.encode(), write_to=f'{APP}/opengraph-image.png', output_width=1200, output_height=630)
except Exception as e: print('PNG dilewati (pip install cairosvg):', e)
print('selesai')
