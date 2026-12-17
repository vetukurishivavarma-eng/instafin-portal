import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import API_BASE from '../config/api';

// Everyday screens stay as direct top-level links; less-frequent ones fold
// into a single "More" dropdown per role, so the nav bar no longer needs
// horizontal scrolling as more screens (Audit Log, WhatsApp Intake, ...) get added.
const NAV_LINKS = {
  admin: {
    primary: [
      { to: '/admin/dashboard', label: 'Dashboard' },
      { to: '/admin/leads', label: 'Leads' },
      { to: '/admin/customer-login', label: 'Customer Login' },
      { to: '/admin/credit-query', label: 'Processing & Query' },
      { to: '/admin/sanction', label: 'Sanction' },
      { to: '/admin/disburse', label: 'Disburse' },
    ],
    more: [
      { to: '/admin/revenue', label: 'Revenue' },
      { to: '/admin/executives', label: 'Executives' },
      { to: '/admin/download-forms', label: 'Download Forms' },
      { to: '/admin/lead-archives', label: 'Lead Archives' },
      { to: '/admin/hurdles', label: 'Daily Hurdles' },
      { to: '/admin/audit-log', label: 'Audit Log' },
      { to: '/admin/whatsapp-intake', label: 'WhatsApp Intake' },
    ],
  },
  executive: {
    primary: [
      { to: '/executive/dashboard', label: 'Dashboard' },
      { to: '/executive/leads', label: 'Leads' },
      { to: '/executive/customer-login', label: 'Customer Login' },
      { to: '/executive/checklists', label: 'Checklist & Upload' },
      { to: '/executive/credit-query', label: 'Processing & Query' },
      { to: '/executive/sanction', label: 'Sanction' },
      { to: '/executive/disburse', label: 'Disburse' },
    ],
    more: [
      { to: '/executive/hurdles', label: 'Daily Hurdles' },
    ],
  },
  operations_head: {
    primary: [
      { to: '/operations/dashboard', label: 'Dashboard' },
      { to: '/operations/leads', label: 'Leads' },
      { to: '/operations/customer-login', label: 'Customer Login' },
      { to: '/operations/checklists', label: 'Checklist & Upload' },
      { to: '/operations/credit-query', label: 'Processing & Query' },
      { to: '/operations/sanction', label: 'Sanction' },
      { to: '/operations/disburse', label: 'Disburse' },
    ],
    more: [
      { to: '/operations/download-forms', label: 'Download Forms' },
      { to: '/operations/lead-archives', label: 'Lead Archives' },
      { to: '/operations/hurdles', label: 'Daily Hurdles' },
      { to: '/operations/whatsapp-intake', label: 'WhatsApp Intake' },
    ],
  },
};

// Phones: three everyday screens in a bottom tab bar, everything else under "More".
const MOBILE_TABS = {
  admin: ['/admin/dashboard', '/admin/leads', '/admin/customer-login'],
  executive: ['/executive/leads', '/executive/checklists', '/executive/dashboard'],
  operations_head: ['/operations/dashboard', '/operations/leads', '/operations/checklists'],
};

const TAB_ICONS = {
  Dashboard: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  Leads: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  default: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  More: 'M4 6h16M4 12h16M4 18h16',
};

function TabIcon({ name }) {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d={TAB_ICONS[name] || TAB_ICONS.default} />
    </svg>
  );
}

