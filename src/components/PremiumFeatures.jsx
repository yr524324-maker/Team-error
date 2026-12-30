import { motion } from 'framer-motion';
import { Crown, Download, Lock, Palette, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthGate.jsx';
import { PERSONAL_THEMES, applyPersonalTheme, themeStorageKey } from '../theme.js';
import { fadeUp } from './ui.jsx';

// Premium features: only people the Leader gave Leader/Officer access can
// use these. Members see a locked note.
function downloadCsv(filename, rows) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
    .join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}



export default function PremiumFeatures({ role, members, tickets }) {
  const { user } = useAuth();
  const themeKey = themeStorageKey(user?.email);
  const [theme, setTheme] = useState(() => localStorage.getItem(themeKey) || 'aurora');
  useEffect(() => {
    applyPersonalTheme(theme);
  }, [role, theme]);

  if (role === 'Member') {
    return (
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="glass mt-4 flex items-center gap-3 border-amber-300/20 p-4 text-sm text-zinc-400"
      >
        <Lock className="h-5 w-5 shrink-0 text-amber-300" />
        <p>
          <strong className="text-amber-200">Premium features</strong> are for Officer, Acting
          Guild Leader and Leader access only. Ask the Guild Leader if you need access.
        </p>
      </motion.section>
    );
  }

  const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Approved').length;
  const resolutionRate = tickets.length ? Math.round((resolved / tickets.length) * 100) : 0;
  const highUrgency = tickets.filter((t) => t.urgency === 'High' && t.status !== 'Resolved').length;
  const avgKd = members.length
    ? (members.reduce((sum, m) => sum + Number(m.kd || 0), 0) / members.length).toFixed(2)
    : '0.00';

  const exportRoster = () =>
    downloadCsv('teamerror-roster.csv', [
      ['IGN', 'UID', 'Role', 'Rank', 'K/D', 'Status', 'Join date'],
      ...members.map((m) => [m.ign, m.uid, m.role, m.rank, m.kd, m.status, m.joinDate]),
    ]);

  const exportTickets = () =>
    downloadCsv('teamerror-tickets.csv', [
      ['Type', 'Title', 'Category', 'Urgency', 'Status', 'Upvotes', 'Created'],
      ...tickets.map((t) => [t.type, t.title, t.category, t.urgency, t.status, t.upvotes, t.createdAt]),
    ]);

  return (
    <motion.section
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="glass mt-4 border-amber-300/30 bg-amber-400/[0.04] p-5"
    >
      <h3 className="flex items-center gap-2 font-display text-lg font-bold">
        <Crown className="h-5 w-5 text-amber-300" />
        Premium <span className="text-gradient">{role === 'Officer' ? 'Officer' : role === 'Acting' ? 'Acting Guild Leader' : 'Leader'} Features</span>
        <Sparkles className="h-4 w-4 text-amber-300" />
      </h3>
      <p className="mt-1 text-sm text-zinc-400">
        Officer, Acting Guild Leader and Leader access can use these. Members cannot.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="font-display text-2xl font-bold text-amber-300">{resolutionRate}%</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Resolution rate</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="font-display text-2xl font-bold text-rose-300">{highUrgency}</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">High urgency open</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="font-display text-2xl font-bold text-cyan-300">{avgKd}</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Guild average K/D</p>
        </div>
      </div>
      {role === 'Officer' && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-white">
            <Palette className="h-4 w-4 text-amber-300" /> Your personal theme colour
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            This changes the theme only for you, on this device — the app stays the same for
            everyone else. Everyone can also change it from the three-dot menu at the top.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PERSONAL_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => {
                  setTheme(t.id);
                  localStorage.setItem(themeKey, t.id);
                  applyPersonalTheme(t.id);
                }}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  theme === t.id ? 'border-amber-300/70 text-white' : 'border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ background: `linear-gradient(135deg, ${t.a}, ${t.b})` }}
                />
                {t.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" onClick={exportRoster} className="btn-primary !from-amber-400 !to-orange-500">
          <Download className="h-4 w-4" /> Export roster (CSV)
        </button>
        <button type="button" onClick={exportTickets} className="btn-ghost">
          <Download className="h-4 w-4" /> Export tickets (CSV)
        </button>
      </div>
    </motion.section>
  );
}
