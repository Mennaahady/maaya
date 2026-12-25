"""
Builds the place directory from the Overture Maps Places dataset (open data, CDLA-Permissive-2.0): Greater Cairo,
Alexandria, Hurghada and Sharm el-Sheikh.

    pip install duckdb
    python scripts/build-places.py 2026-11-18.0

It reads only the rows inside each area's box from Overture's public bucket, maps their categories to the
kinds the app offers (src/features/places/types.ts), drops closed places and low-confidence ones, and writes small
tiles the app loads on demand: Greater Cairo in public/places/tiles/<x>_<y>.json, every other area in
public/places/<id>/tiles/<x>_<y>.json, plus public/places/index.json. Tile numbers count cells from the south-west
corner of the area's own box.

Nothing is invented. A kind the dataset barely covers (kiosks, plumbers, electricians, locksmiths, nanny agencies) stays thin, and the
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
# The other cities. The id is the folder name under public/places/ and must be lower case letters and hyphens
# (src/features/places/directory.ts ignores any other). The boxes cover the built-up city, not the desert around it.
AREAS = [
    {'id': 'alexandria', 'bounds': {'south': 31.05, 'west': 29.75, 'north': 31.35, 'east': 30.10}},
    {'id': 'hurghada', 'bounds': {'south': 26.95, 'west': 33.70, 'north': 27.40, 'east': 33.95}},
    {'id': 'sharm', 'bounds': {'south': 27.80, 'west': 34.25, 'north': 27.99, 'east': 34.42}},
]
CELL = 0.02  # degrees, about 2 km. Keep in step with CELL in src/features/places/directory.ts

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
    # Home help (added 24 December 2026). A nanny or housekeeper agency has no category of its own: see DOMESTIC below.
    'cleaning': ['home_cleaning', 'carpet_cleaning', 'janitorial_service'],
    'pest': ['pest_control_service'],
    'mover': ['mover'],
    'laundry': ['dry_cleaning', 'laundry_service'],
    'painter': ['painting'],
    'locksmith': ['key_and_locksmith'],
}
# Trades and small shops are thin in the dataset, so a lower confidence is accepted for them rather than showing nothing.
LOW_CONFIDENCE_KINDS = {'plumber', 'electrician', 'carpenter', 'hvac', 'kiosk', 'hardware',
                        'cleaning', 'domestic', 'pest', 'mover', 'laundry', 'painter', 'locksmith'}
MIN_CONFIDENCE, MIN_CONFIDENCE_LOW = 0.5, 0.3
# A service nobody can call is no help, so these kinds are kept only when the listing has a phone number.
PHONE_REQUIRED_KINDS = {'cleaning', 'domestic', 'pest', 'mover', 'laundry', 'painter', 'locksmith'}
# Nanny and housekeeper agencies: the dataset has no category for them, so a place counts only when its name has a domestic
# word AND an agency word. A name with only the first half could be one person's own listing, and a person's name and
# mobile number do not belong in a public list. Whole words only.
ARABIC_RANGE = '\u0600-\u06ff'
DOMESTIC = rf'(^|[^a-zA-Z{ARABIC_RANGE}])(ال|و|وال|ب|بال|ل|لل)?(nanny|nannies|maid|maids|housekeeper|housekeepers|babysitter|babysitters|مربي[ةه]|مربيات|عمالة منزلية|خادم[ةه]|شغال[ةه]|شغالات|جليس[ةه]|جليسات)([^a-zA-Z{ARABIC_RANGE}]|$)'
AGENCY = rf'(^|[^a-zA-Z{ARABIC_RANGE}])(ال)?(agency|agencies|office|offices|company|companies|center|centre|centers|centres|مكتب|مكاتب|شرك[ةه]|شركات|مركز|مراكز)([^a-zA-Z{ARABIC_RANGE}]|$)'
DOMESTIC_CATEGORIES = "('employment_agency', 'home_service', 'home_cleaning', 'janitorial_service', 'professional_services', 'b2b_service')"
# Some listings are search spam: a phone number written into the name ("ونش رفع اثاث 01032428296"). Eight digits or more in a row, spaces and dashes allowed.
# Overture's cleaning categories also hold detergent shops, car washes, spare-parts shops, security firms and stove repairers. A name with one of these words is not a cleaning service.
CLEANING_NOISE = re.compile(r'منظفات|قطع غيار|spare parts|سيارات|car ?wash|nano ceramic|حراسة|security|بوتاجاز|بوتجاز|أكلات|اكلات|اليكتريك|electric|detergent|chemipack', re.I)
PHONE_IN_NAME = re.compile(r'(?:[0-9\u0660-\u0669][\s\-.]?){8,}')


def is_domestic_agency(en, ar):
    """A nanny or housekeeper listing is kept only when the name has a domestic word AND an agency word: never a person's own listing."""
    text = f'{en} | {ar}'
    return bool(re.search(DOMESTIC, text, re.I) and re.search(AGENCY, text, re.I))


