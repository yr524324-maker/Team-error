// ---------------------------------------------------------------------------
// Realistic mock seed data. On first load this is copied into localStorage
// (see src/services/api.js), so every action in the UI works interactively.
// Replace this seed with API responses when you connect a real backend.
// ---------------------------------------------------------------------------

export const GUILD = {
  name: 'TEAMERROR',
  tag: 'TEAMERROR•FF',
  motto: 'One squad. One standard.',
  region: 'India',
  level: 7,
};

export const PROBLEM_CATEGORIES = [
  'Toxic Behavior',
  'Rank / Matchmaking',
  'Technical / Lag',
  'Schedule Conflict',
  'Other',
];

export const WISHLIST_CATEGORIES = [
  'Custom Room Tournaments',
  'Guild Rules',
  'Practice Schedule',
  'Discord Roles',
  'Coaching',
  'In-Game Support',
  'Other',
];

export const URGENCIES = ['Low', 'Medium', 'High'];
export const STATUSES = ['Pending', 'In Review', 'Resolved', 'Approved'];

// The demo "logged in" member used by the Member view.
export const CURRENT_MEMBER_ID = 'm3';

export const seedMembers = [
  { id: 'm1', ign: 'ErrorPrime', uid: '5128847301', role: 'Leader', joinDate: '2024-02-11', status: 'Active', rank: 'Heroic', kd: 4.82 },
  { id: 'm2', ign: 'VortexOP', uid: '5128847318', role: 'Officer', joinDate: '2024-03-02', status: 'Active', rank: 'Heroic', kd: 4.31 },
  { id: 'm3', ign: 'ShadowX', uid: '5128847355', role: 'Member', joinDate: '2024-06-19', status: 'Active', rank: 'Diamond IV', kd: 3.64 },
  { id: 'm4', ign: 'BlazeQueen', uid: '5128847390', role: 'Officer', joinDate: '2024-05-08', status: 'Active', rank: 'Heroic', kd: 4.05 },
  { id: 'm5', ign: 'SniperRavi', uid: '5128847412', role: 'Member', joinDate: '2024-09-27', status: 'Active', rank: 'Diamond II', kd: 3.18 },
  { id: 'm6', ign: 'GhostByte', uid: '5128847447', role: 'Member', joinDate: '2025-01-14', status: 'Active', rank: 'Platinum I', kd: 2.87 },
  { id: 'm7', ign: 'AquaStorm', uid: '5128847481', role: 'Member', joinDate: '2025-02-03', status: 'Inactive', rank: 'Diamond I', kd: 3.02 },
  { id: 'm8', ign: 'TitanFist', uid: '5128847509', role: 'Member', joinDate: '2025-03-21', status: 'Active', rank: 'Heroic', kd: 4.44 },
  { id: 'm9', ign: 'PixelNinja', uid: '5128847533', role: 'Member', joinDate: '2025-05-30', status: 'Active', rank: 'Diamond III', kd: 3.41 },
  { id: 'm10', ign: 'EchoStrike', uid: '5128847568', role: 'Member', joinDate: '2025-07-12', status: 'Inactive', rank: 'Platinum III', kd: 2.54 },
  { id: 'm11', ign: 'RogueAce', uid: '5128847594', role: 'Member', joinDate: '2025-09-05', status: 'Active', rank: 'Diamond IV', kd: 3.77 },
  { id: 'm12', ign: 'LunaShot', uid: '5128847620', role: 'Member', joinDate: '2025-11-18', status: 'Active', rank: 'Diamond II', kd: 3.29 },
];

