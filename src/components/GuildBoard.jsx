import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Check, Gift, Megaphone, Pencil, Pin, PinOff, Plus, Send, Trash2, X } from 'lucide-react';
import TicketCard from './TicketCard.jsx';
import { EmptyState, fadeUp, timeAgo } from './ui.jsx';

export default function GuildBoard({
  role,
  announcements,
  polls,
  tickets,
  membersById,
  currentMemberId,
  onUpvote,
  onVotePoll,
  onPostAnnouncement,
  onEditAnnouncement,
  onEditPoll,
  onEditTicket,
  onDeleteTicket,
  onDeleteAnnouncement,
  onTogglePinAnnouncement,
  onDeletePoll,
  search,
}) {
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [editAnn, setEditAnn] = useState(null);
  const [editPoll, setEditPoll] = useState(null);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((t) => t.type === 'wishlist')
      .filter((t) => !q || `${t.title} ${t.category} ${t.description}`.toLowerCase().includes(q))
      .sort((a, b) => b.upvotes - a.upvotes);
  }, [tickets, search]);

  const sortedAnnouncements = [...announcements].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.createdAt) - new Date(a.createdAt),
  );

  const submitAnnouncement = (e) => {
    e.preventDefault();
    if (annTitle.trim().length < 4 || annBody.trim().length < 10) return;
    onPostAnnouncement({ title: annTitle.trim(), body: annBody.trim() });
    setAnnTitle('');
    setAnnBody('');
    setShowAnnForm(false);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-2">
        {/* Announcements */}
        <motion.section variants={fadeUp} initial="hidden" animate="show" className="glass border-amber-300/20 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Megaphone className="h-5 w-5 text-amber-300" /> Announcements
            </h2>
            {role === 'Leader' && (
              <button onClick={() => setShowAnnForm((v) => !v)} className="btn-ghost !px-2.5 !py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Post
              </button>
            )}
          </div>

          <AnimatePresence>
            {showAnnForm && role === 'Leader' && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={submitAnnouncement}
                className="overflow-hidden"
              >
                <div className="space-y-2.5 pt-4">
                  <input
                    className="input"
                    placeholder="Announcement title"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    maxLength={110}
                    aria-label="Announcement title"
                  />
                  <textarea
                    className="input min-h-20 resize-y"
                    placeholder="What should every member know?"
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    maxLength={800}
                    aria-label="Announcement body"
                  />
                  <button type="submit" className="btn-primary w-full !py-2 text-sm">
                    <Send className="h-4 w-4" /> Publish announcement
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <ul className="mt-4 space-y-3">
            {sortedAnnouncements.map((a, i) => (
              <motion.li
                key={a.id}
                variants={fadeUp}
                custom={i}
                initial="hidden"
                animate="show"
                className="rounded-xl border border-white/[0.07] bg-black/25 p-3.5 transition hover:border-amber-300/40 hover:shadow-glowAmber"
              >
                {editAnn?.id === a.id ? (
                  <div className="space-y-2">
                    <input className="input" value={editAnn.title} maxLength={110} aria-label="Edit announcement title"
                      onChange={(e) => setEditAnn({ ...editAnn, title: e.target.value })} />
                    <textarea className="input min-h-20 resize-y" value={editAnn.body} maxLength={800} aria-label="Edit announcement"
                      onChange={(e) => setEditAnn({ ...editAnn, body: e.target.value })} />
                    <div className="flex gap-2">
                      <button type="button" className="btn-primary !px-3 !py-1.5 text-xs"
                        onClick={() => { if (editAnn.title.trim().length >= 4 && editAnn.body.trim().length >= 10) { onEditAnnouncement(a.id, { title: editAnn.title.trim(), body: editAnn.body.trim() }); setEditAnn(null); } }}>
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEditAnn(null)}>
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="flex items-start gap-1.5 font-semibold leading-snug">
                      {a.pinned && <Pin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />}
                      <span className="flex-1">{a.title}</span>
                      {role === 'Leader' && onEditAnnouncement && (
                        <button type="button" className="btn-ghost shrink-0 !px-2 !py-1 text-xs" title="Edit announcement"
                          onClick={() => setEditAnn({ id: a.id, title: a.title, body: a.body })}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                      )}
                      {role === 'Leader' && onTogglePinAnnouncement && (
                        <button type="button" className="btn-ghost shrink-0 !px-2 !py-1 text-xs" title={a.pinned ? 'Unpin' : 'Pin'}
                          onClick={() => onTogglePinAnnouncement(a.id)}>
                          {a.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      {role === 'Leader' && onDeleteAnnouncement && (
                        <button type="button" className="btn-ghost shrink-0 !px-2 !py-1 text-xs hover:!border-rose-300/50 hover:!text-rose-200" title="Delete announcement"
                          onClick={() => onDeleteAnnouncement(a.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{a.body}</p>
                  </>
                )}
                <p className="mt-2 text-xs text-zinc-400">
                  {a.author} · {timeAgo(a.createdAt)}
                </p>
              </motion.li>
            ))}
            {sortedAnnouncements.length === 0 && <li className="text-sm text-zinc-400">No announcements yet.</li>}
          </ul>
        </motion.section>

        {/* Community polls */}
        <motion.section variants={fadeUp} custom={1} initial="hidden" animate="show" className="glass p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <BarChart3 className="h-5 w-5 text-cyan-300" /> Community Polls
          </h2>
          <div className="mt-4 space-y-5">
            {polls.map((poll) => {
              const total = poll.options.reduce((a, o) => a + o.votes, 0);
              const myVote = poll.votedBy?.[currentMemberId];
              return (
                <div key={poll.id}>
                  {editPoll?.id === poll.id ? (
                    <div className="space-y-2">
                      <input className="input" value={editPoll.question} maxLength={160} aria-label="Edit poll question"
                        onChange={(e) => setEditPoll({ ...editPoll, question: e.target.value })} />
                      {editPoll.options.map((opt, oi) => (
                        <input key={opt.id} className="input" value={opt.label} maxLength={60} aria-label={`Edit option ${oi + 1}`}
                          onChange={(e) => setEditPoll({ ...editPoll, options: editPoll.options.map((o, i) => (i === oi ? { ...o, label: e.target.value } : o)) })} />
                      ))}
                      <div className="flex gap-2">
                        <button type="button" className="btn-primary !px-3 !py-1.5 text-xs"
                          onClick={() => { if (editPoll.question.trim().length >= 6 && editPoll.options.every((o) => o.label.trim())) { onEditPoll(poll.id, { question: editPoll.question.trim(), options: editPoll.options.map((o) => ({ ...o, label: o.label.trim() })) }); setEditPoll(null); } }}>
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEditPoll(null)}>
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="flex items-start gap-2 font-semibold leading-snug">
                      <span className="flex-1">{poll.question}</span>
                      {role === 'Leader' && onEditPoll && (
                        <button type="button" className="btn-ghost shrink-0 !px-2 !py-1 text-xs" title="Edit poll"
                          onClick={() => setEditPoll({ id: poll.id, question: poll.question, options: poll.options })}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                      )}
                      {role === 'Leader' && onDeletePoll && (
                        <button type="button" className="btn-ghost shrink-0 !px-2 !py-1 text-xs hover:!border-rose-300/50 hover:!text-rose-200" title="Delete poll"
                          onClick={() => onDeletePoll(poll.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-zinc-400">{total} votes{role !== 'Leader' ? ' · view-only for your role' : ' · tap to vote, tap again to change'}</p>
                  <div className="mt-2.5 space-y-2">
                    {poll.options.map((opt) => {
                      const pct = total ? Math.round((opt.votes / total) * 100) : 0;
                      const mine = myVote === opt.id;
                      return (
                        <button
                          key={opt.id}
                          disabled={role !== 'Leader'}
                          onClick={() => onVotePoll(poll.id, opt.id)}
                          aria-pressed={mine}
                          className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                            mine
                              ? 'border-cyan-300/60 text-cyan-100 shadow-glowCyan'
                              : 'border-white/10 text-zinc-300 hover:border-cyan-300/40'
                          }`}
                        >
                          <motion.span
                            aria-hidden="true"
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                            className={`absolute inset-y-0 left-0 ${mine ? 'bg-cyan-400/25' : 'bg-white/[0.06]'}`}
                          />
                          <span className="relative flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              {mine && <Check className="h-4 w-4 text-cyan-300" />}
                              {opt.label}
                            </span>
                            <span className="text-xs text-zinc-400">
                              {opt.votes} · {pct}%
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {polls.length === 0 && <p className="text-sm text-zinc-400">No polls running right now.</p>}
          </div>
        </motion.section>
      </div>

      {/* Member suggestions */}
      <section className="space-y-3 lg:col-span-3" aria-label="Member suggestions">
        <motion.h2 variants={fadeUp} initial="hidden" animate="show" className="flex items-center gap-2 font-display text-lg font-bold">
          <Gift className="h-5 w-5 text-violet-300" /> Member Suggestions
          <span className="text-sm font-medium text-zinc-400">upvote what you want next</span>
        </motion.h2>
        <AnimatePresence>
          {suggestions.map((t, i) => (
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
        {suggestions.length === 0 && (
          <EmptyState icon={Gift} title="No suggestions found" hint="Try a different search, or add the first wishlist request." />
        )}
      </section>
    </div>
  );
}
