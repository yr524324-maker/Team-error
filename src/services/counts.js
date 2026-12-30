// Single counting source for website AND app, every role/device.
// Guild counts come only from the server list, so Leader website and
// Member app show identical numbers. "My" counts are separate and use
// the signed-in identity (email OR roster id), never a demo id.
export const isOpenStatus = (t) => t.status === 'Pending' || t.status === 'In Review';
export const isResolvedStatus = (t) => t.status === 'Resolved' || t.status === 'Approved';

export function guildCounts(members = [], tickets = []) {
  const problems = tickets.filter((t) => t.type === 'problem');
  const wishlist = tickets.filter((t) => t.type === 'wishlist');
  return {
    members: members.length,
    activeMembers: members.filter((m) => m.status === 'Active').length,
    // Open Problems = problem-type only; a pending wishlist request
    // must never make this differ between Leader and Member views.
    openProblems: problems.filter(isOpenStatus).length,
    resolved: tickets.filter(isResolvedStatus).length,
    wishlist: wishlist.length,
    wishlistUpvotes: wishlist.reduce((a, t) => a + (t.upvotes || 0), 0),
  };
}

export function isMine(ticket, identity = {}) {
  const email = (identity.email || '').trim().toLowerCase();
  if (email && (ticket.authorEmail || '').trim().toLowerCase() === email) return true;
  const ids = [identity.rosterId, identity.id].filter((x) => x && x !== 'me');
  return ids.includes(ticket.authorId);
}

export function myCounts(tickets = [], identity = {}) {
  const mine = tickets.filter((t) => isMine(t, identity));
  return {
    mine,
    myOpen: mine.filter(isOpenStatus).length,
    myResolved: mine.filter(isResolvedStatus).length,
  };
}
