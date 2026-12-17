import { describe, it, expect } from 'vitest';
import { parseVersionJson } from '../src/routes/appVersion.js';

describe('parseVersionJson', () => {
  it('accepts what the Android workflow writes', () => {
    const v = { version: '1.2.0', build: 7, mandatory: true, notes: '- Faster lists', download_url: 'https://github.com/x/instafin-1.2.0.apk' };
    expect(parseVersionJson(v)).toEqual(v);
  });
  it('rejects anything malformed', () => {
    expect(parseVersionJson(null)).toBeNull();
    expect(parseVersionJson({ version: '1.0.0', build: '3', download_url: 'https://x' })).toBeNull();
    expect(parseVersionJson({ version: '1.0.0', build: 3, download_url: 'http://x' })).toBeNull();
  });
});
