import { useEffect, useRef } from 'react';
import { motion, useInView, animate } from 'framer-motion';

const COARSE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
// On phones: no entrance/stagger animation at all (felt like lag on lists).
export const fadeUp = COARSE
  ? { hidden: { opacity: 1, y: 0 }, show: () => ({ opacity: 1, y: 0, transition: { duration: 0 } }) }
  : {
      hidden: { opacity: 0, y: 18 },
      show: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { delay: i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
      }),
    };

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

const STATUS_STYLES = {
  Pending: 'border-amber-300/40 bg-amber-400/10 text-amber-300',
  'In Review': 'border-cyan-300/40 bg-cyan-400/10 text-cyan-300',
  Resolved: 'border-emerald-300/40 bg-emerald-400/10 text-emerald-300',
  Approved: 'border-violet-300/40 bg-violet-400/10 text-violet-300',
  Active: 'border-emerald-300/40 bg-emerald-400/10 text-emerald-300',
  Inactive: 'border-zinc-500/40 bg-zinc-500/10 text-zinc-400',
};

const URGENCY_STYLES = {
  Low: 'border-zinc-400/30 bg-zinc-400/10 text-zinc-300',
  Medium: 'border-amber-300/40 bg-amber-400/10 text-amber-300',
  High: 'border-rose-300/40 bg-rose-400/10 text-rose-300',
};

export function StatusBadge({ status }) {
  return <span className={`chip ${STATUS_STYLES[status] || STATUS_STYLES.Pending}`}>{status}</span>;
}

export function UrgencyBadge({ urgency }) {
  return (
    <span className={`chip ${URGENCY_STYLES[urgency] || URGENCY_STYLES.Low}`}>
      {urgency} urgency
    </span>
  );
}

const AVATAR_GRADIENTS = [
  'from-cyan-400 to-blue-600',
  'from-violet-400 to-fuchsia-600',
  'from-amber-400 to-orange-600',
  'from-emerald-400 to-teal-600',
  'from-rose-400 to-red-600',
];

export function Avatar({ name, size = 'h-10 w-10 text-sm' }) {
  name = name || '?';
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_GRADIENTS.length;
  const initials = name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || '?';
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-display font-bold text-white ${AVATAR_GRADIENTS[idx]} ${size}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

/** Animated number counter for stat cards. */
export function AnimatedCounter({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const prev = useRef(0);

  useEffect(() => {
    if (!ref.current) return;
    if (COARSE) { ref.current.textContent = Math.round(value).toLocaleString('en-IN'); prev.current = value; return; }
    if (!inView) return;
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = Math.round(v).toLocaleString('en-IN');
      },
    });
    prev.current = value;
    return () => controls.stop();
  }, [inView, value]);

  return <span ref={ref}>0</span>;
}

export function EmptyState({ icon: Icon, title, hint }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show" className="glass px-6 py-12 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-10 w-10 text-zinc-400" />}
      <p className="font-display text-lg font-semibold text-zinc-200">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-400">{hint}</p>}
    </motion.div>
  );
}
