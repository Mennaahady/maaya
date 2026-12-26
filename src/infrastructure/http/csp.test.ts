// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from '@/proxy';
import { OVERPASS_URLS } from '@/features/places/overpass';
import { buildCsp, newNonce, TILE_ORIGIN } from './csp';

const directive = (csp: string, name: string) => csp.split('; ').find(part => part.startsWith(`${name} `)) ?? '';

describe('buildCsp', () => {
  const csp = buildCsp({ nonce: 'abc123', supabaseUrl: 'https://proj.supabase.co/rest', upgradeInsecure: true });

  it('allows scripts only from this site with this request’s nonce, never inline or eval, in production', () => {
    const script = directive(csp, 'script-src');
    expect(script).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic' https://accounts.google.com/gsi/client");
    expect(script).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  });

  it('allows styles only from this site or with the nonce, and no style attributes', () => {
    expect(directive(csp, 'style-src')).toBe("style-src 'self' 'nonce-abc123' https://accounts.google.com/gsi/style");
    expect(csp).not.toContain('style-src-attr');
  });

  it('lets the page talk only to itself, Supabase and the OpenStreetMap servers it uses', () => {
    const connect = directive(csp, 'connect-src');
    expect(connect).toContain("'self'");
    expect(connect).toContain('https://proj.supabase.co');
    expect(connect).not.toContain('/rest');
    for (const url of OVERPASS_URLS) expect(connect).toContain(new URL(url).origin);
    expect(connect).not.toMatch(/\*|anthropic/i);
    // Google only for its sign-in button, and only that path.
    expect(connect.match(/[^ ]*google[^ ]*/gi)).toEqual(['https://accounts.google.com/gsi/']);
  });

  it("lets only Google's sign-in button open a frame", () => {
    expect(directive(csp, 'frame-src')).toBe('frame-src https://accounts.google.com/gsi/');
  });

  it('allows map pictures from the tile server and nothing else outside the site', () => {
    expect(directive(csp, 'img-src')).toBe(`img-src 'self' data: blob: ${TILE_ORIGIN}`);
    expect(readFileSync(join(process.cwd(), 'src/components/places-map.tsx'), 'utf8')).toContain(TILE_ORIGIN.replace('https://', ''));
  });

  it('forbids plugins, framing, other base addresses and form posts elsewhere', () => {
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(directive(csp, 'default-src')).toBe("default-src 'self'");
  });

  it('names Supabase only when accounts are on, and upgrades plain http only when asked', () => {
    const off = buildCsp({ nonce: 'n' });
    expect(directive(off, 'connect-src')).not.toContain('supabase');
    expect(off).not.toContain('upgrade-insecure-requests');
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('allows eval and inline styles in development only', () => {
    const dev = buildCsp({ nonce: 'n', dev: true });
    expect(directive(dev, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(dev, 'style-src')).toContain("'unsafe-inline'");
    expect(csp).not.toContain('unsafe-eval');
  });

  it('makes a new unpredictable nonce each time', () => {
    const nonces = new Set(Array.from({ length: 50 }, newNonce));
    expect(nonces.size).toBe(50);
    for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9+/=]{20,}$/);
  });
});

describe('the proxy', () => {
  const call = (url = 'https://maaya.example/privacy') => proxy(new NextRequest(url));

  it('puts the policy on the response and hands the same nonce to the page through the request', () => {
    const response = call();
    const policy = response.headers.get('Content-Security-Policy') ?? '';
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
    expect(nonce).toBeTruthy();
    expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(policy);
    expect(response.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
    expect(policy).toContain('upgrade-insecure-requests');
  });

  it('uses a different nonce for every request, and does not upgrade plain http on localhost', () => {
    const a = call('http://localhost:3000/').headers.get('Content-Security-Policy') ?? '';
    const b = call('http://localhost:3000/').headers.get('Content-Security-Policy') ?? '';
    expect(/'nonce-([^']+)'/.exec(a)?.[1]).not.toBe(/'nonce-([^']+)'/.exec(b)?.[1]);
    expect(a).not.toContain('upgrade-insecure-requests');
  });

  it('skips the API routes, static files, images and prefetches, and covers the pages', () => {
    const rule = config.matcher[0];
    const regex = new RegExp(`^${rule.source}$`);
    for (const path of ['/', '/privacy', '/delete-account', '/moderate']) expect(regex.test(path)).toBe(true);
    for (const path of ['/api/agent', '/api/health', '/_next/static/chunk.js', '/_next/image', '/favicon.ico']) expect(regex.test(path)).toBe(false);
    expect(rule.missing.map(item => item.key)).toEqual(['next-router-prefetch', 'purpose']);
  });
});

/** Walk the source files that are not tests. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe('nothing in the app needs the policy to allow inline styles or scripts', () => {
  const files = sourceFiles(join(process.cwd(), 'src')).map(path => ({ path, text: readFileSync(path, 'utf8') }));

  it('writes no style attribute, in markup or in a style prop', () => {
    const offenders = files.filter(file => /style=\{\{|style="|style='|<style|dangerouslySetInnerHTML/.test(file.text) && !/csp\.ts$/.test(file.path)).map(file => file.path);
    expect(offenders).toEqual([]);
  });

  it('does not use next/image, which writes a style attribute on every image', () => {
    const offenders = files.filter(file => /from 'next\/image'/.test(file.text)).map(file => file.path);
    expect(offenders).toEqual([]);
  });

  it('adds no script tags of its own', () => {
    const offenders = files.filter(file => /<script|next\/script/.test(file.text) && !/csp\.ts$/.test(file.path)).map(file => file.path);
    expect(offenders).toEqual([]);
  });
});
