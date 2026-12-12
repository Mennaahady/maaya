"""
Builds the place directory for Greater Cairo from the Overture Maps Places dataset (open data, CDLA-Permissive-2.0).

    pip install duckdb
    python scripts/build-places.py 2026-11-18.0

It reads only the rows inside the Greater Cairo box from Overture's public bucket, maps their categories to the
kinds the app offers (src/lib/places/types.ts), drops closed places and low-confidence ones, and writes small
tiles the app loads on demand: public/places/tiles/<x>_<y>.json plus public/places/index.json.

Nothing is invented. A kind the dataset barely covers (kiosks, plumbers, electricians) stays thin, and the
counts in index.json say so. Re-run it for each new Overture release, then commit the tiles.
"""
import json
import math
import re
import shutil
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import duckdb

RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
OUT = Path(__file__).resolve().parent.parent / 'public' / 'places'

# Greater Cairo: Cairo, Giza, 6th of October, New Cairo, Shorouk, Obour, Helwan.
BOUNDS = {'south': 29.75, 'west': 30.85, 'north': 30.30, 'east': 31.75}
CELL = 0.02  # degrees, about 2 km. Keep in step with CELL in src/lib/places/directory.ts

# Overture category (taxonomy.primary) -> the app's kind. Order does not matter; a category maps to one kind.
CATEGORIES = {
    'school': ['school', 'elementary_school', 'middle_school', 'high_school', 'private_school', 'public_school', 'religious_school'],
    'nursery': ['preschool', 'day_care_preschool', 'child_care_and_day_care'],
    'university': ['college_university'],
    'hospital': ['hospital'],
    'clinic': ['doctors_office', 'dental_clinic', 'cosmetic_dentistry', 'pediatric_clinic', 'vision_or_eye_care_clinic', 'outpatient_care_facility',
               'obstetrics_and_gynecology', 'dermatology', 'fertility_clinic', 'public_health_clinic'],
    'pharmacy': ['pharmacy'],
    'bakery': ['bakery'],
    'hardware': ['hardware_store', 'hardware_home_and_garden_store', 'building_supply_store'],
    'plumber': ['plumbing', 'water_heater_installation_repair'],
    'electrician': ['electrician'],
    'carpenter': ['carpenter'],
    'hvac': ['hvac_service', 'appliance_repair_service'],
    'mechanic': ['automotive_repair', 'motorcycle_repair', 'tire_dealer_and_repair', 'truck_repair'],
    'fuel': ['gas_station', 'fueling_station'],
    'bank': ['bank', 'bank_or_credit_union', 'atm'],
    'post': ['post_office'],
    'police': ['police_station'],
    'office': ['government_office', 'courthouse', 'notary_public'],
    'supermarket': ['grocery_store', 'supermarket'],
    'kiosk': ['kiosk', 'convenience_store'],
    'copy': ['printing_service'],
}
# Trades and small shops are thin in the dataset, so a lower confidence is accepted for them rather than showing nothing.
LOW_CONFIDENCE_KINDS = {'plumber', 'electrician', 'carpenter', 'hvac', 'kiosk', 'hardware'}
MIN_CONFIDENCE, MIN_CONFIDENCE_LOW = 0.5, 0.3
# Whole words only: «فوريست» is a pharmaceutical company, not a Fawry point.
FAWRY = r'(^|[^a-zA-Z؀-ۿ])(fawry|فوري|فورى)([^a-zA-Z؀-ۿ]|$)'
# A shop that calls itself a kiosk, a mini market or a بقالة is a corner shop, though the dataset files most of them as
# grocery stores. Whole words only: «شكشك» is a restaurant, not a kiosk. A «سوبر» or «هايبر» one stays a supermarket.
CORNER = r'(^|[^a-zA-Z؀-ۿ])(ال)?(كشك|اكشاك|أكشاك|kiosk|ميني ماركت|مينى ماركت|mini ?market|بقالة|بقاله)([^a-zA-Z؀-ۿ]|$)'
BIG = r'(سوبر|هايبر|super|hyper)'
CORNER_CATEGORIES = "('grocery_store', 'food_and_drink', 'tobacco_shop')"
ARABIC = re.compile(r'[؀-ۿ]')
# Places someone asked us to take out, one id per line (the part after "dir-" in the app). Lines starting with # are notes.
REMOVED = {
    line.split('#')[0].strip()
    for line in (Path(__file__).resolve().parent / 'places-removed.txt').read_text(encoding='utf-8').splitlines()
} - {''}