// Desktop-only "More" dropdown for the less-frequent links of the current role.
function NavMoreMenu({ items, location }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const hasActive = items.some(item => item.to === location.pathname);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-1 text-xs lg:text-sm font-medium transition-colors whitespace-nowrap ${hasActive ? 'text-blue-700 font-bold' : 'text-gray-600 hover:text-blue-700'}`}
      >
        More
        <svg className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-lg border border-gray-150 py-1.5 z-50 animate-fade-in">
          {items.map(item => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`block px-4 py-2 text-sm font-medium transition-colors ${isActive ? 'text-blue-700 font-bold bg-blue-50' : 'text-gray-600 hover:text-blue-700 hover:bg-gray-50'}`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Layout({ children }) {
  const { user, effectiveRole, logout, accessToken, isImpersonating } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Daily Hurdle block state — executives with unresolved overdue tasks are locked
  // out of every screen except the Daily Hurdles page.
  const [blockedState, setBlockedState] = useState(null);
  const isBlocked = effectiveRole === 'executive' && !isImpersonating && blockedState?.blocked;

  const fetchBlockStatus = useCallback(async () => {
    if (effectiveRole !== 'executive' || isImpersonating || !accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/hurdles/block-status`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (res.ok) setBlockedState(await res.json());
    } catch (err) {
      // Silent fail
    }
  }, [effectiveRole, isImpersonating, accessToken]);

  useEffect(() => {
    fetchBlockStatus();
    const interval = setInterval(fetchBlockStatus, 15000); // every 15 seconds
    return () => clearInterval(interval);
  }, [fetchBlockStatus]);

  // Delete request approval state
  const [showDeleteRequests, setShowDeleteRequests] = useState(false);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [confirmApproveId, setConfirmApproveId] = useState(null);
  const [actionError, setActionError] = useState('');

  const fetchPendingCount = useCallback(async () => {
    if (effectiveRole !== 'admin' || !accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/delete-requests/count`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPendingCount(data.count || 0);
      }
    } catch (err) {
      // Silent fail
    }
  }, [effectiveRole, accessToken]);

  const fetchRequests = useCallback(async () => {
    if (effectiveRole !== 'admin' || !accessToken) return;
    setRequestsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/delete-requests`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPendingRequests(data.data || []);
      }
    } catch (err) {
      setActionError('Failed to load requests');
    } finally {
      setRequestsLoading(false);
    }
  }, [effectiveRole, accessToken]);

  // Fetch pending count on mount and periodically
  useEffect(() => {
    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 15000); // every 15 seconds
    return () => clearInterval(interval);
  }, [fetchPendingCount]);

  // Fetch full list when popup opens
  useEffect(() => {
    if (showDeleteRequests) {
      fetchRequests();
      setActionError('');
      setConfirmApproveId(null);
    }
  }, [showDeleteRequests, fetchRequests]);

  const handleApprove = async (requestId) => {
    setApprovingId(requestId);
    setActionError('');
    try {
      const res = await fetch(`${API_BASE}/delete-requests/${requestId}/approve`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        setPendingRequests(prev => prev.filter(r => r.id !== requestId));
        setPendingCount(prev => Math.max(0, prev - 1));
        setConfirmApproveId(null);
      } else {
        const err = await res.json();
        setActionError(err.error || 'Failed to approve');
      }
    } catch (err) {
      setActionError('Failed to approve request');
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (requestId) => {
    setApprovingId(requestId);
    setActionError('');
    try {
      const res = await fetch(`${API_BASE}/delete-requests/${requestId}/reject`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Rejected by admin' })
      });
      if (res.ok) {
        setPendingRequests(prev => prev.filter(r => r.id !== requestId));
        setPendingCount(prev => Math.max(0, prev - 1));
      } else {
        const err = await res.json();
        setActionError(err.error || 'Failed to reject');
      }
    } catch (err) {
      setActionError('Failed to reject request');
    } finally {
      setApprovingId(null);
    }
  };

  // Public pages - no nav
  if (location.pathname === '/login' || location.pathname === '/' || location.pathname === '/features' || location.pathname === '/contact' || location.pathname === '/privacy-policy' || location.pathname === '/ai-bot') {
    return <>{children}</>;
  }

  // Blocked executive gate — only the Daily Hurdles screen stays reachable.
  if (isBlocked && location.pathname !== '/executive/hurdles') {
    const blocking = blockedState?.blocking || [];
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-red-950 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
          <div className="bg-gradient-to-r from-red-600 to-rose-600 px-6 py-8 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-white/15 flex items-center justify-center mb-4">
              <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0-8v4m-9 4a9 9 0 1118 0 9 9 0 01-18 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold text-white">Access Blocked</h1>
            <p className="text-red-100 text-sm mt-2">You have overdue tasks that are not yet justified</p>
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-sm text-gray-600 leading-relaxed mb-5">
              You cannot use any other screen until you provide a <strong>reason for the delay</strong> and an{' '}
              <strong>expected completion date</strong> for each task below. This is required to track
              pending work and keep the pipeline moving.
            </p>
            <div className="space-y-3 mb-6">
              {blocking.length === 0 ? (
                <div className="text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
                  Loading blocked tasks…
                </div>
              ) : (
                blocking.map(t => (
                  <div key={t.id} className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    <span className="text-red-500 mt-0.5">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{t.title}</p>
                      <p className="text-xs text-red-600 font-semibold mt-0.5">
                        Overdue by {t.daysOverdue} day{t.daysOverdue > 1 ? 's' : ''} (deadline {t.deadline || 'n/a'})
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <Link
              to="/executive/hurdles"
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm transition-all shadow-lg"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Go to Daily Hurdles
            </Link>
            <button
              onClick={logout}
              className="w-full mt-3 py-2.5 rounded-2xl border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50 text-sm font-semibold transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getLinkClass = (path) => {
    const isActive = location.pathname === path;
    return `text-xs lg:text-sm font-medium transition-colors whitespace-nowrap ${isActive ? 'text-blue-700 font-bold' : 'text-gray-600 hover:text-blue-700'}`;
  };


  const allLinks = [...(NAV_LINKS[effectiveRole]?.primary || []), ...(NAV_LINKS[effectiveRole]?.more || [])];
  const tabPaths = MOBILE_TABS[effectiveRole] || [];
  const mobileTabs = tabPaths.map(p => allLinks.find(l => l.to === p)).filter(Boolean);
  const moreLinks = allLinks.filter(l => !tabPaths.includes(l.to));
  const moreActive = moreLinks.some(l => l.to === location.pathname);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-[4rem] py-3">
            <div className="flex items-center">
              <Link to={effectiveRole === 'admin' ? '/admin/dashboard' : effectiveRole === 'operations_head' ? '/operations/dashboard' : effectiveRole === 'executive' ? '/executive/dashboard' : '/'} className="text-2xl font-bold text-blue-700">InstaFin</Link>
              {user && (
                <span className="ml-3 px-2.5 py-0.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full uppercase">
                  {user.role}
                </span>
              )}
            </div>
            
            {/* Phones: the bottom tab bar is the navigation; the top bar keeps just the bell. */}
            {effectiveRole === 'admin' && (
              <button
                onClick={() => setShowDeleteRequests(true)}
                className="md:hidden relative p-2 rounded-xl text-gray-500 hover:bg-gray-100"
                aria-label="Pending delete requests"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {pendingCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </button>
            )}

            {/* Desktop navigation */}
            <div className="hidden md:flex md:items-center gap-x-3 lg:gap-x-4">
              {(NAV_LINKS[effectiveRole]?.primary || []).map(item => (
                <Link key={item.to} to={item.to} className={getLinkClass(item.to)}>{item.label}</Link>
              ))}
              <NavMoreMenu items={NAV_LINKS[effectiveRole]?.more || []} location={location} />

              <div className="flex items-center space-x-3 ml-2 border-l pl-3 border-gray-200">
                {/* Bell icon for admin - delete request notifications */}
                {effectiveRole === 'admin' && (
                  <div className="relative">
                    <button
                      onClick={() => setShowDeleteRequests(true)}
                      className="relative p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                      title="Pending Delete Requests — requires admin approval"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                      {pendingCount > 0 && (
                        <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold leading-none text-white bg-red-500 rounded-full border-2 border-white">
                          {pendingCount > 9 ? '9+' : pendingCount}
                        </span>
                      )}
                    </button>
                  </div>
                )}
                <span className="text-xs lg:text-sm font-semibold text-gray-700">{user?.name}</span>
                <button onClick={logout} className="text-xs lg:text-sm font-semibold text-gray-500 hover:text-red-600 transition-colors">Logout</button>
              </div>
            </div>
          </div>

          </div>
      </nav>

      {/* Phone bottom tab bar — sits above the phone's own back/home bar (safe-area padding). */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="grid grid-cols-4">
          {mobileTabs.map(item => {
            const active = location.pathname === item.to;
            return (
              <Link key={item.to} to={item.to} onClick={() => setMobileMenuOpen(false)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[60px] text-[11px] font-semibold ${active ? 'text-blue-700' : 'text-gray-500'}`}>
                <TabIcon name={item.label} />
                <span className="truncate max-w-full px-1">{item.label === 'Checklist & Upload' ? 'Checklist' : item.label}</span>
              </Link>
            );
          })}
          <button onClick={() => setMobileMenuOpen(o => !o)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[60px] text-[11px] font-semibold ${mobileMenuOpen || moreActive ? 'text-blue-700' : 'text-gray-500'}`}>
            <TabIcon name="More" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* "More" sheet: every other screen, the user, logout. */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-black/40 animate-fade-in" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-2xl max-h-[75vh] overflow-y-auto animate-slide-up"
            style={{ paddingBottom: 'calc(64px + env(safe-area-inset-bottom))' }}
            onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto mt-3" />
            <div className="px-5 pt-4 pb-3 flex items-center gap-3 border-b border-gray-100">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center">
                {(user?.name || '?').trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs font-semibold text-blue-700 uppercase">{user?.role?.replace('_', ' ')}</p>
              </div>
            </div>
            <div className="p-3 grid grid-cols-1 gap-1">
              {moreLinks.map(item => (
                <Link key={item.to} to={item.to} onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-[15px] font-semibold ${location.pathname === item.to ? 'bg-blue-50 text-blue-700' : 'text-gray-700 active:bg-gray-50'}`}>
                  <span className={location.pathname === item.to ? 'text-blue-600' : 'text-gray-400'}><TabIcon name={item.label} /></span>
                  {item.label}
                </Link>
              ))}
              <button onClick={logout} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-[15px] font-semibold text-red-600 active:bg-red-50 mt-1 border-t border-gray-100">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Requests Approval Popup */}
      {showDeleteRequests && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md overflow-y-auto flex justify-center items-start z-[100] p-4 animate-fade-in">
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full relative shadow-2xl animate-slide-up border border-gray-150 my-8"
            style={{ maxHeight: '85vh', overflowY: 'auto' }}
          >
            <button
              onClick={() => setShowDeleteRequests(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">Delete Requests</h2>
                <p className="text-sm text-gray-500 font-medium">
                  {pendingCount > 0
                    ? `${pendingCount} pending request${pendingCount > 1 ? 's' : ''} awaiting your review`
                    : 'No pending delete requests'}
                </p>
              </div>
            </div>

            {actionError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl mt-4 text-sm">
                {actionError}
              </div>
            )}

            <div className="mt-5 space-y-3">
              {requestsLoading ? (
                <div className="text-center py-8 text-gray-400 font-semibold animate-pulse">Loading requests...</div>
              ) : pendingRequests.length === 0 ? (
                <div className="text-center py-8 text-gray-400 font-semibold border-2 border-dashed border-gray-200 rounded-2xl">
                  All clear — no delete requests pending
                </div>
              ) : (
                pendingRequests.map(req => (
                  <div key={req.id} className="border border-gray-200 rounded-2xl p-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900 text-sm">{req.customer_name}</span>
                          <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold uppercase">Delete</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Requested by <span className="font-semibold text-gray-700">{req.requested_by_name}</span>
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(req.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                        {req.reason && (
                          <div className="mt-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
                            <p className="text-xs font-semibold text-gray-600">Reason:</p>
                            <p className="text-xs text-gray-700 mt-0.5">{req.reason}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        {confirmApproveId === req.id ? (
                          <>
                            <button
                              onClick={() => handleApprove(req.id)}
                              disabled={approvingId === req.id}
                              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                            >
                              {approvingId === req.id ? 'Approving...' : 'Yes, Delete'}
                            </button>
                            <button
                              onClick={() => setConfirmApproveId(null)}
                              disabled={approvingId === req.id}
                              className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => setConfirmApproveId(req.id)}
                              disabled={approvingId !== null}
                              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(req.id)}
                              disabled={approvingId !== null}
                              className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {confirmApproveId === req.id && (
                      <div className="mt-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                        <p className="text-xs font-bold text-red-700">⚠️ Confirm Deletion</p>
                        <p className="text-xs text-red-600 mt-0.5">
                          This will permanently delete "{req.customer_name}" and all associated records (bank data, status history, documents). This action cannot be undone.
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setShowDeleteRequests(false)}
              className="w-full mt-5 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold transition-all text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto pt-4 pb-28 sm:pt-6 md:pb-6 px-3 sm:px-6 lg:px-8 app-content">
        {children}
      </main>
    </div>
  );
}
