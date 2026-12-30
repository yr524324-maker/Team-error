import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CheckCircle2,
  Gift,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  ShieldCheck,
  Users,
} from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import ProblemForm from './components/ProblemForm.jsx';
const WishlistBoard = lazy(() => import('./components/WishlistBoard.jsx'));
import MySubmissions from './components/MySubmissions.jsx';
const GuildBoard = lazy(() => import('./components/GuildBoard.jsx'));
const MemberRoster = lazy(() => import('./components/MemberRoster.jsx'));
const AdminInbox = lazy(() => import('./components/AdminInbox.jsx'));
const Legal = lazy(() => import('./components/Legal.jsx'));
const AccessManager = lazy(() => import('./components/AccessManager.jsx'));
const PremiumFeatures = lazy(() => import('./components/PremiumFeatures.jsx'));
import { useAuth } from './components/AuthGate.jsx';
import { CURRENT_MEMBER_ID } from './data/mockData.js'; // demo mode only
import { guildCounts, isMine, myCounts } from './services/counts.js';
import {
  deleteRemoteRow,
  fetchRemoteState,
  upsertRemoteItem,
  isBackendConfigured,
  loadState,
  pushRemoteState,
  reconcileWithServer,
  resetState,
  saveState,
  subscribeRemote,
  uid,
} from './services/api.js';


// Deleted ids are remembered on this device forever, so a deleted post can
// never come back after refresh even if another old tab re-saves it.
const TOMBSTONE_KEY = 'errorhere-deleted-ids-v2';
function loadTombstones() {
  try { return JSON.parse(localStorage.getItem(TOMBSTONE_KEY) || '{}'); } catch { return {}; }
}
function addTombstone(key, id) {
  const all = loadTombstones();
  all[key] = [...new Set([...(all[key] || []), id])];
  try { localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(all)); } catch { /* ignore */ }
}
// A delete that the server rejected must not stay hidden on this device,
// otherwise the website shows it gone while the app still shows it.
function removeTombstone(key, id) {
  const all = loadTombstones();
  all[key] = (all[key] || []).filter((x) => x !== id);
  try { localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(all)); } catch { /* ignore */ }
}
function stripTombstones(state) {
  const all = loadTombstones();
  const out = { ...state };
  for (const key of ['members', 'tickets', 'announcements', 'polls']) {
    const dead = new Set(all[key] || []);
    if (dead.size) out[key] = (out[key] || []).filter((item) => !dead.has(item.id));
  }
  return out;
}

