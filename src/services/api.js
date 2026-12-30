// ===========================================================================
// services/api.js — data layer
// ---------------------------------------------------------------------------
// Two modes, picked automatically:
//
// 1. BACKEND MODE (data syncs across all members' devices)
//    Set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (see .env.example) and
//    run supabase/schema.sql once in your Supabase project's SQL editor.
//    The app then loads from Supabase, pushes every change, and listens to
//    Realtime so other devices update live without a refresh.
//
// 2. DEMO MODE (default, no keys set)
//    Everything runs on React state + localStorage, seeded from
//    src/data/mockData.js. Data persists on this device/browser only.
//
// Security: Supabase Auth (Google / email) + a guild security code gate
// entry (src/components/AuthGate.jsx). Row Level Security in
// supabase/schema.sql ensures only approved members can read guild data,
// members can only change their own submissions, and only Leader/Officer
// roles can manage the roster, inbox and announcements.
// ===========================================================================

import {
  seedMembers,
  seedTickets,
  seedAnnouncements,
  seedPolls,
} from '../data/mockData.js';
import { isBackendConfigured, supabase } from './supabaseClient.js';

export { isBackendConfigured };

const STORAGE_KEY = 'teamerror-guild-state-v3';
const OLD_STORAGE_KEYS = ['errorhere-guild-state-v1', 'teamerror-guild-state-v2'];

export function seedState() {
  return {
    members: seedMembers,
    tickets: seedTickets,
    announcements: seedAnnouncements,
    polls: seedPolls,
  };
}

// ---------------------------------------------------------------------------
// Local (demo mode) persistence
// ---------------------------------------------------------------------------

/** Load persisted state, or seed it on first run. */
export function loadState() {
  try {
    // Cache v3: purge pre-v1.7 local cache so deleted (ghost) tickets
    // cached on a phone can never reappear or be re-uploaded.
    for (const k of OLD_STORAGE_KEYS) localStorage.removeItem(k);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.members && parsed.tickets) return parsed;
    }
  } catch {
    // Corrupted storage -> fall through to seed.
  }
  return seedState();
}

/** Persist the whole app state locally (also used as an offline cache). */
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / unavailable — the app keeps working in-memory.
  }
}

/** Wipe local data back to the demo seed. */
export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
  return seedState();
}

export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// ---------------------------------------------------------------------------
// Supabase (backend mode) — row <-> app-object mapping
// ---------------------------------------------------------------------------

const TABLES = [
  {
    key: 'members',
    table: 'members',
    toRow: (m) => ({
      id: m.id,
      ign: m.ign,
      uid: m.uid,
      role: m.role,
      join_date: m.joinDate,
      status: m.status,
      rank: m.rank,
      kd: m.kd ?? 0,
    }),
    fromRow: (r) => ({
      id: r.id,
      ign: r.ign,
      uid: r.uid,
      role: r.role,
      joinDate: r.join_date,
      status: r.status,
      rank: r.rank,
      kd: Number(r.kd ?? 0),
    }),
  },
  {
    key: 'tickets',
    table: 'tickets',
    toRow: (t) => ({
      id: t.id,
      type: t.type,
      title: t.title,
      category: t.category,
      urgency: t.urgency,
      description: t.description,
      author_id: t.authorId,
      author_email: t.authorEmail || null,
      anonymous: Boolean(t.anonymous),
      status: t.status,
      leader_reply: t.leaderReply || '',
      upvotes: t.upvotes ?? 0,
      voted_by: t.votedBy || [],
      created_at: t.createdAt,
      updated_at: t.updatedAt,
    }),
    fromRow: (r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      category: r.category,
      urgency: r.urgency,
      description: r.description,
      authorId: r.author_id,
      authorEmail: r.author_email || null,
      anonymous: Boolean(r.anonymous),
      status: r.status,
      leaderReply: r.leader_reply || '',
      upvotes: r.upvotes ?? 0,
      votedBy: Array.isArray(r.voted_by) ? r.voted_by : [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }),
  },
  {
    key: 'announcements',
    table: 'announcements',
    toRow: (a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      author: a.author,
      pinned: Boolean(a.pinned),
      created_at: a.createdAt,
    }),
    fromRow: (r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      author: r.author,
      pinned: Boolean(r.pinned),
      createdAt: r.created_at,
    }),
  },
  {
    key: 'polls',
    table: 'polls',
    toRow: (p) => ({
      id: p.id,
      question: p.question,
      options: p.options,
      voted_by: p.votedBy || {},
      created_at: p.createdAt,
    }),
    fromRow: (r) => ({
      id: r.id,
      question: r.question,
      options: Array.isArray(r.options) ? r.options : [],
      votedBy: r.voted_by && typeof r.voted_by === 'object' ? r.voted_by : {},
      createdAt: r.created_at,
    }),
  },
];

/** Pure reconcile: server lists win exactly. Local tickets missing
 * server-side were deleted elsewhere and are purged — never kept,
 * never re-uploaded. Sole exception: unsent-this-session tickets. */
