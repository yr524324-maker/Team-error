import { useState } from 'react';
import { motion } from 'framer-motion';
import { EyeOff, LifeBuoy, Send, ShieldCheck } from 'lucide-react';
import { PROBLEM_CATEGORIES, URGENCIES } from '../data/mockData.js';
import { fadeUp } from './ui.jsx';

const URGENCY_HINT = {
  Low: 'Can wait a few days',
  Medium: 'Affecting my gameplay',
  High: 'Urgent — needs Leader now',
};

export default function ProblemForm({ onSubmit }) {
  const [form, setForm] = useState({
    title: '',
    category: PROBLEM_CATEGORIES[0],
    urgency: 'Medium',
    description: '',
    anonymous: false,
  });
  const [error, setError] = useState('');

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.description.trim().length < 1) return setError('Description likho — kitna bhi chhota chalega.');
    setError('');
    onSubmit({ type: 'problem', ...form, title: form.title.trim() || form.description.trim().slice(0, 60), description: form.description.trim() });
    setForm({ title: '', category: PROBLEM_CATEGORIES[0], urgency: 'Medium', description: '', anonymous: false });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <motion.form
        variants={fadeUp}
        initial="hidden"
        animate="show"
        onSubmit={handleSubmit}
        className="glass border-rose-300/20 p-5 sm:p-6 lg:col-span-2"
      >
        <h2 className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-red-600">
            <LifeBuoy className="h-5 w-5 text-white" />
          </span>
          Submit a Problem
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Toxic teammate, lag, schedule clash — tell the Leader. You can track the reply in My Submissions.
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <label className="label" htmlFor="problem-title">Title</label>
            <input
              id="problem-title"
              className="input"
              placeholder="e.g. Teammate abusing on voice chat in ranked"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              maxLength={110}
            />
          </div>

          <div>
            <span className="label">Category</span>
            <div className="flex flex-wrap gap-2">
              {PROBLEM_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => set('category', cat)}
                  aria-pressed={form.category === cat}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                    form.category === cat
                      ? 'border-rose-300/60 bg-rose-400/15 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.25)]'
                      : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">Urgency level</span>
            <div className="grid grid-cols-3 gap-2">
              {URGENCIES.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => set('urgency', u)}
                  aria-pressed={form.urgency === u}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    form.urgency === u
                      ? u === 'High'
                        ? 'border-rose-300/60 bg-rose-400/15 text-rose-100'
                        : u === 'Medium'
                          ? 'border-amber-300/60 bg-amber-400/15 text-amber-100 shadow-glowAmber'
                          : 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100 shadow-glowCyan'
                      : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span className="block text-sm font-bold">{u}</span>
                  <span className="mt-0.5 hidden text-[11px] leading-tight opacity-75 sm:block">{URGENCY_HINT[u]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="problem-desc">What happened?</label>
            <textarea
              id="problem-desc"
              className="input min-h-32 resize-y"
              placeholder="When did it happen, who was involved, and what do you want the Leader to do?"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              maxLength={1200}
            />
            <p className="mt-1 text-right text-[11px] text-zinc-400">{form.description.length}/1200</p>
          </div>

          {/* Anonymous toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={form.anonymous}
            onClick={() => set('anonymous', !form.anonymous)}
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3.5 text-left transition hover:border-cyan-300/40"
          >
            <EyeOff className={`h-5 w-5 shrink-0 ${form.anonymous ? 'text-cyan-300' : 'text-zinc-400'}`} />
            <span className="flex-1">
              <span className="block text-sm font-bold">Submit anonymously</span>
              <span className="block text-xs text-zinc-400">
                Other members won’t see your name. The Guild Leader still can, so they can follow up.
              </span>
            </span>
            <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${form.anonymous ? 'bg-cyan-400 shadow-glowCyan' : 'bg-zinc-700'}`}>
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white ${form.anonymous ? 'right-0.5' : 'left-0.5'}`}
              />
            </span>
          </button>

          {error && (
            <p className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm font-medium text-rose-200" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full sm:w-auto">
            <Send className="h-4 w-4" /> Send to Guild Leader
          </button>
        </div>
      </motion.form>

      <motion.aside variants={fadeUp} custom={1} initial="hidden" animate="show" className="glass h-fit p-5">
        <h3 className="flex items-center gap-2 font-display text-base font-bold">
          <ShieldCheck className="h-5 w-5 text-emerald-300" /> How it works
        </h3>
        <ol className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-400">
          <li><strong className="text-zinc-200">1. Pending</strong> — your report goes to the Leader’s inbox.</li>
          <li><strong className="text-zinc-200">2. In Review</strong> — the Leader is looking into it.</li>
          <li><strong className="text-zinc-200">3. Resolved</strong> — you get an official Leader response in My Submissions.</li>
        </ol>
        <p className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] p-3 text-xs leading-relaxed text-cyan-100/80">
          Anonymous reports hide your name from other members only. The Leader can still see who sent it.
        </p>
      </motion.aside>
    </div>
  );
}
