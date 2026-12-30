// Personal themes (21st.dev-inspired: aurora, glass, neon gradients).
// A theme changes the design ONLY for the person who picked it, on their
// own device/account. It is stored in localStorage, never in the guild
// database, so nobody else's app changes.
export const PERSONAL_THEMES = [
  { id: 'aurora', name: 'Aurora', a: '#22d3ee', b: '#8b5cf6', bg: '#0a0a0f', glow: 'rgba(34,211,238,0.16)' },
  { id: 'gold', name: 'Royal Gold', a: '#f59e0b', b: '#ef4444', bg: '#100b06', glow: 'rgba(245,158,11,0.16)' },
  { id: 'emerald', name: 'Emerald Glass', a: '#10b981', b: '#06b6d4', bg: '#06110d', glow: 'rgba(16,185,129,0.16)' },
  { id: 'rose', name: 'Rose Neon', a: '#f43f5e', b: '#a855f7', bg: '#120710', glow: 'rgba(244,63,94,0.16)' },
  { id: 'ocean', name: 'Ocean Blue', a: '#3b82f6', b: '#22d3ee', bg: '#060b16', glow: 'rgba(59,130,246,0.18)' },
  { id: 'lime', name: 'Toxic Lime', a: '#84cc16', b: '#10b981', bg: '#0a1206', glow: 'rgba(132,204,22,0.15)' },
  { id: 'sunset', name: 'Sunset', a: '#fb923c', b: '#ec4899', bg: '#140a10', glow: 'rgba(251,146,60,0.16)' },
  { id: 'violet', name: 'Violet Storm', a: '#8b5cf6', b: '#6366f1', bg: '#0c0818', glow: 'rgba(139,92,246,0.2)' },
  { id: 'ice', name: 'Ice White', a: '#e2e8f0', b: '#38bdf8', bg: '#0b1018', glow: 'rgba(226,232,240,0.14)' },
  { id: 'crimson', name: 'Crimson', a: '#ef4444', b: '#991b1b', bg: '#140606', glow: 'rgba(239,68,68,0.16)' },
];

export function themeStorageKey(email) {
  return `errorhere-theme-${email || 'demo'}`;
}

export function applyPersonalTheme(themeId) {
  const t = PERSONAL_THEMES.find((x) => x.id === themeId) || PERSONAL_THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--accent-a', t.a);
  root.style.setProperty('--accent-b', t.b);
  root.style.setProperty('--theme-bg', t.bg);
  root.style.setProperty('--theme-glow', t.glow);
  root.dataset.personalTheme = t.id;
  return t;
}

export function loadPersonalTheme(email) {
  const saved = localStorage.getItem(themeStorageKey(email)) || 'aurora';
  // Older officer theme ids
  const mapped = { cyan: 'aurora', blue: 'ocean' }[saved] || saved;
  applyPersonalTheme(mapped);
  return mapped;
}

// Officer+ premium animations (React Bits-inspired). Like themes, an
// animation is personal: stored per account/device, colours come from the
// chosen theme, so Theme + Animation work together.
export const PERSONAL_ANIMATIONS = [
  { id: 'off', name: 'Off', desc: 'No extra animation' },
  { id: 'aurora-waves', name: 'Aurora Waves', desc: 'Flowing light waves' },
  { id: 'starfall', name: 'Starfall', desc: 'Falling stars' },
  { id: 'neon-pulse', name: 'Neon Pulse', desc: 'Glowing pulse rings' },
  { id: 'grid-rush', name: 'Grid Rush', desc: 'Moving neon grid' },
  { id: 'ember-rise', name: 'Ember Rise', desc: 'Rising embers' },
  { id: 'beam-sweep', name: 'Beam Sweep', desc: 'Light beams crossing' },
];

export function animationStorageKey(email) {
  return `errorhere-animation-${email || 'demo'}`;
}

export function applyPersonalAnimation(animId) {
  const a = PERSONAL_ANIMATIONS.find((x) => x.id === animId) || PERSONAL_ANIMATIONS[0];
  document.documentElement.dataset.personalAnim = a.id;
  return a.id;
}

export function loadPersonalAnimation(email, allowed) {
  const saved = allowed ? localStorage.getItem(animationStorageKey(email)) || 'aurora-waves' : 'off';
  return applyPersonalAnimation(saved);
}
