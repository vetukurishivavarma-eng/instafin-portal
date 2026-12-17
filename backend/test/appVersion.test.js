import { describe, it, expect } from 'vitest';
import { parseRelease } from '../src/routes/appVersion.js';

const apk = [{ name: 'instafin-1.0.0.apk', browser_download_url: 'https://x/instafin.apk' }];

describe('parseRelease', () => {
  it('reads build, mandatory flag and APK url', () => {
    const r = parseRelease({ tag_name: 'app-v1.2.0', body: 'build: 7\nmandatory: yes\n- Faster lists', assets: apk });
    expect(r).toMatchObject({ version: '1.2.0', build: 7, mandatory: true, download_url: 'https://x/instafin.apk', notes: '- Faster lists' });
  });
  it('ignores non-app tags, missing build or missing APK', () => {
    expect(parseRelease({ tag_name: 'v1.0.0', body: 'build: 1', assets: apk })).toBeNull();
    expect(parseRelease({ tag_name: 'app-v1.0.0', body: 'no build line', assets: apk })).toBeNull();
    expect(parseRelease({ tag_name: 'app-v1.0.0', body: 'build: 1', assets: [] })).toBeNull();
  });
});
