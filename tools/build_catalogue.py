"""
Build Kilowatt site catalogue data + optimised product images.

Input : the screening workflow journal (one {"type":"result"} line per agent,
        each holding {"cards":[...]}) — every card carries a publish verdict.
Output: kilowatt-site/data/products.js  (window.KW_PRODUCTS = [...])
        kilowatt-site/assets/img/products/*.jpg  (only APPROVED images)

Anything the screener rejected never reaches the site folder.
"""
import json, os, re, sys, shutil
from collections import Counter
from PIL import Image

SCRATCH = os.path.dirname(os.path.abspath(__file__))
PAGES = os.path.join(SCRATCH, 'pages')
SITE = r'c:\Users\AHURA SPORTS\Desktop\ahura-one-phase2\kilowatt-site'
OUT_IMG = os.path.join(SITE, 'assets', 'img', 'products')
OUT_DATA = os.path.join(SITE, 'data')

JOURNAL = sys.argv[1]
MAX_PX = 900
QUALITY = 82


def slug(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s[:60] or 'item'


def load_cards(path):
    cards = []
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                row = json.loads(line)
            except Exception:
                continue
            if row.get('type') != 'result':
                continue
            v = row.get('result') or row.get('value')
            if isinstance(v, str):
                try:
                    v = json.loads(v)
                except Exception:
                    continue
            if isinstance(v, dict) and 'cards' in v:
                cards.extend(v['cards'])
    return cards


def main():
    cards = load_cards(JOURNAL)
    print(f'cards returned by screener : {len(cards)}')

    approved = [c for c in cards if c.get('publish')]
    rejected = [c for c in cards if not c.get('publish')]
    print(f'  approved                 : {len(approved)}')
    print(f'  rejected                 : {len(rejected)}')

    print('\nTop reject reasons:')
    for r, n in Counter(
        (c.get('rejectReason') or 'unspecified')[:70] for c in rejected
    ).most_common(12):
        print(f'  {n:4d}  {r}')

    # drop the poorest imagery even when the screener passed it
    approved = [c for c in approved if c.get('imageQuality') != 'poor']

    # 'busy-page' = brochure collage, not a product shot. Drop them — EXCEPT where a
    # real service line (apparel) would otherwise vanish from the site entirely.
    clean_per_cat = Counter(
        c['category'] for c in approved if c.get('imageQuality') in ('clean-packshot', 'lifestyle')
    )
    kept = []
    dropped_busy = 0
    for c in approved:
        if c.get('imageQuality') == 'busy-page' and clean_per_cat[c['category']] >= 10:
            dropped_busy += 1
            continue
        kept.append(c)
    approved = kept
    print(f'dropped busy-page collages: {dropped_busy}')

    # dedupe on (title, category) — the decks repeat products across pages
    seen, items = set(), []
    for c in approved:
        key = (c['title'].strip().lower(), c['category'])
        if key in seen:
            continue
        seen.add(key)
        items.append(c)
    print(f'\nafter dropping poor/collage + duplicate titles: {len(items)}')

    os.makedirs(OUT_IMG, exist_ok=True)
    os.makedirs(OUT_DATA, exist_ok=True)
    for f in os.listdir(OUT_IMG):
        os.remove(os.path.join(OUT_IMG, f))

    products, missing = [], 0
    for c in items:
        src = os.path.join(PAGES, f"{c['deck']}_{int(c['page']):03d}.png")
        if not os.path.exists(src):
            missing += 1
            continue

        pid = f"{c['deck']}-{int(c['page']):03d}-{slug(c['title'])}"
        dst_name = pid + '.jpg'
        dst = os.path.join(OUT_IMG, dst_name)

        im = Image.open(src).convert('RGB')
        im.thumbnail((MAX_PX, MAX_PX), Image.LANCZOS)
        im.save(dst, 'JPEG', quality=QUALITY, optimize=True, progressive=True)

        # urban/main pages are whole catalogue SHEETS — cropping them square cuts the
        # product in half, so show them entire. food/assorted are real photographs and
        # should fill the tile.
        fit = 'contain' if c['deck'] in ('urban', 'main') else 'cover'

        # What the buyer sees first has to be the strongest imagery.
        # Styled lifestyle photography leads (hampers, gourmet — these actually sell),
        # then plain packshots, then printed catalogue sheets, then collages.
        q = c.get('imageQuality')
        if q == 'lifestyle' and fit == 'cover':
            rank = 0
        elif q == 'clean-packshot' and fit == 'cover':
            rank = 1
        elif q in ('clean-packshot', 'lifestyle'):
            rank = 2
        else:
            rank = 3

        products.append({
            'id': pid,
            'title': c['title'],
            'category': c['category'],
            'blurb': c.get('blurb', ''),
            'specs': (c.get('specs') or [])[:5],
            'eco': bool(c.get('eco')),
            'fit': fit,
            'rank': rank,
            'img': 'assets/img/products/' + dst_name,
        })

    # strongest imagery first, then alphabetical within that band.
    # (Category PILLS stay alphabetical — that's the master-data rule.)
    products.sort(key=lambda p: (p['rank'], p['category'], p['title'].lower()))

    js = (
        '/* Generated from the screened catalogue decks. Do not hand-edit —\n'
        '   re-run the build script instead. Every image here passed the\n'
        '   privacy / third-party-brand / quality screen. */\n'
        'window.KW_PRODUCTS = ' + json.dumps(products, ensure_ascii=False, indent=1) + ';\n'
    )
    with open(os.path.join(OUT_DATA, 'products.js'), 'w', encoding='utf-8') as f:
        f.write(js)

    size_mb = sum(
        os.path.getsize(os.path.join(OUT_IMG, f)) for f in os.listdir(OUT_IMG)
    ) / 1e6

    print(f'\nWROTE {len(products)} products  (missing page renders: {missing})')
    print(f'images: {len(os.listdir(OUT_IMG))} files, {size_mb:.1f} MB')
    print('\nBY CATEGORY:')
    for k, v in Counter(p['category'] for p in products).most_common():
        print(f'  {v:4d}  {k}')
    print(f"\neco-tagged: {sum(1 for p in products if p['eco'])}")


if __name__ == '__main__':
    main()
