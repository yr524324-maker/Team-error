import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, MessageSquare, Pencil, Plus, Send, Shield, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Avatar, EmptyState, StatusBadge, fadeUp, formatDate } from './ui.jsx';

const ROLE_STYLES = {
  Leader: 'border-amber-300/40 bg-amber-400/10 text-amber-300',
  'Acting Guild Leader': 'border-orange-300/40 bg-orange-400/10 text-orange-300',
  Officer: 'border-violet-300/40 bg-violet-400/10 text-violet-300',
  Member: 'border-cyan-300/40 bg-cyan-400/10 text-cyan-300',
};

export default function MemberRoster({ members, search, onAdd, onUpdate, onRemove, onMessage }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ign: '', uid: '', role: 'Member', rank: 'Diamond I' });
  const [error, setError] = useState('');
  const [messageTo, setMessageTo] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(null);

  const [edit, setEdit] = useState(null);

  const saveName = (e) => {
    e.preventDefault();
    const ign = edit.name.trim();
    const taken = members.some((m) => m.id !== edit.id && m.ign.toLowerCase() === ign.toLowerCase());
    if (ign.length < 3 || taken) return setEdit({ ...edit, error: taken ? 'That name is taken.' : 'Use 3 or more characters.' });
    const patch = { ign };
    if (/^\d{5,15}$/.test((edit.uid || '').trim())) patch.uid = edit.uid.trim();
    if (edit.rank) patch.rank = edit.rank;
    onUpdate(edit.id, patch);
    setEdit(null);
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const order = { Leader: 0, 'Acting Guild Leader': 1, Officer: 2, Member: 3 };
    return members
      .filter((m) => !q || `${m.ign} ${m.uid} ${m.role} ${m.rank}`.toLowerCase().includes(q))
      .sort((a, b) => order[a.role] - order[b.role] || a.ign.localeCompare(b.ign));
  }, [members, search]);

  const submitAdd = (e) => {
    e.preventDefault();
    if (form.ign.trim().length < 3) return setError('Enter the member’s in-game name (3+ characters).');
    if (!/^\d{6,}$/.test(form.uid.trim())) return setError('UID should be numbers only (6+ digits).');
    if (members.some((m) => m.uid === form.uid.trim())) return setError('A member with this UID is already in the roster.');
    setError('');
    onAdd({ ign: form.ign.trim(), uid: form.uid.trim(), role: form.role, rank: form.rank });
    setForm({ ign: '', uid: '', role: 'Member', rank: 'Diamond I' });
    setShowAdd(false);
  };

  const submitMessage = (e) => {
    e.preventDefault();
    if (!messageTo || messageText.trim().length < 2) return;
    onMessage(messageTo, messageText.trim());
    setMessageTo(null);
    setMessageText('');
  };

  return (
    <div className="space-y-4">
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Users className="h-6 w-6 text-cyan-300" /> Member Roster
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {members.length} members · {members.filter((m) => m.status === 'Active').length} active ·{' '}
            {members.filter((m) => m.role === 'Officer').length} officers
          </p>
        </div>
        <motion.p key={members.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="ml-auto text-right" aria-live="polite">
          <span className="text-gradient block font-display text-5xl font-bold">{members.length}</span>
          <span className="text-sm text-zinc-300">total members</span>
        </motion.p>
        <button onClick={() => setShowAdd((v) => !v)} className="btn-primary">
          <UserPlus className="h-4 w-4" /> Add Member
        </button>
      </motion.div>

      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={submitAdd}
            className="glass border-cyan-300/25 p-5"
          >
            <h3 className="flex items-center gap-2 font-display font-bold">
              <Plus className="h-4 w-4 text-cyan-300" /> Add a guild member
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="label" htmlFor="new-ign">In-Game Name (IGN)</label>
                <input id="new-ign" className="input" placeholder="e.g. HeadshotHero" value={form.ign}
                  onChange={(e) => setForm({ ...form, ign: e.target.value })} maxLength={24} />
              </div>
              <div>
                <label className="label" htmlFor="new-uid">UID</label>
                <input id="new-uid" className="input" placeholder="5128847xxx" inputMode="numeric" value={form.uid}
                  onChange={(e) => setForm({ ...form, uid: e.target.value })} maxLength={14} />
              </div>
              <div>
                <label className="label" htmlFor="new-role">Role</label>
                <select id="new-role" className="input" value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {['Member', 'Officer', 'Acting Guild Leader', 'Leader'].map((r) => (
                    <option key={r} value={r} className="bg-zinc-900">{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="new-rank">Rank</label>
                <select id="new-rank" className="input" value={form.rank}
                  onChange={(e) => setForm({ ...form, rank: e.target.value })}>
                  {['Platinum I', 'Diamond I', 'Diamond II', 'Diamond III', 'Diamond IV', 'Heroic', 'Grandmaster'].map((r) => (
                    <option key={r} value={r} className="bg-zinc-900">{r}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button type="submit" className="btn-primary w-full">Add to guild</button>
              </div>
            </div>
            {error && (
              <p className="mt-3 rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm font-medium text-rose-200" role="alert">
                {error}
              </p>
            )}
          </motion.form>
        )}
      </AnimatePresence>

      {/* Mobile member cards */}
      <div className="space-y-3 md:hidden">
        {visible.map((m) => (
          <div key={m.id} className="glass p-4">
            <div className="flex items-center gap-3">
              <Avatar name={m.ign} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">
                  {m.ign}
                  {m.role === 'Leader' && <Crown className="mb-0.5 ml-1.5 inline h-4 w-4 text-amber-300" />}
                </p>
                <p className="text-xs text-zinc-500">UID {m.uid} · {m.rank} · {Number(m.kd || 0).toFixed(2)} K/D</p>
              </div>
              <StatusBadge status={m.status} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select value={m.role} onChange={(e) => onUpdate(m.id, { role: e.target.value })}
                aria-label={`Change role for ${m.ign}`}
                className={`chip cursor-pointer appearance-none pr-6 outline-none ${ROLE_STYLES[m.role] || ROLE_STYLES.Member}`}>
                {['Leader', 'Acting Guild Leader', 'Officer', 'Member'].map((r) => (
                  <option key={r} value={r} className="bg-zinc-900 text-white">{r}</option>
                ))}
              </select>
              <button onClick={() => onUpdate(m.id, { status: m.status === 'Active' ? 'Inactive' : 'Active' })}
                className="btn-ghost !px-3 !py-2 text-xs">
                {m.status === 'Active' ? 'Set inactive' : 'Set active'}
              </button>
              <button onClick={() => setMessageTo(m)} className="btn-ghost !px-3 !py-2 text-xs" aria-label={`Message ${m.ign}`}>
                <MessageSquare className="h-3.5 w-3.5" /> Message
              </button>
              {confirmRemove === m.id ? (
                <button onClick={() => { onRemove(m.id); setConfirmRemove(null); }}
                  className="rounded-xl border border-rose-300/50 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200">
                  Confirm remove
                </button>
              ) : (
                <button onClick={() => setConfirmRemove(m.id)}
                  className="btn-ghost !px-3 !py-2 text-xs hover:!border-rose-300/50 hover:!text-rose-200" aria-label={`Remove ${m.ign}`}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">Joined {formatDate(m.joinDate)}</p>
          </div>
        ))}
        {visible.length === 0 && (
          <EmptyState icon={Users} title="No members match your search" hint="Try a different IGN, UID or role." />
        )}
      </div>

      <motion.div variants={fadeUp} custom={1} initial="hidden" animate="show" className="glass hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-widest text-zinc-400">
                <th className="px-4 py-3 font-bold">Member</th>
                <th className="px-4 py-3 font-bold">UID</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Rank / K/D</th>
                <th className="px-4 py-3 font-bold">Join Date</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {visible.map((m, i) => (
                  <motion.tr
                    key={m.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.04 } }}
                    exit={{ opacity: 0, x: -24 }}
                    className="border-b border-white/[0.05] transition hover:bg-cyan-400/[0.04]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.ign} size="h-9 w-9 text-xs" />
                        {edit?.id === m.id ? (
                          <form onSubmit={saveName} className="flex flex-wrap items-center gap-1.5">
                            <input autoFocus className="input !w-40 !py-1.5" value={edit.name} maxLength={24}
                              aria-label={`New name for ${m.ign}`}
                              onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                              onKeyDown={(e) => e.key === 'Escape' && setEdit(null)} />
                            <input className="input !w-36 !py-1.5" value={edit.uid || ''} inputMode="numeric" maxLength={15}
                              aria-label={`UID for ${m.ign}`} placeholder="UID"
                              onChange={(e) => setEdit({ ...edit, uid: e.target.value.replace(/[^0-9]/g, '') })} />
                            <select className="input !w-36 !py-1.5" value={edit.rank || 'Heroic'} aria-label={`Rank for ${m.ign}`}
                              onChange={(e) => setEdit({ ...edit, rank: e.target.value })}>
                              {['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Heroic', 'Grandmaster'].map((r) => (
                                <option key={r} value={r} className="bg-zinc-900">{r}</option>
                              ))}
                            </select>
                            <button type="submit" className="btn-ghost !py-1.5">Save</button>
                            {edit.error && <span role="alert" className="w-full text-xs text-rose-200">{edit.error}</span>}
                          </form>
                        ) : (
                        <span className="font-bold">
                          {m.ign}
                          {m.role === 'Leader' && <Crown className="mb-0.5 ml-1.5 inline h-4 w-4 text-amber-300" />}
                          {m.role === 'Officer' && <Shield className="mb-0.5 ml-1.5 inline h-4 w-4 text-violet-300" />}
                          <button type="button" onClick={() => setEdit({ id: m.id, name: m.ign, uid: m.uid, rank: m.rank })}
                            aria-label={`Rename ${m.ign}`} className="ml-2 align-middle text-zinc-400 hover:text-white">
                            <Pencil className="h-4 w-4" />
                          </button>
                        </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-400">{m.uid}</td>
                    <td className="px-4 py-3">
                      <select
                        value={m.role}
                        onChange={(e) => onUpdate(m.id, { role: e.target.value })}
                        aria-label={`Change role for ${m.ign}`}
                        className={`chip cursor-pointer appearance-none pr-6 outline-none ${ROLE_STYLES[m.role]}`}
                      >
                        {['Leader', 'Acting Guild Leader', 'Officer', 'Member'].map((r) => (
                          <option key={r} value={r} className="bg-zinc-900 text-white">{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {m.rank} <span className="text-zinc-400">· {Number(m.kd || 0).toFixed(2)} K/D</span>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{formatDate(m.joinDate)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onUpdate(m.id, { status: m.status === 'Active' ? 'Inactive' : 'Active' })}
                        title="Toggle active / inactive"
                        aria-label={`Toggle status for ${m.ign}, currently ${m.status}`}
                      >
                        <StatusBadge status={m.status} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setMessageTo(m)}
                          className="btn-ghost !px-2.5 !py-1.5 text-xs"
                          aria-label={`Message ${m.ign}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Message
                        </button>
                        {confirmRemove === m.id ? (
                          <>
                            <button
                              onClick={() => { onRemove(m.id); setConfirmRemove(null); }}
                              className="rounded-xl border border-rose-300/50 bg-rose-500/20 px-2.5 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30"
                            >
                              Confirm remove
                            </button>
                            <button onClick={() => setConfirmRemove(null)} className="btn-ghost !px-2 !py-1.5 text-xs" aria-label="Cancel remove">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmRemove(m.id)}
                            className="btn-ghost !px-2.5 !py-1.5 text-xs hover:!border-rose-300/50 hover:!text-rose-200"
                            aria-label={`Remove ${m.ign}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        {visible.length === 0 && (
          <div className="p-4">
            <EmptyState icon={Users} title="No members match your search" hint="Try a different IGN, UID or role." />
          </div>
        )}
      </motion.div>

      {/* Message member modal */}
      <AnimatePresence>
        {messageTo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
            onClick={() => setMessageTo(null)}
          >
            <motion.form
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.97 }}
              onSubmit={submitMessage}
              onClick={(e) => e.stopPropagation()}
              className="glass w-full max-w-md border-cyan-300/25 bg-[#12121c] p-5"
            >
              <div className="flex items-center gap-3">
                <Avatar name={messageTo.ign} />
                <div>
                  <h3 className="font-display font-bold">Message {messageTo.ign}</h3>
                  <p className="text-xs text-zinc-400">UID {messageTo.uid} · {messageTo.role}</p>
                </div>
                <button type="button" onClick={() => setMessageTo(null)} className="ml-auto text-zinc-400 hover:text-white" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <textarea
                autoFocus
                className="input mt-4 min-h-28 resize-y"
                placeholder="e.g. Squad practice at 9 PM tonight, be online 10 min early."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={600}
                aria-label={`Message to ${messageTo.ign}`}
              />
              <button type="submit" className="btn-primary mt-4 w-full">
                <Send className="h-4 w-4" /> Send message
              </button>
              <p className="mt-2 text-center text-[11px] text-zinc-400">
                Demo: saved as a notification. Connect api.js to deliver it for real.
              </p>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
