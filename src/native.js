// Inside the Android app (Capacitor shell, see mobile/) a WebView can't save
// blob downloads or open WhatsApp/Gmail links by itself. This hands those to
// the native InstaFin plugin, so every existing download/share button works
// unchanged. On the website none of this runs.

export const isNativeApp = !!window.Capacitor?.isNativePlatform?.();
// The native bridge exposes plugins on Capacitor.Plugins; registerPlugin only
// exists in the @capacitor/core npm package, which this app does not bundle.
const plugin = isNativeApp ? window.Capacitor.Plugins.InstaFin : null;

export const appInfo = () => (plugin ? plugin.info() : Promise.resolve(null));
export const openExternal = (url) => plugin.openUrl({ url });

// ponytail: whole file goes through base64 in memory; fine for documents and
// zips of a few tens of MB. Stream to disk natively if bigger zips crash.
async function saveViaApp(href, name) {
  try {
    const blob = await (await fetch(href)).blob();
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    const mime = blob.type || 'application/octet-stream';
    let file = name || 'document';
    if (!file.includes('.') && /^(application\/pdf|image\/)/.test(mime)) file += '.' + mime.split('/')[1].replace('jpeg', 'jpg').split(/[+;]/)[0];
    await plugin.saveFile({ data, name: file, mime });
  } catch (err) {
    alert(`Download failed: ${err?.message || err}`);
  }
}

const isExternal = (href) => /^(https?:|mailto:|tel:|whatsapp:|intent:)/i.test(href) && !href.startsWith(location.origin);

// Returns true when the click was handled natively.
function handleAnchor(a) {
  const href = a.href;
  if (!href) return false;
  if (a.hasAttribute('download') || href.startsWith('blob:') || href.startsWith('data:')) {
    saveViaApp(href, a.getAttribute('download'));
    return true;
  }
  if (isExternal(href)) {
    openExternal(href);
    return true;
  }
  return false;
}

if (isNativeApp) {
  document.documentElement.classList.add('native-app');

  // Programmatic downloads: `a.download = ...; a.click()` (used all over the app, and by xlsx).
  const nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!handleAnchor(this)) nativeClick.call(this);
  };

  // Tapped links: <a download> buttons and target=_blank links.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a');
    if (a && handleAnchor(a)) e.preventDefault();
  }, true);

  // window.open(wa.me / gmail / file links) -> the right app on the phone.
  const nativeOpen = window.open;
  window.open = (url, ...rest) => {
    const href = url ? new URL(url, location.href).href : '';
    if (href.startsWith('blob:')) { saveViaApp(href, 'document'); return null; }
    if (isExternal(href)) { openExternal(href); return null; }
    return nativeOpen.call(window, url, ...rest);
  };
}
