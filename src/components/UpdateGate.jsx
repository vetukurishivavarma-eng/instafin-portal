import React, { useEffect, useState } from 'react';
import API_BASE from '../config/api';
import { isNativeApp, appInfo, openExternal } from '../native';

// Android app only: on open, ask the backend whether a newer APK is out (same
// scheme as NG POS). "Later" is allowed grace_count times per release, then the
// update is required. A failed check never blocks the app.
export default function UpdateGate() {
  const [update, setUpdate] = useState(null); // { latest, canLater }

  useEffect(() => {
    if (!isNativeApp) return;
    (async () => {
      try {
        const info = await appInfo();
        const res = await fetch(`${API_BASE}/app/version?build=${info.versionCode}`);
        const v = await res.json();
        if (!v.update_available) return;
        const laterKey = `instafin_update_later_${v.latest.build}`;
        const used = Number(localStorage.getItem(laterKey) || 0);
        setUpdate({ latest: v.latest, laterKey, canLater: !v.mandatory && used < v.grace_count, left: v.grace_count - used });
      } catch {
        // offline / server asleep: try again next open
      }
    })();
  }, []);

  if (!update) return null;
  const { latest, canLater, laterKey, left } = update;

  const later = () => {
    localStorage.setItem(laterKey, String(Number(localStorage.getItem(laterKey) || 0) + 1));
    setUpdate(null);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white/15 flex items-center justify-center mb-3">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
          <h2 className="text-xl font-extrabold text-white">Update available</h2>
          <p className="text-blue-100 text-sm mt-1">InstaFin {latest.version}</p>
        </div>
        <div className="p-6">
          {latest.notes && (
            <div className="text-sm text-gray-600 whitespace-pre-line bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 mb-4">{latest.notes}</div>
          )}
          <p className="text-xs text-gray-500 mb-4">
            Tap <strong>Update now</strong>, let the download finish, then open it and tap <strong>Install</strong>.
            {!canLater && ' This update is required to keep using the app.'}
          </p>
          <button
            onClick={() => openExternal(latest.download_url)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm shadow-lg active:scale-[0.98] transition-transform"
          >
            Update now
          </button>
          {canLater && (
            <button onClick={later} className="w-full mt-2 py-3 rounded-2xl text-gray-500 font-semibold text-sm hover:bg-gray-50">
              Later ({left} left)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
