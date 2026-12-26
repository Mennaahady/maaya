import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { handleScan, parseScanCode, STRIPS } from './scans';

const request = new Request('https://maayaapp.com/q/x', { headers: { 'x-forwarded-for': '1.2.3.4' } });
const deps = () => ({ allow: vi.fn(async () => true), count: vi.fn(async () => {}) });

describe('street QR codes', () => {
  it('reads a piece and a shop number, and nothing else', () => {
    expect(parseScanCode('link-1')).toBe('link-1');
    expect(parseScanCode('card-12')).toBe('card-12');
    for (const bad of ['', 'folder', 'link-0', 'link-50', 'poster-1', 'id-1;drop', 'ID-1']) expect(parseScanCode(bad)).toBeNull();
  });

  it('opens only services that exist', () => {
    for (const id of Object.values(STRIPS)) expect(catalog.map(p => p.id)).toContain(id);
  });

  it('counts a scan and sends the person to the app', async () => {
    const d = deps();
    const response = await handleScan('link-3', request, d);
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('https://maayaapp.com/?scan=1');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(d.count).toHaveBeenCalledWith('link-3');
  });

  it('sends a poster strip straight to its service', async () => {
    const response = await handleScan('id-2', request, deps());
    expect(response.headers.get('location')).toBe('https://maayaapp.com/?scan=1&open=national-id-renew');
  });

  it('still sends the person on when the code is unknown, the limit is spent or counting fails', async () => {
    const unknown = deps();
    expect((await handleScan('nope', request, unknown)).headers.get('location')).toBe('https://maayaapp.com/');
    expect(unknown.count).not.toHaveBeenCalled();

    const limited = { allow: vi.fn(async () => false), count: vi.fn(async () => {}) };
    expect((await handleScan('link-1', request, limited)).status).toBe(302);
    expect(limited.count).not.toHaveBeenCalled();

    const broken = { allow: vi.fn(async () => true), count: vi.fn(async () => { throw new Error('db'); }) };
    expect((await handleScan('link-1', request, broken)).status).toBe(302);
  });
});
