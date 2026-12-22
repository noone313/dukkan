import { describe, expect, it } from 'vitest';
import { assertPublicHttpUrl, isPrivateIp, UnsafeUrlError } from './ssrf';

describe('SSRF URL guard', () => {
  it('classifies private, loopback, link-local and metadata addresses', () => {
    for (const ip of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.0.1',
      '192.168.1.10',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '::1',
      'fe80::1',
      'fd00::1',
      '::ffff:127.0.0.1',
    ]) {
      expect(isPrivateIp(ip), ip).toBe(true);
    }
    expect(isPrivateIp('93.184.216.34')).toBe(false);
    expect(isPrivateIp('8.8.8.8')).toBe(false);
  });

  it('rejects localhost, metadata hosts, credentials and non-http schemes', async () => {
    for (const url of [
      'http://localhost:4000/api/health',
      'http://127.0.0.1/',
      'http://169.254.169.254/latest/meta-data/',
      'http://metadata.google.internal/',
      'http://[::1]/',
      'http://user:pass@example.com/',
      'file:///etc/passwd',
      'gopher://example.com/',
    ]) {
      await expect(assertPublicHttpUrl(url), url).rejects.toBeInstanceOf(UnsafeUrlError);
    }
  });
});
