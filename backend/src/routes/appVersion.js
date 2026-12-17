import express from 'express';

/**
 * Which Android build is current — the app asks on every open (no login needed:
 * an outdated build should be told before it reaches the login screen).
 *
 * Publishing a GitHub release IS the release: the "Android app" workflow tags
 * `app-vX.Y.Z`, attaches the APK and writes `build: N` (the versionCode) in the
 * notes. Same scheme as NG POS. A line `mandatory: yes` in the notes makes the
 * update compulsory straight away.
 */
const router = express.Router();

const GITHUB_RELEASES = 'https://api.github.com/repos/vetukurishivavarma-eng/instafin-portal/releases?per_page=20';
const GRACE_COUNT = 2;

export function parseRelease(r) {
  const body = r.body || '';
  const build = Number(/^\s*build:\s*(\d+)/im.exec(body)?.[1]);
  const apk = (r.assets || []).find((a) => a.name.toLowerCase().endsWith('.apk'));
  if (!r.tag_name?.startsWith('app-v') || r.draft || r.prerelease || !apk || !Number.isInteger(build)) return null;
  return {
    version: r.tag_name.replace(/^app-v/, ''),
    build,
    mandatory: /^\s*mandatory:\s*yes/im.test(body),
    download_url: apk.browser_download_url,
    notes: body.split('\n').filter((l) => l.trim().startsWith('-')).slice(0, 4).join('\n'),
    published_at: r.published_at,
  };
}

let cache = null; // { at, value }

async function latestRelease() {
  // 5 minutes: GitHub allows 60 unauthenticated calls an hour per address.
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.value;
  let value = cache?.value ?? null;
  try {
    const res = await fetch(GITHUB_RELEASES, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const list = (await res.json()).map(parseRelease).filter(Boolean);
      value = list.sort((a, b) => b.build - a.build)[0] ?? null;
    }
  } catch {
    // keep the last known answer
  }
  cache = { at: Date.now(), value };
  return value;
}

router.get('/version', async (req, res) => {
  const installed = Number.parseInt(req.query.build, 10) || 0;
  const latest = await latestRelease();
  // No release (or GitHub unreachable) answers "you are current": a failed check
  // must never lock anyone out of the app.
  const updateAvailable = !!latest && installed < latest.build;
  const mandatory = updateAvailable && latest.mandatory;
  res.json({
    update_available: updateAvailable,
    mandatory,
    grace_count: mandatory ? 0 : GRACE_COUNT,
    current_build: installed,
    latest,
  });
});

export default router;