export const seedTickets = [
  {
    id: 't1', type: 'problem', title: 'Teammate abusing on voice chat in ranked',
    category: 'Toxic Behavior', urgency: 'High',
    description: 'During last night\'s ranked push, a squad member kept abusing after every lost round. It is affecting focus and new members are scared to join voice.',
    authorId: 'm3', anonymous: true, status: 'In Review',
    leaderReply: 'Thanks for reporting this. I have spoken to the player and issued a warning. Next time it is a 7-day squad ban — no exceptions.',
    upvotes: 9, votedBy: ['m5', 'm9', 'm11'], createdAt: '2026-12-20T19:24:00', updatedAt: '2026-12-21T10:05:00',
  },
  {
    id: 't2', type: 'problem', title: 'Huge ping spikes during 9 PM custom rooms',
    category: 'Technical / Lag', urgency: 'Medium',
    description: 'Ping jumps to 300+ only during guild custom rooms at 9 PM. Normal ranked is fine. Could we test a different room timing or region setting?',
    authorId: 'm5', anonymous: false, status: 'Pending', leaderReply: '',
    upvotes: 6, votedBy: ['m6'], createdAt: '2026-12-22T21:40:00', updatedAt: '2026-12-22T21:40:00',
  },
  {
    id: 't3', type: 'problem', title: 'Practice clashes with my coaching classes',
    category: 'Schedule Conflict', urgency: 'Low',
    description: 'Weekday practice at 7 PM clashes with my coaching. Can I join the 9:30 PM batch on weekdays and full practice on weekends?',
    authorId: 'm9', anonymous: false, status: 'Resolved',
    leaderReply: 'Approved. Join the 9:30 PM batch on weekdays — just inform your squad captain in advance.',
    upvotes: 3, votedBy: [], createdAt: '2026-12-15T18:02:00', updatedAt: '2026-12-16T09:31:00',
  },
  {
    id: 't4', type: 'problem', title: 'Randoms in guild matchmaking stealing loot',
    category: 'Rank / Matchmaking', urgency: 'Medium',
    description: 'When we queue with 2 guild members + randoms, randoms rush loot and leave. Can we make full-squad queue mandatory for Heroic push?',
    authorId: 'm11', anonymous: false, status: 'Pending', leaderReply: '',
    upvotes: 11, votedBy: ['m3', 'm8'], createdAt: '2026-12-23T20:15:00', updatedAt: '2026-12-23T20:15:00',
  },
  {
    id: 't5', type: 'problem', title: 'Device overheating after latest update',
    category: 'Technical / Lag', urgency: 'Low',
    description: 'Phone heats up within 2 matches after the update and FPS drops. Any recommended graphics settings for mid-range devices?',
    authorId: 'm6', anonymous: false, status: 'Resolved',
    leaderReply: 'Set graphics to Smooth + High FPS and turn off shadows. BlazeQueen pinned the full settings guide in Discord #tech-help.',
    upvotes: 4, votedBy: [], createdAt: '2026-12-12T22:48:00', updatedAt: '2026-12-13T11:20:00',
  },
  {
    id: 't6', type: 'wishlist', title: 'Weekly custom room tournament with diamonds prize',
    category: 'Custom Room Tournaments', urgency: 'Medium',
    description: 'A Sunday custom room tournament (solo + squad) with a small diamond prize pool would keep everyone active and competitive.',
    authorId: 'm8', anonymous: false, status: 'Approved',
    leaderReply: 'Approved! First tournament this Sunday 8 PM. Prize pool and rules are on the Guild Board.',
    upvotes: 24, votedBy: ['m3', 'm5', 'm9', 'm11', 'm12'], createdAt: '2026-12-10T17:30:00', updatedAt: '2026-12-18T12:00:00',
  },
  {
    id: 't7', type: 'wishlist', title: '1v1 coaching sessions with officers',
    category: 'Coaching', urgency: 'Medium',
    description: 'Officers reviewing one recorded match per member every week would help Diamond players push to Heroic faster.',
    authorId: 'm3', anonymous: false, status: 'In Review',
    leaderReply: 'Great idea. VortexOP and BlazeQueen are drafting a rota — trial starts next week.',
    upvotes: 18, votedBy: ['m5', 'm12'], createdAt: '2026-12-18T16:44:00', updatedAt: '2026-12-21T15:12:00',
  },
  {
    id: 't8', type: 'wishlist', title: 'Discord role for Heroic players',
    category: 'Discord Roles', urgency: 'Low',
    description: 'A special @Heroic role + colour in Discord for members who reach Heroic each season. Small flex, big motivation.',
    authorId: 'm12', anonymous: false, status: 'Pending', leaderReply: '',
    upvotes: 13, votedBy: ['m3'], createdAt: '2026-12-21T13:26:00', updatedAt: '2026-12-21T13:26:00',
  },
  {
    id: 't9', type: 'wishlist', title: 'Morning practice batch for early risers',
    category: 'Practice Schedule', urgency: 'Low',
    description: 'Some of us are free at 6 AM before college. A short morning aim-training batch would be great.',
    authorId: 'm5', anonymous: false, status: 'Pending', leaderReply: '',
    upvotes: 7, votedBy: [], createdAt: '2026-12-22T07:10:00', updatedAt: '2026-12-22T07:10:00',
  },
  {
    id: 't10', type: 'wishlist', title: 'Guild rule: no rank push without full squad after Diamond',
    category: 'Guild Rules', urgency: 'High',
    description: 'Solo queue after Diamond is costing us guild points. Make full-squad queue an official guild rule for ranked.',
    authorId: 'm4', anonymous: false, status: 'In Review',
    leaderReply: 'Poll is live on the Guild Board. If 70% vote yes, it becomes an official rule from next season.',
    upvotes: 16, votedBy: ['m8', 'm11'], createdAt: '2026-12-19T20:52:00', updatedAt: '2026-12-22T09:14:00',
  },
];

export const seedAnnouncements = [
  {
    id: 'a1', title: 'Sunday Custom Room Tournament — ₹500 diamond pool',
    body: 'First weekly tournament this Sunday, 8 PM. Solo + Squad rooms, Bermuda & Purgatory. Register your squad with VortexOP before Saturday 10 PM.',
    author: 'ErrorPrime', pinned: true, createdAt: '2026-12-23T12:00:00',
  },
  {
    id: 'a2', title: 'Zero tolerance for toxic voice chat',
    body: 'Abuse on voice = warning first, 7-day squad ban next. Report through the Problem form — anonymous reports are visible only to the Leader.',
    author: 'ErrorPrime', pinned: false, createdAt: '2026-12-21T10:30:00',
  },
  {
    id: 'a3', title: 'Guild war sign-ups open',
    body: 'Next guild war starts Friday. Minimum 150 glory points per member this week. Inactive members (14+ days) will be rotated out.',
    author: 'BlazeQueen', pinned: false, createdAt: '2026-12-19T18:45:00',
  },
];

export const seedPolls = [
  {
    id: 'p1',
    question: 'Make full-squad queue mandatory after Diamond?',
    options: [
      { id: 'o1', label: 'Yes, make it a rule', votes: 14 },
      { id: 'o2', label: 'Only for Heroic push', votes: 6 },
      { id: 'o3', label: 'No, keep it flexible', votes: 3 },
    ],
    votedBy: {}, // memberId -> optionId
    createdAt: '2026-12-22T09:00:00',
  },
  {
    id: 'p2',
    question: 'Best time for Sunday tournament?',
    options: [
      { id: 'o1', label: '4 PM', votes: 5 },
      { id: 'o2', label: '8 PM', votes: 16 },
      { id: 'o3', label: '10 PM', votes: 4 },
    ],
    votedBy: {},
    createdAt: '2026-12-23T12:05:00',
  },
];
