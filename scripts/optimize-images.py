"""Convertit les visuels générés (PNG) en WebP optimisés pour le web.
Usage : python3 -I scripts/optimize-images.py [src_dir] [out_dir]"""
import sys, os
from PIL import Image

src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gen/raw'
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'images', 'illustrations')
os.makedirs(out, exist_ok=True)
for name in sorted(os.listdir(src)):
    if not name.endswith('.png'):
        continue
    target = os.path.join(out, name[:-4] + '.webp')
    if os.path.exists(target) and os.path.getmtime(target) > os.path.getmtime(os.path.join(src, name)):
        continue
    im = Image.open(os.path.join(src, name)).convert('RGB')
    w, h = im.size
    max_side = 1200
    if max(w, h) > max_side:
        r = max_side / max(w, h)
        im = im.resize((round(w * r), round(h * r)), Image.LANCZOS)
    im.save(target, 'WEBP', quality=82, method=6)
    print(f'{name} -> {os.path.basename(target)} {os.path.getsize(target)//1024} Ko')
