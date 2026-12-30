import { useState } from 'react';
import { isMine } from '../services/counts.js';
import { motion } from 'framer-motion';
import { Check, ChevronUp, Crown, EyeOff, Gift, LifeBuoy, Pencil, Trash2, X } from 'lucide-react';
import { Avatar, StatusBadge, UrgencyBadge, fadeUp, timeAgo } from './ui.jsx';

export default function TicketCard({ ticket, author, role, currentMemberId, identity, onUpvote, onEdit, onDelete, index = 0, children }) {
  const isAuthor = identity ? isMine(ticket, identity) : ticket.authorId === currentMemberId;
  const hideAuthor = ticket.anonymous && role !== 'Leader' && !isAuthor;
  const displayName = hideAuthor ? 'Anonymous member' : author?.ign || 'Unknown';
  const voted = ticket.votedBy?.includes(currentMemberId);
  const TypeIcon = ticket.type === 'problem' ? LifeBuoy : Gift;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: ticket.title, description: ticket.description, leaderReply: ticket.leaderReply || '' });
  const canEdit = role === 'Leader' && onEdit;
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      initial="hidden"
      animate="show"
      layout
      className={`glass glass-hover p-4 sm:p-5 ${
        ticket.type === 'problem' ? 'hover:!border-rose-300/40' : 'hover:!border-violet-300/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar name={hideAuthor ? 'Anonymous' : displayName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`chip ${
                ticket.type === 'problem'
                  ? 'border-rose-300/40 bg-rose-400/10 text-rose-300'
                  : 'border-violet-300/40 bg-violet-400/10 text-violet-300'
              }`}
            >
              <TypeIcon className="h-3 w-3" />
              {ticket.type === 'problem' ? 'Problem' : 'Wishlist'}
            </span>
            <span className="chip border-white/15 bg-white/[0.04] text-zinc-300">{ticket.category}</span>
            <UrgencyBadge urgency={ticket.urgency} />
            <StatusBadge status={ticket.status} />
          </div>

          {editing ? (
            <div className="mt-2.5 space-y-2">
              <input className="input" value={draft.title} maxLength={110} aria-label="Edit title"
                onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <textarea className="input min-h-20 resize-y" value={draft.description} maxLength={1000} aria-label="Edit description"
                onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              {ticket.leaderReply && (
                <textarea className="input min-h-16 resize-y" value={draft.leaderReply} maxLength={1000} aria-label="Edit leader reply"
                  onChange={(e) => setDraft({ ...draft, leaderReply: e.target.value })} />
              )}
              <div className="flex gap-2">
                <button type="button" className="btn-primary !px-3 !py-1.5 text-xs"
                  onClick={() => { if (draft.title.trim().length >= 4) { onEdit(ticket.id, { title: draft.title.trim(), description: draft.description.trim(), leaderReply: draft.leaderReply.trim() }); setEditing(false); } }}>
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
                <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEditing(false)}>
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <h3 className="mt-2.5 flex items-start gap-2 font-display text-base font-bold leading-snug sm:text-lg">
                <span className="flex-1">{ticket.title}</span>
                {canEdit && (
                  <button type="button" aria-label="Edit post" title="Edit post"
                    className="btn-ghost shrink-0 !px-2 !py-1 text-xs"
                    onClick={() => { setDraft({ title: ticket.title, description: ticket.description, leaderReply: ticket.leaderReply || '' }); setEditing(true); }}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
                {role === 'Leader' && onDelete && (confirmDelete ? (
                  <button type="button" className="shrink-0 rounded-xl border border-rose-300/50 bg-rose-500/20 px-2 py-1 text-xs font-bold text-rose-200"
                    onClick={() => onDelete(ticket.id)}>
                    Confirm delete
                  </button>
                ) : (
                  <button type="button" aria-label="Delete post" title="Delete post"
                    className="btn-ghost shrink-0 !px-2 !py-1 text-xs hover:!border-rose-300/50 hover:!text-rose-200"
                    onClick={() => setConfirmDelete(true)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ))}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">{ticket.description}</p>
            </>
          )}

          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-300">{displayName}</span>
            {ticket.anonymous && (
              <span className="inline-flex items-center gap-1 text-zinc-400">
                <EyeOff className="h-3 w-3" />
                {role === 'Leader' ? 'anonymous to members' : 'submitted anonymously'}
              </span>
            )}
            <span>· {timeAgo(ticket.createdAt)}</span>
          </p>

          {ticket.leaderReply && (
            <div className="mt-3 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Crown className="h-3.5 w-3.5" /> Leader response
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">{ticket.leaderReply}</p>
            </div>
          )}

          {children}
        </div>

        {onUpvote && role === 'Leader' && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => onUpvote(ticket.id)}
            aria-pressed={voted}
            aria-label={`Upvote: ${ticket.title}`}
            className={`flex shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 transition ${
              voted
                ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-200 shadow-glowCyan'
                : 'border-white/10 bg-black/30 text-zinc-400 hover:border-cyan-300/40 hover:text-cyan-200'
            }`}
          >
            <ChevronUp className="h-5 w-5" />
            <span className="text-sm font-bold">{ticket.upvotes}</span>
          </motion.button>
        )}
      </div>
    </motion.article>
  );
}
