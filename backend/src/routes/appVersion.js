import express from 'express';

/**
 * Which Android build is current — the app asks on every open (no login needed:
 * an outdated build should be told before it reaches the login screen).
 *
 * The "Android app" GitHub workflow publishes release app-vX.Y.Z with the APK
 * and a version.json ({ version, build, mandatory, notes, download_url }).
 * We read version.json through github.com's "latest release" download link,
 * NOT the GitHub API: Render's outbound IPs are shared, so the API's 60/hour
 * unauthenticated limit is already used up by other tenants.
 */
const router = express.Router();

const LATEST_JSON = 'https://github.com/vetukurishivavarma-eng/instafin-portal/releases/latest/download/version.json';
const GRACE_COUNT = 2;

export function parseVersionJson(v) {
  if (!v || typeof v.version !== 'string' || !Number.isInteger(v.build) || !/^https:\/\//.test(v.download_url || '')) return null;
  return {
    version: v.version,
    build: v.build,
    mandatory: v.mandatory === true,
    download_url: v.download_url,
    notes: typeof v.notes === 'string' ? v.notes : '',
  };
}

let cache = null; // { at, value }

async function latestRelease() {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.value;
  let value = cache?.value ?? null;
  try {
    const res = await fetch(LATEST_JSON, { signal: AbortSignal.timeout(6000) });
    if (res.ok) value = parseVersionJson(await res.json());
    else if (res.status !== 404) console.error(`[app-version] GitHub answered ${res.status}`);
  } catch (err) {
    console.error('[app-version] could not read latest release:', err.message);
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
