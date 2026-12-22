import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/** Error thrown when a merchant-supplied URL points at a non-public destination. */
export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeUrlError';
  }
}

function ipv4Parts(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

/**
 * True when an IP literal is loopback, private, link-local (cloud metadata),
 * carrier-grade NAT, documentation, multicast or otherwise not a public host.
 */
export function isPrivateIp(ip: string): boolean {
  const raw = ip.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0] ?? '';
  if (!raw) return true;
  if (raw.startsWith('::ffff:')) return isPrivateIp(raw.slice(7));
  const family = isIP(raw);
  if (family === 4) {
    const p = ipv4Parts(raw);
    if (!p) return true;
    const [a, b] = p as [number, number, number, number];
    if (a === 0 || a === 10 || a === 127 || a >= 224 || a === 255) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && (b === 0 || b === 2)) return true;
    if (a === 198 && (b === 18 || b === 19 || b === 51)) return true;
    if (a === 203 && b === 0) return true;
    return false;
  }
  if (family === 6) {
    if (raw === '::' || raw === '::1') return true;
    const first = parseInt(raw.split(':')[0] || '0', 16);
    if (Number.isNaN(first)) return true;
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link local
    if ((first & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (raw.startsWith('64:ff9b:')) return true; // NAT64
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.home.arpa')) return true;
  if (host === 'metadata.google.internal' || host === 'metadata') return true;
  return false;
}

/**
 * Validate a merchant-supplied outbound URL (webhooks). Rejects non-http(s)
 * schemes, credentials in the URL, localhost-like names and any hostname that
 * resolves to a private/loopback/link-local address. Redirects must be disabled
 * by the caller so a public URL cannot bounce the request to an internal one.
 */
export async function assertPublicHttpUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError('INVALID_URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new UnsafeUrlError('INVALID_SCHEME');
  if (url.username || url.password) throw new UnsafeUrlError('URL_CREDENTIALS');
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  if (isBlockedHostname(hostname)) throw new UnsafeUrlError('PRIVATE_HOST');
  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new UnsafeUrlError('PRIVATE_IP');
    return url;
  }
  let addresses: { address: string }[];
  try {
    addresses = await lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError('DNS_LOOKUP_FAILED');
  }
  if (!addresses.length) throw new UnsafeUrlError('DNS_LOOKUP_FAILED');
  for (const entry of addresses) {
    if (isPrivateIp(entry.address)) throw new UnsafeUrlError('PRIVATE_IP');
  }
  return url;
}
