import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Crown, LogOut, Palette, RefreshCw, Search, Shield, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { Avatar, timeAgo } from './ui.jsx';
import ThreeDotMenu from './ThemePicker.jsx';

export default function Header({
  role,
  onRoleChange,
  authProfile,
  onSignOut,
  currentUser,
  search,
  onSearch,
  notifications,
  onOpenNotification,
  onMarkAllRead,
  onRefresh,
  refreshing,
  liveStatus,
}) {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const close = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-1.5 px-3 py-3 sm:gap-3 sm:px-6">
        {/* Mobile logo */}
        <div className="flex items-center gap-2 md:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <span className="leading-tight">
            <span className="block font-display text-sm font-bold tracking-wide sm:text-base">
              TEAM<span className="text-gradient">ERROR</span>
            </span>
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              <span className={`h-2 w-2 rounded-full ${liveStatus === 'live' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : liveStatus === 'connecting' ? 'animate-pulse bg-amber-300' : 'bg-rose-400'}`} aria-hidden="true" />
              {liveStatus === 'live' ? 'Live' : liveStatus === 'connecting' ? 'Connecting' : 'Offline'} · v1.9
            </span>
          </span>
        </div>

        {/* Live search */}
        <div className="relative mx-auto hidden w-full max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search members, tickets, suggestions…"
            className="input pl-10 pr-9"
            aria-label="Search"
          />
          {search && (
            <button
              onClick={() => onSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0 sm:gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-[#151522] px-2.5 py-2 text-sm font-semibold text-white transition hover:border-cyan-300/60 active:scale-[0.98] disabled:opacity-70 sm:px-3"
            aria-label="Refresh"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden lg:inline">{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('errorhere-open-menu', { detail: 'theme' }))}
            className="btn-ghost hidden !px-2.5 sm:inline-flex sm:!px-3"
            aria-label="Theme"
            title="Theme"
          >
            <Palette className="h-4 w-4 text-violet-300" />
            <span className="hidden lg:inline">Theme</span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('errorhere-open-menu', { detail: 'animation' }))}
            className="btn-ghost hidden !px-2.5 sm:inline-flex sm:!px-3"
            aria-label="Animation (Officer+)"
            title="Animation (Officer+)"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span className="hidden lg:inline">Animation</span>
          </button>
          <ThreeDotMenu authProfile={authProfile} currentUser={currentUser} onSignOut={onSignOut} onRefresh={onRefresh} refreshing={refreshing} liveStatus={liveStatus} />
          {/* Role: locked badge in secure mode, switcher in demo mode */}
          {authProfile ? (
            <div className="flex items-center gap-2">
              <span className={`chip ${authProfile.role === 'leader' ? 'border-amber-300/40 bg-amber-400/10 text-amber-300' : authProfile.role === 'acting' ? 'border-orange-300/40 bg-orange-400/10 text-orange-300' : authProfile.role === 'officer' ? 'border-violet-300/40 bg-violet-400/10 text-violet-300' : 'border-cyan-300/40 bg-cyan-400/10 text-cyan-300'}`}>
                <ShieldCheck className="h-3 w-3" />{' '}
                <span className="hidden sm:inline">{{ leader: 'Guild Leader', acting: 'Acting Guild Leader', officer: 'Officer', member: 'Member' }[authProfile.role] || authProfile.role}</span>
                <span className="sm:hidden">{{ leader: 'Leader', acting: 'AGL', officer: 'Officer', member: 'Member' }[authProfile.role] || authProfile.role}</span>
              </span>
              <button type="button" onClick={onSignOut} className="btn-ghost hidden !px-2.5 sm:inline-flex" aria-label="Log out" title="Log out">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
          <div className="flex rounded-xl border border-white/10 bg-black/40 p-1" role="tablist" aria-label="Switch role">
            {[
              { id: 'Member', icon: User },
              { id: 'Leader', icon: Crown },
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={role === id}
                onClick={() => onRoleChange(id)}
                className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
                  role === id ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {role === id && (
                  <motion.span
                    layoutId="role-pill"
                    className={`absolute inset-0 rounded-lg ${
                      id === 'Leader'
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-glowAmber'
                        : 'bg-gradient-to-r from-cyan-400 to-violet-500 shadow-glowCyan'
                    }`}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{id}</span>
              </button>
            ))}
          </div>
          )}

          {/* Notifications */}
          <div className="relative" ref={bellRef}>
            <button
              onClick={() => setBellOpen((v) => !v)}
              className="relative inline-flex items-center justify-center rounded-xl border border-white/25 bg-[#151522] px-2.5 py-2 text-white transition hover:border-cyan-300/60 active:scale-[0.98]"
              aria-label={`Notifications, ${unread} unread`}
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-glowAmber">
                  {unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-full z-30 mt-2 w-[min(20rem,85vw)] overflow-hidden rounded-2xl border border-white/25 bg-[#0d0d16] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                    <p className="font-display text-sm font-bold">Notifications</p>
                    {unread > 0 && (
                      <button onClick={onMarkAllRead} className="text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 && (
                      <p className="px-4 py-8 text-center text-sm text-zinc-400">All caught up. GG!</p>
                    )}
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          onOpenNotification(n);
                          setBellOpen(false);
                        }}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.05]"
                      >
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-zinc-700' : 'bg-cyan-300 shadow-glowCyan'}`} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-zinc-100">{n.title}</span>
                          <span className="block truncate text-xs text-zinc-400">{n.body}</span>
                          <span className="text-[11px] text-zinc-400">{timeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Current user */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <Avatar name={currentUser.ign} size="h-9 w-9 text-xs" />
            <div className="leading-tight">
              <p className="text-sm font-bold">{currentUser.ign}</p>
              <p className={`text-[11px] font-semibold uppercase tracking-wider ${role === 'Leader' ? 'text-amber-300' : 'text-cyan-300'}`}>
                {role === 'Leader' ? 'Guild Leader' : currentUser.role}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile search row */}
      <div className="px-4 pb-3 sm:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search members, tickets…"
            className="input pl-10"
            aria-label="Search"
          />
        </div>
      </div>
    </header>
  );
}