def is_cleaning_noise(en, ar):
    return bool(CLEANING_NOISE.search(f'{en} {ar}'))


def has_phone_in_name(en, ar):
    return bool(PHONE_IN_NAME.search(f'{en} {ar}'))


def phone_key(phone):
    """The last ten digits, so +20 100 098 9701 and 0100 098 9701 are the same number."""
    return re.sub(r'\D', '', phone or '')[-10:]


def self_test():
    """Run by the test suite: python scripts/build-places.py --self-test. No network."""
    kept = ['Golden Nanny Agency', 'مكتب المربيات', 'شركه مربيات السعاده', 'Cairo Housekeeper Company', 'مكتب شغالات المعادي', 'مكتب خدم وشغالات ومربيات اجانب الرضاء', 'مكتب للمربيات والشغالات']
    dropped = ['Fatma babysitter', 'مربية فاطمة', 'Mermaid Spa', 'Maidan Cars', 'Nanny\'s multinational nursery', 'شغالة احمد']
    for name in kept:
        assert is_domestic_agency(name, ''), f'should be kept: {name}'
    for name in dropped:
        assert not is_domestic_agency(name, ''), f'should be dropped: {name}'
    for name in ['معجزه لقطع غيار الاسكوتر', 'مركز فاست لغسيل السيارات', 'شركة السيف للأمن والحراسة', 'اليسر للمنظفات', 'العالمية لصيانة البوتجازت والسخانات', 'أكلات بيتي', 'Fast Car Wash']:
        assert is_cleaning_noise(name, ''), f'should be kept out of cleaning: {name}'
    for name in ['Ultra Clean Company', 'شركة جادو كلين', 'مركز النور لغسيل السجاد والمفروشات', 'Cleanea Housekeeping Services', 'دراى كلين الأميرة']:
        assert not is_cleaning_noise(name, ''), f'should stay in cleaning: {name}'
    assert has_phone_in_name('', 'ونش رفع اثاث 01032428296')
    assert has_phone_in_name('Movers 010 3242 8296', '')
    assert not has_phone_in_name('Cairo Movers 24 hours', '')
    assert phone_key('+201000989701') == phone_key('01000989701')
    print('self-test passed')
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