export function reconcileWithServer(local, remote, unsentIds = new Set()) {
  const remoteTicketIds = new Set((remote.tickets || []).map((t) => t.id));
  const unsent = (local?.tickets || []).filter(
    (t) => unsentIds.has(t.id) && !remoteTicketIds.has(t.id),
  );
  const purged = (local?.tickets || []).filter(
    (t) => !remoteTicketIds.has(t.id) && !unsentIds.has(t.id),
  );
  return {
    merged: { ...remote, tickets: [...unsent, ...(remote.tickets || [])] },
    unsent,
    purged,
  };
}

/** Fetch the full guild state from Supabase. Throws on error. */
export async function fetchRemoteState() {
  if (!supabase) throw new Error('Supabase is not configured');
  // In the Capacitor WebView the auth session can be lost/expired
  // while the UI still looks logged in; fetching then silently
  // returns nothing and stale data stays on screen. Fail loudly so
  // the Live indicator shows Offline and Refresh tells the truth.
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) throw new Error('Login session khatam ho gaya — log out karke dobara login karo.');
  const state = {};
  for (const { key, table, fromRow } of TABLES) {
    const orderBy = table === 'members' ? 'join_date' : 'created_at';
    const { data, error } = await supabase.from(table).select('*').order(orderBy, { ascending: true });
    if (error) throw new Error(`Failed to load ${table}: ${error.message}`);
    state[key] = (data || []).map(fromRow);
  }
  return state;
}

/**
 * Push the full guild state to Supabase: upsert every row, then delete
 * rows that no longer exist locally (e.g. a removed member).
 * Guild-sized data makes this simple whole-state sync safe and fast;
 * concurrent edits to the same row resolve as last-write-wins.
 */
export async function pushRemoteState(state, prevState = null, opts = {}) {
  if (!supabase) throw new Error('Supabase is not configured');
  for (const { key, table, toRow } of TABLES) {
    const rows = (state[key] || []).map(toRow);
    // Only write rows that actually changed. This matters for security:
    // Row Level Security lets members write their own tickets, but only
    // the Leader can write the roster — a member must never try to
    // re-save unchanged roster rows.
    // IMPORTANT: this sync NEVER deletes. A stale tab that has not yet
    // seen another member's new problem must not wipe it from the server.
    // Deletes happen only through deleteRemoteRow (explicit user action).
    let changed = rows;
    if (prevState) {
      const prevById = new Map((prevState[key] || []).map((item) => [item.id, JSON.stringify(toRow(item))])); 
      changed = rows.filter((row) => prevById.get(row.id) !== JSON.stringify(row));
    }
    if (key === 'tickets' && changed.length > 0 && !opts.allowNewTickets) {
      // RESURRECTION GUARD: never re-create a ticket the server no
      // longer has (deleted on website/another device) just because
      // this device still holds a stale copy. Only tickets already
      // on the server, or created this session and not yet uploaded
      // (unsent), may be written.
      const { data: serverRows, error: idErr } = await supabase.from('tickets').select('id');
      if (idErr) throw new Error(`Failed to verify tickets: ${idErr.message}`);
      const serverIds = new Set((serverRows || []).map((r) => r.id));
      const unsentIds = opts.unsentTicketIds || new Set();
      changed = changed.filter((row) => serverIds.has(row.id) || unsentIds.has(row.id));
    }
    if (changed.length > 0) {
      const { error } = await supabase.from(table).upsert(changed, { onConflict: 'id' });
      if (error) throw new Error(`Failed to save ${table}: ${error.message}`);
    }
  }
}

/**
 * Subscribe to live changes from other devices.
 * Calls onChange() whenever any guild table changes; returns an
 * unsubscribe function.
 */
export function subscribeRemote(onChange) {
  if (!supabase) return () => {};
  const channel = supabase.channel('errorhere-sync');
  for (const { table } of TABLES) {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      () => onChange(table),
    );
  }
  channel.subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

/** Directly delete one row on the server and verify it is gone. */
export async function deleteRemoteRow(key, id) {
  if (!supabase) return;
  const cfg = TABLES.find((t) => t.key === key);
  if (!cfg) return;
  const { data, error } = await supabase.from(cfg.table).delete().eq('id', id).select('id');
  if (error) throw new Error(`Failed to delete from ${cfg.table}: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error(`Delete was not allowed for ${cfg.table}. Check your role.`);
  }
}

/** Directly save one item on the server (comment/reply/edit/status). */
export async function upsertRemoteItem(key, item, opts = {}) {
  if (!supabase || !item) return;
  const cfg = TABLES.find((t) => t.key === key);
  if (!cfg) return;
  if (key === 'tickets' && !opts.allowCreate) {
    // Editing/replying to a stale copy must not resurrect a ticket
    // deleted on the server.
    const { data: existing, error: checkErr } = await supabase
      .from('tickets').select('id').eq('id', item.id).maybeSingle();
    if (checkErr) throw new Error(`Failed to verify ticket: ${checkErr.message}`);
    if (!existing) throw new Error('Ye problem server par already delete ho chuki hai.');
  }
  const { error } = await supabase.from(cfg.table).upsert([cfg.toRow(item)], { onConflict: 'id' });
  if (error) throw new Error(`Failed to save ${cfg.table}: ${error.message}`);
}