function initialNotifications(data, identity = {}) {
  const byId = Object.fromEntries(data.members.map((m) => [m.id, m]));
  const leaderNotes = data.tickets
    .filter((t) => t.status === 'Pending')
    .map((t) => ({
      id: `n-${t.id}`,
      audience: 'Leader',
      title: `New ${t.type}: ${t.title}`,
      body: `${t.anonymous ? 'Anonymous member' : byId[t.authorId]?.ign || 'Member'} · ${t.category} · ${t.urgency} urgency`,
      createdAt: t.createdAt,
      read: false,
      view: 'inbox',
    }));
  const memberNotes = data.tickets
    .filter((t) => isMine(t, identity) && t.leaderReply)
    .map((t) => ({
      id: `n-reply-${t.id}`,
      audience: 'Member',
      title: `Leader replied: ${t.title}`,
      body: t.leaderReply,
      createdAt: t.updatedAt,
      read: false,
      view: 'mine',
    }));
  return [...leaderNotes, ...memberNotes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export default function App() {
  const { authEnabled, profile, signOut } = useAuth();
  const [data, setData] = useState(() => (isBackendConfigured ? { members: [], tickets: [], announcements: [], polls: [] } : loadState()));
  const [demoRole, setDemoRole] = useState('Leader'); // demo mode only
  const [view, setView] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [notifications, setNotifications] = useState(() => (isBackendConfigured ? [] : initialNotifications(loadState(), { id: CURRENT_MEMBER_ID })));
  const [toast, setToast] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showSplash, setShowSplash] = useState(() => { try { return !localStorage.getItem('teamerror-welcomed-v1'); } catch { return false; } });
  useEffect(() => {
    const onVis = () => document.documentElement.classList.toggle('anim-paused', document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const refreshRef = useRef(null);
  // 'demo' (localStorage only) | 'connecting' | 'live' (server) | 'error'
  const [backendStatus, setBackendStatus] = useState(isBackendConfigured ? 'connecting' : 'demo');
  const backendReadyRef = useRef(false);
  const lastSyncedRef = useRef('');
  const dataRef = useRef(data);
  const pushingRef = useRef(false);
  // Tickets created THIS session that have not reached the server yet.
  // Only these may survive a server fetch; anything else missing
  // server-side was deleted and must be purged, never re-uploaded.
  const unsentTicketIdsRef = useRef(new Set());
  const pendingRemoteRef = useRef(false);
  dataRef.current = data;

  // Secure mode: server profile role decides view immediately (no state
  // lag) — Leader account gets Leader view in app exactly like website.
  const role = authEnabled && profile
    ? ({ leader: 'Leader', acting: 'Acting', officer: 'Officer', member: 'Member' }[profile.role] || 'Member')
    : demoRole;

  const { members, tickets, announcements, polls } = data;
  const membersById = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);
  const fallbackActor = {
    id: profile?.roster_id || 'me',
    ign: profile?.ign || 'ErrorPrime',
    uid: profile?.uid || '',
    role: 'Leader',
    rank: profile?.rank || 'Heroic',
    kd: 0,
    status: 'Active',
    joinDate: new Date().toISOString().slice(0, 10),
  };
  // SINGLE NAME SOURCE: when logged in, the saved profile IGN is the
  // name everywhere (welcome, header, profile, submissions) — never
  // Google display name, email prefix, members[0] or another member.
  // Roster row only supplies uid/rank/kd; its ign never overrides profile.
  const rosterRow = membersById[profile?.roster_id];
  const profileActor = profile
    ? {
        ...(rosterRow || fallbackActor),
        id: profile.roster_id || rosterRow?.id || 'me',
        ign: profile.ign || rosterRow?.ign || 'Member',
        role: { leader: 'Leader', acting: 'Acting', officer: 'Officer', member: 'Member' }[profile.role] || 'Member',
      }
    : null;
  const leader = profileActor && (role === 'Leader' || role === 'Acting')
    ? profileActor
    : members.find((m) => m.role === 'Leader') || fallbackActor;
  const currentMember = profileActor || (isBackendConfigured ? fallbackActor : membersById[CURRENT_MEMBER_ID] || fallbackActor);
  const identity = profile
    ? { email: profile.email, rosterId: profile.roster_id, id: currentMember.id }
    : { id: currentMember.id };
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const actor = role === 'Leader' || role === 'Acting' ? leader : currentMember;
  // Leader = full + premium. Acting Guild Leader = reply/manage + premium.
  // Officer = premium + personal theme only. Member = view-only.
  const canLead = role === 'Leader' || role === 'Acting';
  const effectiveRole = canLead ? 'Leader' : role;

  // Persist every change locally (offline cache) and, when the server is
  // configured, push it so every member's device stays in sync.
  useEffect(() => {
    saveState(data);
    if (!isBackendConfigured || !backendReadyRef.current) return undefined;
    const snapshot = JSON.stringify(data);
    if (snapshot === lastSyncedRef.current) return undefined;
    // Save edits to the server almost immediately so a refresh right after
    // editing never brings the old text back.
    const timer = setTimeout(async () => {
      if (pushingRef.current) return;
      pushingRef.current = true;
      try {
        // Before pushing anything, check the server: local tickets
        // missing server-side were deleted elsewhere (e.g. website)
        // and must be purged here, never re-uploaded by an unrelated
        // change on this device.
        try {
          const remoteNow = stripTombstones(await fetchRemoteState());
          const { merged, purged } = reconcileWithServer(
            dataRef.current, remoteNow, unsentTicketIdsRef.current,
          );
          if (purged.length > 0) {
            lastSyncedRef.current = JSON.stringify(remoteNow);
            setData(merged);
            setNotifications(initialNotifications(merged, identityRef.current));
            setToast('Ek deleted problem app se bhi hata di gayi — server par wo pehle hi delete thi.');
          }
        } catch { /* offline: api-level guard still blocks resurrection */ }
        let current = JSON.stringify(dataRef.current);
        while (current !== lastSyncedRef.current) {
          // eslint-disable-next-line no-await-in-loop
          await pushRemoteState(
            JSON.parse(current),
            lastSyncedRef.current ? JSON.parse(lastSyncedRef.current) : null,
            { unsentTicketIds: unsentTicketIdsRef.current },
          );
          lastSyncedRef.current = current;
          current = JSON.stringify(dataRef.current);
        }
        setBackendStatus('live');
      } catch (err) {
        console.error(err);
        setBackendStatus('error');
      } finally {
        pushingRef.current = false;
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [data]);

  // Backend mode: load from Supabase on start (seeding it on first run),
  // then listen for live changes made on other devices.
  useEffect(() => {
    if (!isBackendConfigured) return undefined;
    let cancelled = false;
    let refetchTimer = null;

    const applyRemote = (remote) => {
      const clean = stripTombstones(remote);
      lastSyncedRef.current = JSON.stringify(clean);
      setData(clean);
      setNotifications(initialNotifications(clean, identityRef.current));
      // If a deleted row still exists on the server (old tab re-saved it),
      // delete it again so it stays deleted for everyone.
      const all = loadTombstones();
      for (const key of ['tickets', 'announcements', 'polls', 'members']) {
        for (const item of remote[key] || []) {
          if ((all[key] || []).includes(item.id)) {
            deleteRemoteRow(key, item.id).catch(() => {});
          }
        }
      }
    };

    (async () => {
      try {
        const remote = await fetchRemoteState();
        if (cancelled) return;
        if (remote.members.length === 0 && remote.tickets.length === 0 && remote.announcements.length === 0 && remote.polls.length === 0) {
          if (authEnabled && profile?.role !== 'leader') {
            setBackendStatus('error');
            setToast('Guild data is not set up yet. Ask the Leader to open the site once.');
            return;
          }
          // First run against an empty database: seed it with current data.
          await pushRemoteState(dataRef.current, null, { allowNewTickets: true });
          lastSyncedRef.current = JSON.stringify(dataRef.current);
        } else {
          // SERVER IS SOURCE OF TRUTH: replace local state with the
          // server list exactly. Local-only rows from cache are NOT
          // merged back — if a ticket is missing server-side it was
          // deleted, and resurrecting/re-uploading it is the ghost bug.
          applyRemote(remote);
        }
        backendReadyRef.current = true;
        setBackendStatus('live');
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setBackendStatus('error');
          setToast('Could not reach the server. Reload and sign in again.');
        }
      }
    })();

    const refetchRemote = async () => {
      if (pushingRef.current) {
        refetchTimer = setTimeout(refetchRemote, 1200);
        return;
      }
      try {
        const remote = await fetchRemoteState();
        if (cancelled) return;
        const cleanRemote = stripTombstones(remote);
        // SERVER IS SOURCE OF TRUTH on every fetch (realtime, 5s poll,
        // focus, manual Refresh): local lists are REPLACED by server
        // lists, so creates/edits/deletes/status/replies from other
        // devices appear without manual refresh, and a ticket deleted
        // server-side disappears here too — never kept, never
        // re-uploaded. Sole exception: a ticket created this session
        // whose first upload has not succeeded yet (marked unsent).
        const local = dataRef.current;
        const { merged, unsent } = reconcileWithServer(
          local, cleanRemote, unsentTicketIdsRef.current,
        );
        for (const t of unsent) {
          upsertRemoteItem('tickets', t, { allowCreate: true })
            .then(() => unsentTicketIdsRef.current.delete(t.id))
            .catch(() => {});
        }
        lastSyncedRef.current = JSON.stringify(cleanRemote);
        setBackendStatus('live');
        if (JSON.stringify(merged) !== JSON.stringify(local)) {
          setData(merged);
          setNotifications(initialNotifications(merged, identityRef.current));
        }
        return true;
      } catch (err) {
        console.error(err);
        if (!cancelled) setBackendStatus('error');
        return false;
      }
    };
    refreshRef.current = refetchRemote;
    const unsubscribe = subscribeRemote(() => {
      clearTimeout(refetchTimer);
      refetchTimer = setTimeout(refetchRemote, 400);
    });
    // Safety net under Realtime: poll every 5s while visible, and
    // refetch immediately on app resume / tab focus / coming online,
    // so everything stays live without manual refresh.
    const pollTimer = setInterval(() => { refetchRemote(); }, 5000);
    const onFocus = () => refetchRemote();
    const onVisible = () => { if (!document.hidden) refetchRemote(); };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    // Android WebView: visibility/focus do NOT reliably fire when the
    // app returns from background, and timers/realtime die there.
    // Capacitor resume is the real signal — force a server fetch so
    // website deletes/edits show in the app immediately on reopen.
    let capListeners = [];
    try {
      capListeners = [
        CapacitorApp.addListener('resume', () => refetchRemote()),
        CapacitorApp.addListener('appStateChange', ({ isActive }) => { if (isActive) refetchRemote(); }),
      ];
    } catch { /* web build: focus/visibility above cover it */ }

    return () => {
      cancelled = true;
      clearTimeout(refetchTimer);
      clearInterval(pollTimer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      capListeners.forEach((l) => { try { l.remove(); } catch { /* ignore */ } });
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (isBackendConfigured && refreshRef.current) {
        const ok = await refreshRef.current();
        setToast(ok
          ? 'Refresh ho gaya — latest data aa gaya.'
          : 'Refresh nahi hua — server se data nahi aaya, internet/login check karke dobara try karo.');
      } else {
        const fresh = loadState();
        setData(fresh);
        setNotifications(initialNotifications(fresh, identityRef.current));
        setToast('Refresh ho gaya.');
      }
    } catch {
      setToast('Refresh nahi hua — internet check karke dobara try karo.');
    } finally {
      setRefreshing(false);
    }
  };

  const notify = (audience, title, body, targetView) =>
    setNotifications((ns) => [
      { id: uid('n'), audience, title, body, createdAt: new Date().toISOString(), read: false, view: targetView },
      ...ns,
    ]);

  const openCount = guildCounts(members, tickets).openProblems;
  const myOpenCount = myCounts(tickets, identity).myOpen;

  const navItems =
    canLead
      ? [
          { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
          { id: 'inbox', label: 'Admin Inbox', shortLabel: 'Inbox', icon: Inbox, badge: openCount },
          { id: 'roster', label: 'Member Roster', shortLabel: 'Roster', icon: Users },
          { id: 'board', label: 'Guild Board', shortLabel: 'Board', icon: BarChart3 },
          { id: 'wishlist', label: 'Wishlist', shortLabel: 'Wishlist', icon: Gift },
          ...(!authEnabled || profile?.role === 'leader'
            ? [{ id: 'access', label: 'Access & Security', shortLabel: 'Access', icon: ShieldCheck }]
            : []),
        ]
      : [
          // Members can raise their own problem and track it; they still
          // cannot edit/delete others' posts or manage the guild.
          { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
          { id: 'problem', label: 'Raise a Problem', shortLabel: 'Problem', icon: LifeBuoy },
          { id: 'mine', label: 'My Submissions', shortLabel: 'Mine', icon: CheckCircle2, badge: myOpenCount },
          { id: 'board', label: 'Guild Board', shortLabel: 'Board', icon: BarChart3 },
          { id: 'wishlist', label: 'Wishlist / Requests', shortLabel: 'Wishlist', icon: Gift },
        ];

  const navigate = (next) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: window.matchMedia?.('(pointer: coarse)').matches ? 'auto' : 'smooth' });
  };

  const switchRole = (nextRole) => {
    if (authEnabled) {
      setToast('Your role is fixed by the Leader. Ask them to change it in Access & Security.');
      return;
    }
    setDemoRole(nextRole);
    setView('dashboard');
    setSearch('');
    setToast(
      nextRole === 'Leader'
        ? 'Leader view: full roster + central inbox unlocked.'
        : `Member view: you are ${currentMember.ign}.`,
    );
  };

  const handleSearch = (q) => {
    setSearch(q);
    // Searching from a non-list page jumps to the most useful list for the role.
    if (q.trim() && (view === 'dashboard' || view === 'problem')) {
      setView(canLead ? 'inbox' : 'board');
    }
  };

  // ---- Ticket actions -----------------------------------------------------
  const submitTicket = (input) => {
    // Everyone approved can raise a problem / wishlist request.
    const ticket = {
      id: uid('t'),
      ...input,
      authorId: actor.id,
      authorEmail: profile?.email || null,
      status: 'Pending',
      leaderReply: '',
      upvotes: 0,
      votedBy: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    unsentTicketIdsRef.current.add(ticket.id);
    setData((d) => ({ ...d, tickets: [{ ...ticket, _unsent: true }, ...d.tickets] }));
    // Save to server with retries and tell the truth about the result.
    (async () => {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await upsertRemoteItem('tickets', ticket, { allowCreate: true });
          unsentTicketIdsRef.current.delete(ticket.id);
          setBackendStatus('live');
          return;
        } catch (err) {
          console.error(err);
          if (attempt === 3) {
            setBackendStatus('error');
            setToast('Problem server par save nahi hui — internet check karke site refresh karo, problem apne aap dobara bheji jayegi.');
          } else {
            // eslint-disable-next-line no-await-in-loop
            await new Promise((r) => setTimeout(r, 1200 * attempt));
          }
        }
      }
    })();
    notify(
      'Leader',
      `New ${ticket.type}: ${ticket.title}`,
      `${ticket.anonymous ? 'Anonymous member' : actor.ign} · ${ticket.category}`,
      'inbox',
    );
    setToast(
      ticket.type === 'problem'
        ? 'Problem sent to the Guild Leader. Track it in My Submissions.'
        : 'Wishlist request added. Members can upvote it on the Guild Board.',
    );
    navigate(canLead ? 'inbox' : 'mine');
  };

  const saveItemDirect = (key, item) => {
    if (!isBackendConfigured || !item) return;
    upsertRemoteItem(key, item).catch((err) => {
      console.error(err);
      setBackendStatus('error');
      setToast('Save failed on server — check connection and try again.');
    });
  };
  // Delete is only "done" when the server confirms. On failure the
  // item is restored and the exact error is shown — no false success.
  const deleteItemDirect = async (key, id, restore) => {
    addTombstone(key, id);
    if (!isBackendConfigured) return true;
    try {
      await deleteRemoteRow(key, id);
      setBackendStatus('live');
      return true;
    } catch (err) {
      console.error(err);
      setBackendStatus('error');
      removeTombstone(key, id);
      if (restore) restore();
      setToast(`Delete server par nahi hua: ${err.message || err} — dobara try karo.`);
      return false;
    }
  };

  const updateTicket = (id, patch) => {
    setData((d) => ({
      ...d,
      tickets: d.tickets.map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
      ),
    }));
    const ticket = tickets.find((t) => t.id === id);
    if (ticket) saveItemDirect('tickets', { ...ticket, ...patch, updatedAt: new Date().toISOString() });
    if (ticket && (patch.status || patch.leaderReply)) {
      notify(
        'Member',
        patch.status ? `Status update: ${ticket.title}` : `Leader replied: ${ticket.title}`,
        patch.leaderReply || `Now ${patch.status}`,
        'mine',
      );
    }
    setToast(patch.status ? `Ticket marked ${patch.status}.` : 'Leader response saved.');
  };

  const upvote = (id) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can make changes.'); return; }
    setData((d) => ({
      ...d,
      tickets: d.tickets.map((t) => {
        if (t.id !== id) return t;
        const voted = t.votedBy.includes(actor.id);
        return {
          ...t,
          upvotes: t.upvotes + (voted ? -1 : 1),
          votedBy: voted ? t.votedBy.filter((v) => v !== actor.id) : [...t.votedBy, actor.id],
        };
      }),
    }));
  };

  // ---- Member actions (Leader) --------------------------------------------
  const addMember = ({ ign, uid: memberUid, role: memberRole, rank }) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can maintain the roster.'); return; }
    const member = {
      id: uid('m'),
      ign,
      uid: memberUid,
      role: memberRole,
      rank,
      kd: 0,
      joinDate: new Date().toISOString().slice(0, 10),
      status: 'Active',
    };
    setData((d) => ({ ...d, members: [...d.members, member] }));
    setToast(`${ign} added to the guild roster.`);
  };

  const updateMember = (id, patch) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can maintain the roster.'); return; }
    const member = membersById[id];
    setData((d) => ({
      ...d,
      members: d.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
    setToast(
      patch.ign
        ? `${member?.ign} renamed to ${patch.ign}.`
        : patch.role
        ? `${member?.ign} is now ${patch.role}.`
        : `${member?.ign} marked ${patch.status}.`,
    );
  };

  const removeMember = (id) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can maintain the roster.'); return; }
    const member = membersById[id];
    setData((d) => ({ ...d, members: d.members.filter((m) => m.id !== id) }));
    deleteItemDirect('members', id, () => {
      if (member) setData((d) => ({ ...d, members: [...d.members.filter((m) => m.id !== id), member] }));
    }).then((ok) => { if (ok) setToast(`${member?.ign || 'Member'} removed from the roster.`); });
  };

  const messageMember = (member, text) => {
    notify('Member', `Message to ${member.ign}`, text, 'dashboard');
    setToast(`Message sent to ${member.ign}.`);
  };

  // ---- Board actions --------------------------------------------------------
  const votePoll = (pollId, optionId) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can make changes.'); return; }
    setData((d) => ({
      ...d,
      polls: d.polls.map((poll) => {
        if (poll.id !== pollId) return poll;
        const previous = poll.votedBy?.[actor.id];
        if (previous === optionId) return poll;
        return {
          ...poll,
          votedBy: { ...poll.votedBy, [actor.id]: optionId },
          options: poll.options.map((o) => ({
            ...o,
            votes: o.votes + (o.id === optionId ? 1 : 0) - (o.id === previous ? 1 : 0),
          })),
        };
      }),
    }));
  };


  // Leader + Acting Guild Leader can edit posts and other written things.
  const editTicket = (id, patch) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can edit posts.'); return; }
    setData((d) => ({ ...d, tickets: d.tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
    saveItemDirect('tickets', { ...tickets.find((t) => t.id === id), ...patch });
    setToast('Post updated and saved.');
  };
  const editAnnouncement = (id, patch) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can edit announcements.'); return; }
    setData((d) => ({ ...d, announcements: d.announcements.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
    saveItemDirect('announcements', { ...announcements.find((a) => a.id === id), ...patch });
    setToast('Announcement updated and saved.');
  };
  const editPoll = (id, patch) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can edit polls.'); return; }
    setData((d) => ({ ...d, polls: d.polls.map((poll) => (poll.id === id ? { ...poll, ...patch } : poll)) }));
    saveItemDirect('polls', { ...polls.find((poll) => poll.id === id), ...patch });
    setToast('Poll updated and saved.');
  };


  const deleteTicket = async (id) => {
    if (!canLead) { setToast('Only Leader / Acting Guild Leader can delete posts.'); return; }
    const removed = tickets.find((t) => t.id === id);
    setData((d) => ({ ...d, tickets: d.tickets.filter((t) => t.id !== id) }));
    const ok = await deleteItemDirect('tickets', id, () => {
      if (removed) setData((d) => ({ ...d, tickets: [removed, ...d.tickets.filter((t) => t.id !== id)] }));
    });
    if (ok) setToast('Post deleted permanently — server se bhi gayab.');
  };
  const deleteAnnouncement = async (id) => {
    if (!canLead) return;
    const removed = announcements.find((a) => a.id === id);
    setData((d) => ({ ...d, announcements: d.announcements.filter((a) => a.id !== id) }));
    const ok = await deleteItemDirect('announcements', id, () => {
      if (removed) setData((d) => ({ ...d, announcements: [removed, ...d.announcements.filter((a) => a.id !== id)] }));
    });
    if (ok) setToast('Announcement deleted permanently.');
  };
  const togglePinAnnouncement = (id) => {
    if (!canLead) return;
    setData((d) => ({ ...d, announcements: d.announcements.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)) }));
  };
  const deletePoll = async (id) => {
    if (!canLead) return;
    const removed = polls.find((poll) => poll.id === id);
    setData((d) => ({ ...d, polls: d.polls.filter((poll) => poll.id !== id) }));
    const ok = await deleteItemDirect('polls', id, () => {
      if (removed) setData((d) => ({ ...d, polls: [removed, ...d.polls.filter((poll) => poll.id !== id)] }));
    });
    if (ok) setToast('Poll deleted permanently.');
  };

  const postAnnouncement = ({ title, body }) => {
    const announcement = {
      id: uid('a'),
      title,
      body,
      author: leader.ign,
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    setData((d) => ({ ...d, announcements: [announcement, ...d.announcements] }));
    notify('Member', `Announcement: ${title}`, body, 'board');
    setToast('Announcement published to the Guild Board.');
  };

  const resetDemo = () => {
    // Real guild data must never be reset to demo seed.
    if (isBackendConfigured) {
      setToast('Reset is disabled — your real guild data stays safe.');
      return;
    }
    const fresh = resetState();
    setData(fresh);
    setNotifications(initialNotifications(fresh, identityRef.current));
    setSearch('');
    setView('dashboard');
    setToast(
      isBackendConfigured
        ? 'Data reset to the original seed and saved to the server.'
        : 'Demo data reset to the original seed.',
    );
  };


  // 21st.dev-style spotlight: glow follows the pointer on glass cards.
  useEffect(() => {
    const onMove = (e) => {
      const card = e.target.closest?.('.glass');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  const roleNotifications = notifications.filter((n) => n.audience === role);

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:bg-white focus:p-2 focus:text-black">Skip to content</a>
      {showSplash && (
        <div className="splash" role="dialog" aria-label="Welcome to TEAMERROR">
          <div className="splash-logo flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-400 to-violet-600 text-3xl font-black text-white shadow-2xl">TE</div>
          <h1 className="font-display text-4xl font-black tracking-wide text-white">TEAM<span className="text-gradient">ERROR</span></h1>
          <p className="max-w-sm text-base font-semibold text-zinc-200">
            {['One', 'squad.', 'One', 'standard.', 'Booyah', 'always.'].map((w, i) => (
              <span key={i} className="splash-word" style={{ animationDelay: `${0.15 + i * 0.14}s` }}>{w}&nbsp;</span>
            ))}
          </p>
          <p className="max-w-sm text-sm leading-relaxed text-zinc-400">Guild problems, wishlist, announcements aur apni personal theme — sab ek jagah, live connected.</p>
          <button type="button" className="btn-primary mt-2 px-8 py-3 text-base" onClick={() => { try { localStorage.setItem('teamerror-welcomed-v1', '1'); } catch { /* ignore */ } setShowSplash(false); }}>
            Enter Guild 🚀
          </button>
        </div>
      )}
      {/* Animated aurora / gradient-mesh background */}
      <div className="aurora" aria-hidden="true">
        <div className="orb left-[8%] top-[-6rem] h-80 w-80" style={{ background: 'var(--accent-a)', opacity: 0.28 }} />
        <div className="orb right-[6%] top-[10%] h-72 w-72" style={{ background: 'var(--accent-b)', opacity: 0.28, animationDelay: '-6s' }} />
        <div className="orb bottom-[-8rem] left-[40%] h-80 w-80 bg-amber-400/20" style={{ animationDelay: '-11s' }} />
        <div className="grid-overlay" />
      </div>
      <div className="anim-fx" aria-hidden="true" />

      <div className="flex">
        <Sidebar
          items={navItems}
          active={view}
          onNavigate={navigate}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          role={role}
          onResetDemo={isBackendConfigured ? null : resetDemo}
        />

        <div className="min-w-0 flex-1">
          <Header
            role={role}
            onRoleChange={switchRole}
            authProfile={authEnabled ? profile : null}
            onSignOut={signOut}
            currentUser={actor}
            search={search}
            onSearch={handleSearch}
            notifications={roleNotifications}
            onOpenNotification={(n) => {
              setNotifications((ns) => ns.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
              if (n.view) navigate(n.view);
            }}
            onMarkAllRead={() =>
              setNotifications((ns) => ns.map((n) => (n.audience === role ? { ...n, read: true } : n)))
            }
            onRefresh={handleRefresh}
            refreshing={refreshing}
            liveStatus={backendStatus}
          />

          <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 md:pb-10">
            <Suspense fallback={null}>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${role}-${view}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {view === 'dashboard' && (
                  <Dashboard
                    role={effectiveRole}
                    members={members}
                    tickets={tickets}
                    announcements={announcements}
                    currentMember={currentMember}
                    identity={identity}
                    userEmail={profile?.email}
                    onNavigate={navigate}
                  />
                )}
                {view === 'dashboard' && (
                  <PremiumFeatures role={role} members={members} tickets={tickets} />
                )}
                {view === 'problem' && !canLead && <ProblemForm onSubmit={submitTicket} />}
                {view === 'wishlist' && (
                  <WishlistBoard
                    tickets={tickets}
                    membersById={membersById}
                    role={effectiveRole}
                    currentMemberId={actor.id}
                    onSubmit={submitTicket}
                    onUpvote={upvote}
                    onEditTicket={editTicket}
                    onDeleteTicket={deleteTicket}
                    onDeleteAnnouncement={deleteAnnouncement}
                    onTogglePinAnnouncement={togglePinAnnouncement}
                    onDeletePoll={deletePoll}
                    search={search}
                  />
                )}
                {view === 'mine' && !canLead && (
                  <MySubmissions
                    tickets={tickets}
                    membersById={membersById}
                    role={role}
                    currentMemberId={actor.id}
                    identity={identity}
                    search={search}
                    onNavigate={navigate}
                  />
                )}
                {view === 'board' && (
                  <GuildBoard
                    role={effectiveRole}
                    announcements={announcements}
                    polls={polls}
                    tickets={tickets}
                    membersById={membersById}
                    currentMemberId={actor.id}
                    onUpvote={upvote}
                    onVotePoll={votePoll}
                    onPostAnnouncement={postAnnouncement}
                    onEditAnnouncement={editAnnouncement}
                    onEditPoll={editPoll}
                    onEditTicket={editTicket}
                    onDeleteTicket={deleteTicket}
                    onDeleteAnnouncement={deleteAnnouncement}
                    onTogglePinAnnouncement={togglePinAnnouncement}
                    onDeletePoll={deletePoll}
                    search={search}
                  />
                )}
                {view === 'inbox' && canLead && (
                  <AdminInbox
                    tickets={tickets}
                    members={members}
                    membersById={membersById}
                    currentMemberId={actor.id}
                    search={search}
                    onUpdateTicket={updateTicket}
                    onEditTicket={editTicket}
                    onDeleteTicket={deleteTicket}
                  />
                )}
                {view === 'access' && role === 'Leader' && <AccessManager />}
                {view === 'roster' && canLead && (
                  <MemberRoster
                    members={members}
                    search={search}
                    onAdd={addMember}
                    onUpdate={updateMember}
                    onRemove={removeMember}
                    onMessage={messageMember}
                  />
                )}
              </motion.div>
            </AnimatePresence>
            </Suspense>

            <footer className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-white/[0.06] pt-4 text-center text-xs text-zinc-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendStatus === 'live'
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                    : backendStatus === 'connecting'
                      ? 'animate-pulse bg-amber-300'
                      : backendStatus === 'error'
                        ? 'bg-rose-400'
                        : 'bg-zinc-600'
                }`}
                aria-hidden="true"
              />
              <span>
                TEAMERROR ·{' '}
                {backendStatus === 'live' && 'v1.9 · Live connected — data server se aa raha hai'}
                {backendStatus === 'connecting' && 'v1.9 · Connecting…'}
                {backendStatus === 'error' && 'v1.9 · Offline — internet check karke Refresh dabao'}
                {backendStatus === 'demo' &&
                  'Demo mode — data saved in your browser only. Run the Python server (see README) to store it online'}
              </span>
            </footer>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-zinc-500">
              Developed by YASH RAJPUT · Ye app Yash Rajput ne banayi hai · Contact:{' '}
              <a href="mailto:yashrajput6989@gmail.com" className="font-semibold text-cyan-300">yashrajput6989@gmail.com</a>
            </p>
            <Suspense fallback={null}><Legal /></Suspense>
          </main>
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className="fixed bottom-24 left-1/2 z-[60] flex w-[min(26rem,92vw)] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-emerald-300/30 bg-[#101a16]/95 px-4 py-3 text-sm font-semibold text-emerald-100 shadow-2xl backdrop-blur-xl md:bottom-6"
            role="status"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
