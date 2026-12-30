import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Gift, Send } from 'lucide-react';
import { URGENCIES, WISHLIST_CATEGORIES } from '../data/mockData.js';
import TicketCard from './TicketCard.jsx';
import { EmptyState, fadeUp } from './ui.jsx';

export default function WishlistBoard({ tickets, membersById, role, currentMemberId, onSubmit, onUpvote, onEditTicket, onDeleteTicket, search }) {
  const [form, setForm] = useState({
    title: '',
    category: WISHLIST_CATEGORIES[0],
    urgency: 'Medium',
    description: '',
  });
  const [error, setError] = useState('');
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const wishlist = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((t) => t.type === 'wishlist')
      .filter((t) => !q || `${t.title} ${t.category} ${t.description}`.toLowerCase().includes(q))
      .sort((a, b) => b.upvotes - a.upvotes);
  }, [tickets, search]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.description.trim().length < 1) return setError('Description likho — kitna bhi chhota chalega.');
    setError('');
    onSubmit({
      type: 'wishlist',
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      anonymous: false,
    });
    setForm({ title: '', category: WISHLIST_CATEGORIES[0], urgency: 'Medium', description: '' });
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-5">
      {/* Request form: Leader/Officer only, members are view-only */}
      {role !== 'Leader' ? (
        <div className="glass border-violet-300/20 p-5 text-sm leading-relaxed text-zinc-400 sm:p-6 lg:col-span-2">
          <h2 className="font-display text-xl font-bold text-white">Wishlist / Requests</h2>
          <p className="mt-2">
            You can see everything here, but submitting and upvoting needs Leader / Acting Guild
            Leader access from the Guild Leader.
          </p>
        </div>
      ) : (
      <motion.form
        variants={fadeUp}
        initial="hidden"
        animate="show"
        onSubmit={handleSubmit}
        className="glass border-violet-300/20 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-2"
      >
        <h2 className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-fuchsia-600 shadow-glowPurple">
            <Gift className="h-5 w-5 text-white" />
          </span>
          Wishlist / Requests
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Custom rooms, new rules, practice timings, Discord roles, coaching — ask for what you want. Members upvote, Leader approves.
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <label className="label" htmlFor="wish-title">What do you want?</label>
            <input
              id="wish-title"
              className="input"
              placeholder="e.g. Weekly custom room tournament"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              maxLength={110}
            />
          </div>

          <div>
            <label className="label" htmlFor="wish-category">Category</label>
            <select
              id="wish-category"
              className="input"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            >
              {WISHLIST_CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-zinc-900">{c}</option>
              ))}
            </select>
          </div>

          <div>
            <span className="label">Priority</span>
            <div className="grid grid-cols-3 gap-2">
              {URGENCIES.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => set('urgency', u)}
                  aria-pressed={form.urgency === u}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold transition ${
                    form.urgency === u
                      ? 'border-violet-300/60 bg-violet-400/15 text-violet-100 shadow-glowPurple'
                      : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="wish-desc">Why does the guild need it?</label>
            <textarea
              id="wish-desc"
              className="input min-h-28 resize-y"
              placeholder="How will this help the guild or its members?"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              maxLength={1200}
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm font-medium text-rose-200" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full">
            <Send className="h-4 w-4" /> Add to Wishlist
          </button>
        </div>
      </motion.form>
      )}

      {/* Trending wishlist */}
      <section className="space-y-3 lg:col-span-3" aria-label="Trending wishlist">
        <motion.h3 variants={fadeUp} initial="hidden" animate="show" className="flex items-center gap-2 font-display text-lg font-bold">
          <Flame className="h-5 w-5 text-amber-300" /> Trending requests
          <span className="text-sm font-medium text-zinc-400">sorted by upvotes</span>
        </motion.h3>
        <AnimatePresence>
          {wishlist.map((t, i) => (
            <TicketCard
              key={t.id}
              ticket={t}
              author={membersById[t.authorId]}
              role={role}
              currentMemberId={currentMemberId}
              onUpvote={onUpvote}
              onEdit={onEditTicket}
              onDelete={onDeleteTicket}
              index={i}
            />
          ))}
        </AnimatePresence>
        {wishlist.length === 0 && (
          <EmptyState icon={Gift} title="No requests found" hint="Try a different search, or be the first to wishlist something." />
        )}
      </section>
    </div>
  );
}