def main():
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; SET threads=8;")
    con.execute('CREATE TABLE map (category VARCHAR, kind VARCHAR)')
    con.executemany('INSERT INTO map VALUES (?, ?)', [(cat, kind) for kind, cats in CATEGORIES.items() for cat in cats])
    src = f"s3://overturemaps-us-west-2/release/{RELEASE}/theme=places/type=place/*"
    box = f"bbox.xmin BETWEEN {BOUNDS['west']} AND {BOUNDS['east']} AND bbox.ymin BETWEEN {BOUNDS['south']} AND {BOUNDS['north']}"
    names = "lower(concat_ws(' | ', p.names.primary, p.names.common['ar'], p.names.common['en']))"
    corner = f"(p.taxonomy.primary IN {CORNER_CATEGORIES} AND regexp_matches({names}, '{CORNER}') AND NOT regexp_matches({names}, '{BIG}'))"
    rows = con.execute(f"""
        SELECT p.id,
               CASE WHEN regexp_matches(lower(coalesce(p.names.primary, '')), '{FAWRY}')
                      OR regexp_matches(lower(coalesce(p.brand.names.primary, '')), '{FAWRY}') THEN 'fawry'
                    WHEN {corner} THEN 'kiosk' ELSE m.kind END AS kind,
               (p.bbox.ymin + p.bbox.ymax) / 2 AS lat, (p.bbox.xmin + p.bbox.xmax) / 2 AS lng,
               p.names.primary AS name, p.names.common['ar'] AS name_ar, p.names.common['en'] AS name_en,
               p.phones[1] AS phone, p.confidence
        FROM read_parquet('{src}') p
        LEFT JOIN map m ON m.category = p.taxonomy.primary
        WHERE {box}
          AND coalesce(p.operating_status, 'open') = 'open'
          AND (m.kind IS NOT NULL OR {corner} OR regexp_matches(lower(coalesce(p.names.primary, '')), '{FAWRY}'))
    """).fetchall()
    print(f'{len(rows)} candidate rows')

    best = {}
    for pid, kind, lat, lng, name, name_ar, name_en, phone, confidence in rows:
        if kind is None or lat is None or lng is None:
            continue
        if pid.replace('-', '')[:16] in REMOVED:
            continue
        floor = MIN_CONFIDENCE_LOW if kind in LOW_CONFIDENCE_KINDS or kind == 'fawry' else MIN_CONFIDENCE
        if (confidence or 0) < floor:
            continue
        if not (BOUNDS['south'] <= lat < BOUNDS['north'] and BOUNDS['west'] <= lng < BOUNDS['east']):
            continue
        primary = (name or '').strip()
        ar = (name_ar or (primary if ARABIC.search(primary) else '') or '').strip()
        en = (name_en or (primary if primary and not ARABIC.search(primary) else '') or '').strip()
        if not ar and not en:
            continue  # a place with no name is no use to someone looking for it
        # One entry per kind, name and spot (about 11 m): keep the most confident.
        key = (kind, round(lat, 4), round(lng, 4), (ar or en).lower())
        entry = [pid.replace('-', '')[:16], kind, round(lat, 5), round(lng, 5), en[:80], ar[:80], re.sub(r'\s+', ' ', (phone or '').strip())[:24], int(round((confidence or 0) * 100))]
        if key not in best or entry[7] > best[key][7]:
            best[key] = entry
    entries = list(best.values())
    print(f'{len(entries)} places kept')

    tiles = defaultdict(list)
    for entry in entries:
        x = math.floor((entry[3] - BOUNDS['west']) / CELL)
        y = math.floor((entry[2] - BOUNDS['south']) / CELL)
        tiles[(x, y)].append(entry)

    if (OUT / 'tiles').exists():
        shutil.rmtree(OUT / 'tiles')
    (OUT / 'tiles').mkdir(parents=True)
    size = 0
    for (x, y), items in tiles.items():
        items.sort(key=lambda e: (e[1], -e[7]))
        text = json.dumps(items, ensure_ascii=False, separators=(',', ':'))
        (OUT / 'tiles' / f'{x}_{y}.json').write_text(text, encoding='utf-8')
        size += len(text.encode('utf-8'))

    counts = Counter(entry[1] for entry in entries)
    index = {
        'release': RELEASE,
        'builtOn': date.today().isoformat(),
        'source': 'Overture Maps Foundation, Places theme',
        'license': 'CDLA-Permissive-2.0',
        'cell': CELL,
        'bounds': BOUNDS,
        'columns': ['id', 'kind', 'lat', 'lng', 'nameEn', 'nameAr', 'phone', 'confidence'],
        'tiles': len(tiles),
        'places': len(entries),
        'counts': dict(sorted(counts.items(), key=lambda item: -item[1])),
    }
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(tiles)} tiles, {size / 1e6:.1f} MB')
    for kind, n in index['counts'].items():
        print(f'  {kind:12} {n}')


if __name__ == '__main__':
    main()
