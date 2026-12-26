// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS } from '@/features/legal/content';

// The places screen shows an OpenStreetMap map. Google Maps Platform Terms 3.2.3(e) (read 4 December 2026,
// https://cloud.google.com/maps-platform/terms) do not allow Places content on or near a non-Google map, so the
// app asks Google for nothing about a place. Adding a Google rating back needs a person to settle that first.
const root = process.cwd();
const sources = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' }).filter(path => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path));

describe('no Google place content beside the OpenStreetMap map', () => {
  it('calls no Google Places service and has no rating route', () => {
    expect(sources.length).toBeGreaterThan(50);
    for (const path of sources) expect(readFileSync(join(root, 'src', path), 'utf8'), path).not.toMatch(/places\.googleapis\.com|GOOGLE_PLACES|api\/place-rating/);
    expect(existsSync(join(root, 'src/app/api/place-rating/route.ts'))).toBe(false);
    expect(readFileSync(join(root, '.env.example'), 'utf8')).not.toMatch(/GOOGLE_PLACES|PLACE_RATINGS|RATINGS_DAILY_LIMIT/);
  });

  it('promises no Google rating in the privacy, terms or support pages', () => {
    const text = JSON.stringify(LEGAL_DOCUMENTS);
    expect(text).not.toMatch(/Google ratings?|Google Places/i);
    expect(text).not.toMatch(/تقييم(ات)? جوجل/);
  });
});
