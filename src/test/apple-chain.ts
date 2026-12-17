import { createPrivateKey, generateKeyPairSync, sign as cryptoSign, type KeyObject, X509Certificate } from 'node:crypto';

/**
 * Builds a throwaway certificate chain shaped like Apple's (root, intermediate, leaf, all P-256) and signs JWS with it,
 * so the checks in src/features/plus/store/apple.ts can be tried with no Apple account. Nothing here is a real Apple key.
 */

const len = (n: number) => (n < 0x80 ? Buffer.from([n]) : n < 0x100 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 0xff]));
const tlv = (tag: number, ...parts: Buffer[]) => { const body = Buffer.concat(parts); return Buffer.concat([Buffer.from([tag]), len(body.length), body]); };
const seq = (...parts: Buffer[]) => tlv(0x30, ...parts);
const oid = (dotted: string) => {
  const [a, b, ...rest] = dotted.split('.').map(Number);
  const bytes = [a * 40 + b];
  for (const n of rest) { const chunk = [n & 0x7f]; let v = n >> 7; while (v > 0) { chunk.unshift((v & 0x7f) | 0x80); v >>= 7; } bytes.push(...chunk); }
  return tlv(0x06, Buffer.from(bytes));
};
const int = (n: number) => tlv(0x02, Buffer.from([n]));
const utc = (date: Date) => tlv(0x17, Buffer.from(date.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z'));
const name = (cn: string) => seq(tlv(0x31, seq(oid('2.5.4.3'), tlv(0x0c, Buffer.from(cn)))));
const ECDSA_SHA256 = seq(oid('1.2.840.10045.4.3.2'));

type Key = { privateKey: KeyObject; publicKey: KeyObject };
const newKey = (): Key => generateKeyPairSync('ec', { namedCurve: 'P-256' });

function certificate(subject: string, subjectKey: Key, issuer: string, issuerKey: Key, serial: number, valid: { from: Date; to: Date }, extensionOid?: string): X509Certificate {
  const extensions = extensionOid ? tlv(0xa3, seq(seq(oid(extensionOid), tlv(0x04, Buffer.from([0x05, 0x00]))))) : Buffer.alloc(0);
  const tbs = seq(tlv(0xa0, int(2)), int(serial), ECDSA_SHA256, name(issuer), seq(utc(valid.from), utc(valid.to)), name(subject), subjectKey.publicKey.export({ type: 'spki', format: 'der' }), extensions);
  const signature = cryptoSign('sha256', tbs, issuerKey.privateKey);
  return new X509Certificate(seq(tbs, ECDSA_SHA256, tlv(0x03, Buffer.concat([Buffer.from([0]), signature]))));
}

export type TestChain = {
  /** The root's fingerprint in the form apple.ts pins. */
  rootFingerprint: string;
  /** A signed JWS with this chain in its header. */
  jws(payload: Record<string, unknown>): string;
};

export function appleTestChain(options: { expired?: boolean; noLeafMark?: boolean; swapRoot?: boolean } = {}): TestChain {
  const [rootKey, midKey, leafKey, otherKey] = [newKey(), newKey(), newKey(), newKey()];
  const valid = options.expired ? { from: new Date('2020-01-01T00:00:00Z'), to: new Date('2021-01-01T00:00:00Z') } : { from: new Date('2020-01-01T00:00:00Z'), to: new Date('2049-01-01T00:00:00Z') };
  const root = certificate('Test Root', rootKey, 'Test Root', rootKey, 1, valid);
  const mid = certificate('Test Intermediate', midKey, 'Test Root', rootKey, 2, valid, '1.2.840.113635.100.6.2.1');
  // A leaf signed by a key that is not the intermediate's: the chain must fail.
  const leaf = certificate('Test Leaf', leafKey, 'Test Intermediate', options.swapRoot ? otherKey : midKey, 3, valid, options.noLeafMark ? undefined : '1.2.840.113635.100.6.11.1');
  const x5c = [leaf, mid, root].map(cert => cert.raw.toString('base64'));
  return {
    rootFingerprint: root.fingerprint256,
    jws(payload) {
      const head = Buffer.from(JSON.stringify({ alg: 'ES256', x5c })).toString('base64url');
      const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
      const signature = cryptoSign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey(leafKey.privateKey.export({ type: 'pkcs8', format: 'pem' })), dsaEncoding: 'ieee-p1363' });
      return `${head}.${body}.${signature.toString('base64url')}`;
    },
  };
}
