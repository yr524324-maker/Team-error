import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Crown, Filter, Inbox, Send, ThumbsUp } from 'lucide-react';
import {
  PROBLEM_CATEGORIES,
  STATUSES,
  URGENCIES,
  WISHLIST_CATEGORIES,
} from '../data/mockData.js';
import TicketCard from './TicketCard.jsx';
import { EmptyState, fadeUp } from './ui.jsx';

const ALL_CATEGORIES = [...new Set([...PROBLEM_CATEGORIES, ...WISHLIST_CATEGORIES])];

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input !py-2" aria-label={label}>
        {options.map((o) => (
          <option key={o} value={o} className="bg-zinc-900">{o}</option>
        ))}
      </select>
    </label>
  );
}

export default function AdminInbox({ tickets, members, membersById, currentMemberId, search, onUpdateTicket, onEditTicket, onDeleteTicket }) {
  const [type, setType] = useState('All types');
  const [status, setStatus] = useState('All statuses');
  const [category, setCategory] = useState('All categories');
  const [urgency, setUrgency] = useState('All urgency');
  const [member, setMember] = useState('All members');
  const [drafts, setDrafts] = useState({});

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const urgencyRank = { High: 0, Medium: 1, Low: 2 };
    const statusRank = { Pending: 0, 'In Review': 1, Approved: 2, Resolved: 3 };
    return tickets
      .filter((t) => type === 'All types' || (type === 'Problems' ? t.type === 'problem' : t.type === 'wishlist'))
      .filter((t) => status === 'All statuses' || t.status === status)
      .filter((t) => category === 'All categories' || t.category === category)
      .filter((t) => urgency === 'All urgency' || t.urgency === urgency)
      .filter((t) => member === 'All members' || membersById[t.authorId]?.ign === member)
      .filter(
        (t) =>
          !q ||
          `${t.title} ${t.category} ${t.description} ${membersById[t.authorId]?.ign || ''}`
            .toLowerCase()
            .includes(q),
      )
      .sort(
        (a, b) =>
          statusRank[a.status] - statusRank[b.status] ||
          urgencyRank[a.urgency] - urgencyRank[b.urgency] ||
          new Date(b.createdAt) - new Date(a.createdAt),
      );
  }, [tickets, type, status, category, urgency, member, search, membersById]);

  const openCount = tickets.filter((t) => t.status === 'Pending' || t.status === 'In Review').length;

  const saveReply = (ticket) => {
    const text = (drafts[ticket.id] ?? ticket.leaderReply ?? '').trim();
    if (!text) return;
    onUpdateTicket(ticket.id, {
      leaderReply: text,
      status: ticket.status === 'Pending' ? 'In Review' : ticket.status,
    });
  };

  return (
    <div className="space-y-4">
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
          <Inbox className="h-6 w-6 text-amber-300" /> Central Inbox
          <span className="chip border-amber-300/40 bg-amber-400/10 text-amber-300">{openCount} open</span>
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Every problem and wishlist request from every member. Anonymous senders are visible to you, the Leader, only.
        </p>
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeUp} custom={1} initial="hidden" animate="show" className="glass p-4">
        <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
          <Filter className="h-3.5 w-3.5" /> Filter inbox
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <FilterSelect label="Type" value={type} onChange={setType} options={['All types', 'Problems', 'Wishlist']} />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={['All statuses', ...STATUSES]} />
          <FilterSelect label="Category" value={category} onChange={setCategory} options={['All categories', ...ALL_CATEGORIES]} />
          <FilterSelect label="Urgency" value={urgency} onChange={setUrgency} options={['All urgency', ...URGENCIES]} />
          <FilterSelect
            label="Member"
            value={member}
            onChange={setMember}
            options={['All members', ...members.map((m) => m.ign).sort()]}
          />
        </div>
      </motion.div>

      <p className="text-sm text-zinc-400">
        Showing <strong className="text-zinc-200">{visible.length}</strong> of {tickets.length} submissions
        {' '}· sorted by status, then urgency
      </p>

      <div className="space-y-3">
        <AnimatePresence>
          {visible.map((t, i) => (
            <TicketCard
              key={t.id}
              ticket={t}
              author={membersById[t.authorId]}
              role="Leader"
              onEdit={onEditTicket}
              onDelete={onDeleteTicket}
              currentMemberId={currentMemberId}
              index={Math.min(i, 8)}
            >
              {/* Leader action controls */}
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/30 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Status</span>
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => onUpdateTicket(t.id, { status: s })}
                      aria-pressed={t.status === s}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                        t.status === s
                          ? 'border-amber-300/60 bg-amber-400/15 text-amber-100 shadow-glowAmber'
                          : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  {t.type === 'wishlist' && t.status !== 'Approved' && (
                    <button
                      onClick={() => onUpdateTicket(t.id, { status: 'Approved' })}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-glowPurple transition hover:brightness-110"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" /> Approve request
                    </button>
                  )}
                  {t.type === 'problem' && t.status !== 'Resolved' && (
                    <button
                      onClick={() => onUpdateTicket(t.id, { status: 'Resolved' })}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark resolved
                    </button>
                  )}
                </div>

                <label className="label mt-4 flex items-center gap-1.5" htmlFor={`reply-${t.id}`}>
                  <Crown className="h-3.5 w-3.5 text-amber-300" /> Official Leader response
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    id={`reply-${t.id}`}
                    className="input min-h-11 flex-1 resize-y"
                    placeholder="Reply to this member… (they see it in My Submissions)"
                    value={drafts[t.id] ?? t.leaderReply ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [t.id]: e.target.value }))}
                    maxLength={800}
                  />
                  <button onClick={() => saveReply(t)} className="btn-primary shrink-0 self-end !py-2.5">
                    <Send className="h-4 w-4" /> Save reply
                  </button>
                </div>
              </div>
            </TicketCard>
          ))}
        </AnimatePresence>
        {visible.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="Inbox zero for these filters"
            hint="No submissions match. Clear a filter or the search to see everything again."
          />
        )}
      </div>
    </div>
  );
}
