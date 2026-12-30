import { motion } from 'framer-motion';
import { Shield, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { GUILD } from '../data/mockData.js';

export default function Sidebar({ items, active, onNavigate, collapsed, onToggleCollapse, role, onResetDemo }) {
  return (
    <>
      {/* Desktop / tablet sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 248 }}
        transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        className="sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#0d0d16]/80 backdrop-blur-xl md:flex"
      >
        <div className="flex items-center gap-3 px-4 pb-2 pt-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-600 shadow-glowCyan">
            <Shield className="h-6 w-6 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-display text-lg font-bold leading-tight tracking-wide">
                TEAM<span className="text-gradient">ERROR</span>
              </p>
              <p className="truncate text-[11px] uppercase tracking-widest text-zinc-400">
                {GUILD.tag} · Lv.{GUILD.level}
              </p>
            </div>
          )}
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Primary">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-400/20 to-violet-500/20 text-white shadow-glowCyan'
                    : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-cyan-300 to-violet-400"
                  />
                )}
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-cyan-300' : 'group-hover:text-cyan-300'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge > 0 && (
                  <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
                {collapsed && item.badge > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          {!collapsed && (
            <p className="px-2 pb-1 text-[11px] uppercase tracking-widest text-zinc-400">
              Viewing as {role}
            </p>
          )}
          {onResetDemo && (
          <button
            onClick={onResetDemo}
            title="Reset demo data"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-amber-300"
          >
            <RotateCcw className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && 'Reset demo data'}
          </button>
          )}
          <button
            onClick={onToggleCollapse}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-[18px] w-[18px]" /> : <ChevronLeft className="h-[18px] w-[18px]" />}
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </motion.aside>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0d16]/[0.92] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        aria-label="Primary mobile"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[10px] font-semibold transition ${
                  isActive ? 'text-cyan-300' : 'text-zinc-400'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </span>
                {item.shortLabel || item.label}
                {isActive && (
                  <motion.span layoutId="mobile-nav-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-cyan-300" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
