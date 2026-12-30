import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Gift, Inbox, LifeBuoy, SearchCheck } from 'lucide-react';
import TicketCard from './TicketCard.jsx';
import { isMine } from '../services/counts.js';
import { EmptyState, fadeUp } from './ui.jsx';

const FILTERS = ['All', 'Problems', 'Wishlist', 'Pending', 'In Review', 'Resolved'];

function Timeline({ status }) {
  const steps = [
    { label: 'Submitted', icon: Clock, done: true },
    { label: 'In Review', icon: SearchCheck, done: status !== 'Pending' },
    {
      label: status === 'Approved' ? 'Approved' : 'Resolved',
      icon: CheckCircle2,
      done: status === 'Resolved' || status === 'Approved',
    },
  ];
  return (
    <div className="mt-4 flex items-center" aria-label={`Status timeline: ${status}`}>
      {steps.map((step, i) => {
        const Icon = step.icon;
        return (
          <div key={step.label} className={`flex items-center ${i < steps.length - 1 ? 'flex-1' : ''}`}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                  step.done
                    ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-200 shadow-glowCyan'
                    : 'border-white/10 bg-black/30 text-zinc-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className={`whitespace-nowrap text-[10px] font-bold uppercase tracking-wide ${step.done ? 'text-cyan-200' : 'text-zinc-400'}`}>
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="mx-2 mb-5 h-0.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: steps[i + 1].done ? '100%' : '0%' }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  className="h-full bg-gradient-to-r from-cyan-400 to-violet-500"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function MySubmissions({ tickets, membersById, role, currentMemberId, identity, search, onNavigate }) {
  const [filter, setFilter] = useState('All');

  const mine = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((t) => isMine(t, identity || { id: currentMemberId }))
      .filter((t) => {
        if (filter === 'Problems') return t.type === 'problem';
        if (filter === 'Wishlist') return t.type === 'wishlist';
        if (filter === 'Resolved') return t.status === 'Resolved' || t.status === 'Approved';
        if (filter !== 'All') return t.status === filter;
        return true;
      })
      .filter((t) => !q || `${t.title} ${t.category} ${t.description}`.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [tickets, currentMemberId, identity, filter, search]);

  return (
    <div className="space-y-4">
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
          <Inbox className="h-6 w-6 text-cyan-300" /> My Submissions
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Live status of everything you sent the Leader — Pending → In Review → Resolved, with their reply.
        </p>
      </motion.div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter submissions">
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
              filter === f
                ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100 shadow-glowCyan'
                : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {mine.map((t, i) => (
          <TicketCard
            key={t.id}
            ticket={t}
            author={membersById[t.authorId]}
            role={role}
            currentMemberId={currentMemberId}
            index={i}
          >
            <Timeline status={t.status} />
          </TicketCard>
        ))}
        {mine.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="Nothing here yet"
            hint="Submit a problem or a wishlist request and it will show up here with live status tracking."
          />
        )}
      </div>

      <motion.div variants={fadeUp} custom={2} initial="hidden" animate="show" className="flex flex-wrap gap-3">
        <button onClick={() => onNavigate('problem')} className="btn-ghost">
          <LifeBuoy className="h-4 w-4 text-rose-300" /> New problem
        </button>
        <button onClick={() => onNavigate('wishlist')} className="btn-ghost">
          <Gift className="h-4 w-4 text-violet-300" /> New wishlist request
        </button>
      </motion.div>
    </div>
  );
}