def build_area(con, bounds):
    """The kept places of one area, as rows [id, kind, lat, lng, nameEn, nameAr, phone, confidence]."""
    src = f"s3://overturemaps-us-west-2/release/{RELEASE}/theme=places/type=place/*"
    box = f"bbox.xmin BETWEEN {bounds['west']} AND {bounds['east']} AND bbox.ymin BETWEEN {bounds['south']} AND {bounds['north']}"
    names = "lower(concat_ws(' | ', p.names.primary, p.names.common['ar'], p.names.common['en']))"
    corner = f"(p.taxonomy.primary IN {CORNER_CATEGORIES} AND regexp_matches({names}, '{CORNER}') AND NOT regexp_matches({names}, '{BIG}'))"
    domestic = f"(p.taxonomy.primary IN {DOMESTIC_CATEGORIES} AND regexp_matches({names}, '{DOMESTIC}') AND regexp_matches({names}, '{AGENCY}'))"
    rows = con.execute(f"""
        SELECT p.id,
               CASE WHEN regexp_matches(lower(coalesce(p.names.primary, '')), '{FAWRY}')
                      OR regexp_matches(lower(coalesce(p.brand.names.primary, '')), '{FAWRY}') THEN 'fawry'
                    WHEN {domestic} THEN 'domestic'
                    WHEN {corner} THEN 'kiosk' ELSE m.kind END AS kind,
               (p.bbox.ymin + p.bbox.ymax) / 2 AS lat, (p.bbox.xmin + p.bbox.xmax) / 2 AS lng,
               p.names.primary AS name, p.names.common['ar'] AS name_ar, p.names.common['en'] AS name_en,
               p.phones[1] AS phone, p.confidence
        FROM read_parquet('{src}') p
        LEFT JOIN map m ON m.category = p.taxonomy.primary
        WHERE {box}
          AND coalesce(p.operating_status, 'open') = 'open'
          AND (m.kind IS NOT NULL OR {corner} OR {domestic} OR regexp_matches(lower(coalesce(p.names.primary, '')), '{FAWRY}'))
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
        if not (bounds['south'] <= lat < bounds['north'] and bounds['west'] <= lng < bounds['east']):
            continue
        primary = (name or '').strip()
        ar = (name_ar or (primary if ARABIC.search(primary) else '') or '').strip()
        en = (name_en or (primary if primary and not ARABIC.search(primary) else '') or '').strip()
        if not ar and not en:
            continue  # a place with no name is no use to someone looking for it
        if kind in PHONE_REQUIRED_KINDS and not (phone or '').strip():
            continue
        if kind in PHONE_REQUIRED_KINDS and has_phone_in_name(en, ar):
            continue  # search spam, and a person's own number in a public list
        if kind == 'cleaning' and is_cleaning_noise(en, ar):
            continue  # a shop or firm that is not a cleaning service
        if kind == 'domestic' and not is_domestic_agency(en, ar):
            continue  # only an agency, office or company, never a person's own listing
        # One entry per kind, name and spot (about 11 m): keep the most confident.
        key = (kind, round(lat, 4), round(lng, 4), (ar or en).lower())
        entry = [pid.replace('-', '')[:16], kind, round(lat, 5), round(lng, 5), en[:80], ar[:80], re.sub(r'\s+', ' ', (phone or '').strip())[:24], int(round((confidence or 0) * 100))]
        if key not in best or entry[7] > best[key][7]:
            best[key] = entry
    # One row per kind and phone number: a chain or an account that lists one number on dozens of rows is one call, not dozens.
    seen_phones = set()
    entries = []
    for entry in sorted(best.values(), key=lambda e: (-e[7], e[0])):
        if entry[1] in PHONE_REQUIRED_KINDS:
            key = (entry[1], phone_key(entry[6]))
            if key in seen_phones:
                continue
            seen_phones.add(key)
        entries.append(entry)
    print(f'{len(entries)} places kept')
    return entries


def write_tiles(entries, bounds, folder):
    """Write one area's tiles into `folder` (replacing what was there). Returns (tile count, bytes written)."""
    tiles = defaultdict(list)
    for entry in entries:
        x = math.floor((entry[3] - bounds['west']) / CELL)
        y = math.floor((entry[2] - bounds['south']) / CELL)
        tiles[(x, y)].append(entry)

    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    size = 0
    for (x, y), items in tiles.items():
        items.sort(key=lambda e: (e[1], -e[7], e[0]))
        text = json.dumps(items, ensure_ascii=False, separators=(',', ':'))
        (folder / f'{x}_{y}.json').write_text(text, encoding='utf-8')
        size += len(text.encode('utf-8'))
    return len(tiles), size


def main():
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; SET threads=8;")
    con.execute('CREATE TABLE map (category VARCHAR, kind VARCHAR)')
    con.executemany('INSERT INTO map VALUES (?, ?)', [(cat, kind) for kind, cats in CATEGORIES.items() for cat in cats])

    # Greater Cairo first: its tiles stay in public/places/tiles/ and its numbers are the index's own.
    print('Greater Cairo')
    entries = build_area(con, BOUNDS)
    tile_count, size = write_tiles(entries, BOUNDS, OUT / 'tiles')
    counts = Counter(entry[1] for entry in entries)
    index = {
        'release': RELEASE,
        'builtOn': date.today().isoformat(),
        'source': 'Overture Maps Foundation, Places theme',
        'license': 'CDLA-Permissive-2.0',
        'cell': CELL,
        'bounds': BOUNDS,
        'columns': ['id', 'kind', 'lat', 'lng', 'nameEn', 'nameAr', 'phone', 'confidence'],
        'tiles': tile_count,
        'places': len(entries),
        'counts': dict(sorted(counts.items(), key=lambda item: -item[1])),
        'areas': [],
    }
    print(f'  {tile_count} tiles, {size / 1e6:.1f} MB')

    for area in AREAS:
        print(area['id'])
        area_entries = build_area(con, area['bounds'])
        area_tiles, area_size = write_tiles(area_entries, area['bounds'], OUT / area['id'] / 'tiles')
        area_counts = Counter(entry[1] for entry in area_entries)
        index['areas'].append({
            'id': area['id'],
            'bounds': area['bounds'],
            'tiles': area_tiles,
            'places': len(area_entries),
            'counts': dict(sorted(area_counts.items(), key=lambda item: -item[1])),
        })
        print(f'  {area_tiles} tiles, {area_size / 1e6:.1f} MB')

    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding='utf-8')
    for kind, n in index['counts'].items():
        print(f'  {kind:12} {n}')


if __name__ == '__main__':
    if '--self-test' in sys.argv:
        self_test()
    else:
        main()
