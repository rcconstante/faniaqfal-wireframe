// Each node names its upstream screen and the action that reveals it.
const boards = [];
let role = 'c';
const st = (state) => ({ state }),
  param = (params) => ({ params }),
  stage = (status) => ({ status });
function flow(title, ...rows) {
  const nodes = [];
  rows.forEach((row, y) =>
    row.forEach((cell, x) => {
      if (!cell) return;
      const [name, from, label, options = {}] = cell;
      const [key, text, route = key] = name.split(':');
      nodes.push({
        id: role + '-' + key,
        role,
        title: text,
        route,
        from: from ? role + '-' + from : null,
        label: label || '',
        x,
        y,
        ...options,
      });
    }),
  );
  boards.push({ role, title, nodes });
}
const phone = '+966 5X XXX XXXX';
flow(
  'Customer overview',
  [
    ['home:Home'],
    ['services:Services', 'home', 'View all'],
    ['bookings:My bookings', 'services', 'Bookings tab', stage('onWay')],
    ['profile:Profile', 'bookings', 'Profile tab'],
  ],
  [
    ['notifications:Notifications', 'home', 'Bell'],
    ['service:Service details', 'services', 'Emergency', param({ id: 'home' })],
    [
      'upcoming:Scheduled:bookings',
      'bookings',
      'Scheduled',
      { ...stage('confirmed'), later: true, ...param({ filter: 'scheduled' }) },
    ],
    ['settings:Settings', 'profile', 'Settings'],
  ],
  [
    [
      'read:Unread alerts:notifications',
      'notifications',
      'Unread',
      st({ filter: 'unread' }),
    ],
    [
      'noMatches:No matching services:services',
      'services',
      'No results',
      st({ search: 'plumbing' }),
    ],
    [
      'past:Past bookings:bookings',
      'bookings',
      'Past',
      param({ filter: 'past' }),
    ],
    ['editProfile:Edit profile', 'profile', 'Edit profile'],
  ],
  [
    ['noAlerts:No alerts:notifications', 'read', 'All read', { blank: true }],
    [
      'noBookings:No bookings:bookings',
      'bookings',
      'Empty list',
      { blank: true },
    ],
    ['history:Booking history', 'past', 'View paid', param({ ref: 'FA-1033' })],
    [
      'cancelled:Cancelled booking:history',
      'past',
      'Cancelled',
      param({ ref: 'FA-1041' }),
    ],
  ],
);
flow(
  'Sign up & sign in',
  [
    ['splash:Splash'],
    ['welcome:Welcome', 'splash', 'Launch'],
    ['language:Language', 'welcome', 'Get started', param({ entry: true })],
    ['onboardingLocation:Choose location', 'language', 'Continue'],
    ['register:Create account', 'onboardingLocation', 'Continue'],
    [
      'verify:Verification code',
      'register',
      'Register',
      param({ phone, registration: {} }),
    ],
  ],
  [
    null,
    ['login:Sign in', 'welcome', 'Sign in'],
    ['recover:Recover account', 'login', 'Forgot?'],
    [
      'resetCode:Recovery code:verify',
      'recover',
      'Send code',
      param({ phone: '+966 5X XXX XX42', recovery: true }),
    ],
    [
      'reset:New password:recover',
      'resetCode',
      'Verify',
      param({ phone, reset: true }),
    ],
    [
      'recovered:Password reset:login',
      'reset',
      'Save',
      param({ phone, recovered: true }),
    ],
  ],
  [
    ['dial:Country picker:login', 'login', 'Dial code', st({ expanded: true })],
    [
      'invalid:Sign-in error:login',
      'login',
      'Invalid entry',
      st({ error: 'Enter a valid mobile number.' }),
    ],
    ['arabic:Arabic home:home', 'language', 'Arabic', { ar: true }],
    [
      'pin:Selected location:onboardingLocation',
      'onboardingLocation',
      'Drop pin',
      st({
        address: 'Al Olaya, Riyadh',
        pin: { latitude: 24.69, longitude: 46.68 },
      }),
    ],
    [
      'signupDial:Registration codes:register',
      'register',
      'Dial code',
      st({ expanded: true }),
    ],
    [
      'recoverDial:Recovery codes:recover',
      'recover',
      'Dial code',
      st({ expanded: true }),
    ],
  ],
);
const categories = [
  'auto',
  'smart',
  'remote',
  'key',
  'supply',
  'security',
  'safe',
  'rekey',
];
const names = [
  'Car lockout',
  'Lock installation',
  'Remote programming',
  'Key duplication',
  'Lock supply',
  'Security upgrade',
  'Safe opening',
  'Lock rekeying',
];
const catalog = categories.map((id, i) => [
  id + ':' + names[i] + ':service',
  'pick',
  'Service',
  param({ id, pickType: 'now' }),
]);
flow(
  'Service catalog',
  [
    [
      'pick:Choose a service:services',
      'home',
      'Get help',
      param({ pickType: 'now' }),
    ],
    ...catalog.slice(0, 3),
  ],
  catalog.slice(3),
  [
    ['search:Search results:services', 'pick', 'Search', st({ search: 'key' })],
    [
      'pickLater:Book for later:services',
      'home',
      'Schedule',
      { ...param({ pickType: 'later' }), ...st({ search: 'lock' }) },
    ],
  ],
);
const later = { draft: { type: 'later', day: '2027-01-14', time: '11:00' } };
flow(
  'Booking request',
  [
    ['type:Service timing', 'service', 'Book service'],
    ['location:Address sheet', 'type', 'Continue'],
    ['request:Request details', 'location', 'Confirm'],
    ['vehicle:Vehicle details', 'request', 'Vehicle'],
    ['summary:Review request', 'vehicle', 'Continue'],
  ],
  [
    ['later:Schedule later:type', 'type', 'Later', later],
    [
      'collapsed:Map expanded:location',
      'location',
      'Hide sheet',
      st({ expanded: false }),
    ],
    [
      'attachment:Photo attached:request',
      'request',
      'Add photo',
      { photo: true },
    ],
    [
      'schedule:Date & time',
      'vehicle',
      'Schedule',
      { draft: { type: 'later' } },
    ],
    [
      'scheduledSummary:Scheduled summary:summary',
      'schedule',
      'Confirm',
      later,
    ],
  ],
  [
    [
      'addressMissing:Address required:location',
      'location',
      'Clear',
      { draft: { address: '', pin: null } },
    ],
    [
      'mapError:Map unavailable:location',
      'location',
      'Offline',
      { mapError: true },
    ],
    [
      'photoError:Photo error:request',
      'request',
      'Photo error',
      st({ photoError: 'Could not open photos. You can still continue.' }),
    ],
    ['calendar:Selected date:schedule', 'schedule', 'Pick date', later],
    [
      'regular:Standard service:summary',
      'request',
      'No vehicle',
      { draft: { serviceId: 'home', details: 'Help opening the front door.' } },
    ],
  ],
);
flow(
  'Offers & tracking',
  [
    ['finding:Finding technicians', 'summary', 'Submit', stage('offers')],
    ['offers:Compare offers', 'finding', 'Results', stage('offers')],
    [
      'technician:Technician profile',
      'offers',
      'View offer',
      { ...stage('offers'), ...param({ id: 'saad' }) },
    ],
    ['await:Await confirmation', 'technician', 'Select', stage('selected')],
    ['track:Confirmed', 'await', 'Confirm', stage('confirmed')],
  ],
  [
    ['empty:No offers', 'finding', 'No match', { noOffers: true }],
    [
      'price:Sort by price:offers',
      'offers',
      'Price',
      { ...stage('offers'), ...st({ sort: 'price' }) },
    ],
    ['cancel:Cancel booking', 'await', 'Cancel'],
    ['details:Booking details', 'track', 'Details'],
    ['onWay:On the way:track', 'track', 'En route', stage('onWay')],
  ],
  [
    [
      'noOffers:Waiting for bids:offers',
      'empty',
      'Retry',
      { noOffers: true, status: 'offers' },
    ],
    [
      'eta:Sort by arrival:offers',
      'offers',
      'ETA',
      { ...stage('offers'), ...st({ sort: 'eta' }) },
    ],
    [
      'reason:Cancellation reason:cancel',
      'cancel',
      'Reason',
      st({ reason: 'Plans changed' }),
    ],
    ['chat:Chat with technician', 'details', 'Message'],
    ['arrived:Technician arrived:track', 'onWay', 'Arrive', stage('arrived')],
  ],
  [
    null,
    null,
    [
      'noVisit:No active booking:details',
      'details',
      'Unavailable',
      { blank: true },
    ],
    [
      'trackingDetail:Tracking details:track',
      'track',
      'Details tab',
      st({ trackTab: 'details' }),
    ],
    [
      'workDetail:Completed work:details',
      'arrived',
      'Work done',
      stage('workDone'),
    ],
  ],
);
flow(
  'Payment & review',
  [
    ['completed:Service completed', 'arrived', 'Finish', stage('workDone')],
    ['checkout:Checkout', 'completed', 'Pay', stage('workDone')],
    ['method:Payment method', 'checkout', 'Choose', stage('workDone')],
    ['result:Payment status', 'method', 'Confirm', stage('paid')],
    ['receipt:Receipt', 'result', 'Receipt', stage('paid')],
  ],
  [
    [
      'pastReceipt:Historical receipt:receipt',
      'history',
      'Receipt',
      param({ ref: 'FA-1033' }),
    ],
    ['paymentIssue:Payment issue', 'method', 'Issue', stage('workDone')],
    [
      'cash:Cash payment:method',
      'method',
      'Cash',
      { status: 'workDone', ...st({ moneyMethod: 'cash' }) },
    ],
    ['review:Rate service', 'result', 'Rate', stage('paid')],
    [
      'rating:Feedback entered:review',
      'review',
      'Select stars',
      {
        status: 'paid',
        ...st({ rating: 5, review: 'Prompt and professional.' }),
      },
    ],
  ],
  [
    null,
    null,
    null,
    [
      'shareError:Receipt export error:receipt',
      'receipt',
      'Export error',
      { status: 'paid', ...st({ shareError: true }) },
    ],
    ['thanks:Thank you:home', 'rating', 'Submit', { thanks: true }],
  ],
);
flow(
  'Addresses & preferences',
  [
    ['addresses:Saved addresses', 'profile', 'Addresses'],
    [
      'addAddress:Add address:addresses',
      'addresses',
      'Add',
      param({ form: true }),
    ],
    [
      'editAddress:Edit address:addresses',
      'addresses',
      'Edit',
      param({ form: true, id: 'a1' }),
    ],
    ['permission:Location access', 'settings', 'Location'],
  ],
  [
    [
      'noAddress:No saved addresses:addresses',
      'addresses',
      'Remove all',
      st({ addressList: [] }),
    ],
    ['delete:Account deletion', 'settings', 'Delete'],
    [
      'deleted:Request recorded:delete',
      'delete',
      'Submit',
      st({ deletion: { reason: 'Demo' } }),
    ],
    ['offline:Connection issue', 'home', 'Offline'],
  ],
);
flow(
  'Help & policies',
  [
    ['support:Help & support', 'profile', 'Help'],
    [
      'topic:Booking help:support',
      'support',
      'Topic',
      param({ topic: 'booking' }),
    ],
    [
      'contact:Contact support:support',
      'topic',
      'Contact',
      st({ contact: true }),
    ],
    [
      'sent:Request recorded:support',
      'contact',
      'Send',
      st({ contact: true, supportSent: true }),
    ],
    [
      'helpEmpty:No results:support',
      'support',
      'Search',
      st({ search: 'test xyz' }),
    ],
  ],
  [
    ['privacy:Privacy & terms', 'settings', 'Privacy'],
    [
      'policy:Privacy policy:privacy',
      'privacy',
      'Privacy',
      st({ topic: 'privacy' }),
    ],
    [
      'terms:Terms of service:privacy',
      'privacy',
      'Terms',
      st({ topic: 'terms' }),
    ],
    [
      'cancellation:Cancellation policy:privacy',
      'privacy',
      'Policy',
      st({ topic: 'cancel' }),
    ],
    [
      'payHelp:Payment help:support',
      'paymentIssue',
      'Support',
      param({ topic: 'payments' }),
    ],
  ],
  [
    [
      'safety:Account help:support',
      'support',
      'Safety',
      param({ topic: 'safety' }),
    ],
    [
      'cancelHelp:Cancellation help:support',
      'support',
      'Cancel',
      param({ topic: 'cancel' }),
    ],
  ],
);
role = 't';
const job = (status = 'enRoute') => ({ status, ...param({ id: 'FA-1046' }) });
const order = param({ id: 'FA-1048' });
flow(
  'Technician overview',
  [
    ['home:Dashboard'],
    ['requests:Job requests', 'home', 'Requests'],
    ['jobs:My jobs', 'requests', 'Jobs tab'],
    ['earnings:Earnings', 'jobs', 'Earnings'],
    ['profile:Profile', 'earnings', 'Profile'],
  ],
  [
    ['closedJobs:Closed jobs:home', 'home', 'Closed', st({ filter: 'closed' })],
    [
      'scheduled:Scheduled requests:requests',
      'requests',
      'Scheduled',
      st({ filter: 'scheduled' }),
    ],
    [
      'scheduledJobs:Scheduled jobs:jobs',
      'jobs',
      'Scheduled',
      { scheduled: true, status: 'confirmed', ...st({ filter: 'scheduled' }) },
    ],
    ['pastJobs:Past jobs:jobs', 'jobs', 'Past', st({ filter: 'past' })],
    ['settings:Settings', 'profile', 'Settings'],
  ],
  [
    ['call:Call notice:home', 'home', 'Call', st({ showContact: true })],
    ['notifications:Notifications', 'home', 'Bell'],
    [
      'unread:Unread alerts:notifications',
      'notifications',
      'Unread',
      st({ filter: 'unread' }),
    ],
    [
      'read:All caught up:notifications',
      'unread',
      'Read',
      st({ unread: false, filter: 'unread' }),
    ],
    ['editProfile:Edit profile', 'profile', 'Edit'],
  ],
);
flow(
  'Access & application',
  [
    ['splash:Splash'],
    ['welcome:Welcome', 'splash', 'Launch'],
    ['register:Create account', 'welcome', 'Get started'],
    [
      'specializations:Choose skills',
      'register',
      'Continue',
      param({ application: { name: 'Saad' } }),
    ],
    ['verification:Application pending', 'specializations', 'Submit'],
  ],
  [
    ['dial:Country picker:login', 'login', 'Dial code', st({ expanded: true })],
    ['login:Sign in', 'welcome', 'Sign in'],
    ['recover:Password recovery', 'login', 'Forgot?'],
    [
      'reset:Verification & reset:recover',
      'recover',
      'Send code',
      st({ codeSent: true, phone: '500000000' }),
    ],
    ['arabic:Arabic dashboard:home', 'language', 'Arabic', { ar: true }],
  ],
  [
    [
      'signupDial:Registration codes:register',
      'register',
      'Dial code',
      st({ expanded: true }),
    ],
    [
      'invalid:Sign-in error:login',
      'login',
      'Invalid entry',
      st({ error: 'Enter a valid mobile number.' }),
    ],
    [
      'recoverDial:Recovery codes:recover',
      'recover',
      'Dial code',
      st({ expanded: true }),
    ],
    ['empty:Unavailable', 'requests', 'Empty'],
    ['offline:Connection issue', 'navigation', 'Offline'],
  ],
);
flow(
  'Request & bidding',
  [
    ['request:Request details', 'requests', 'Open', order],
    ['bid:Submit offer', 'request', 'Bid', order],
    ['bids:Pending bids', 'bid', 'Submit', { bid: 'pending' }],
    [
      'accepted:Accepted bids:bids',
      'bids',
      'Accepted',
      { bid: 'accepted', ...st({ filter: 'accepted' }) },
    ],
    [
      'confirmation:Job confirmation',
      'accepted',
      'Review',
      { ...order, bid: 'accepted' },
    ],
  ],
  [
    [
      'scheduledRequest:Scheduled request:request',
      'scheduled',
      'Details',
      param({ id: 'FA-1051' }),
    ],
    ['editBid:Edit offer:bid', 'bids', 'Edit', { ...order, bid: 'pending' }],
    ['noBids:No pending bids:bids', 'bids', 'Empty'],
    [
      'closed:Closed bids:bids',
      'confirmation',
      'Decline',
      { bid: 'closed', ...st({ filter: 'closed' }) },
    ],
    [
      'booked:Booked offer:bids',
      'confirmation',
      'Confirm',
      { bid: 'booked', ...st({ filter: 'closed' }) },
    ],
  ],
  [
    [
      'paused:Offline availability:requests',
      'requests',
      'Pause',
      st({ available: false }),
    ],
    [
      'requestBid:Existing offer:request',
      'editBid',
      'Save',
      { ...order, bid: 'pending' },
    ],
    [
      'unavailable:Missing request:request',
      'request',
      'Expired',
      param({ id: 'old' }),
    ],
    [
      'declined:Offer status:confirmation',
      'confirmation',
      'Closed',
      { ...order, bid: 'closed' },
    ],
  ],
);
flow(
  'Active job & completion',
  [
    ['activeJob:Active job', 'jobs', 'Open job', job()],
    ['status:Confirmed', 'activeJob', 'Status', job('confirmed')],
    ['enRoute:On the way:status', 'status', 'Start trip', job()],
    ['arrived:Arrived:status', 'enRoute', 'Arrive', job('arrived')],
    [
      'working:Work in progress:status',
      'arrived',
      'Start work',
      job('working'),
    ],
  ],
  [
    ['navigation:Navigation', 'activeJob', 'Navigate', job()],
    ['chat:Chat with customer', 'activeJob', 'Chat', job()],
    ['history:Job history', 'pastJobs', 'History', param({ id: 'FA-1033' })],
    [
      'awaitingPayment:Awaiting payment',
      'completion',
      'Submit',
      job('awaitingPayment'),
    ],
    ['completion:Complete service', 'working', 'Complete', job('working')],
  ],
  [
    ['missingJob:Job unavailable:activeJob', 'activeJob', 'Missing'],
    [
      'historyPaid:Payment confirmed:history',
      'paymentComplete',
      'History',
      job('completed'),
    ],
    [
      'cancelled:Cancelled job:history',
      'pastJobs',
      'Cancelled',
      job('cancelled'),
    ],
    [
      'paymentComplete:Payment complete',
      'awaitingPayment',
      'Paid',
      job('completed'),
    ],
    [
      'proofError:Attachment error:completion',
      'completion',
      'Upload error',
      { ...job('working'), ...st({ error: true }) },
    ],
  ],
);
flow(
  'Earnings & payments',
  [
    [
      'month:Monthly earnings:earnings',
      'earnings',
      'Month',
      st({ period: 'This month' }),
    ],
    [
      'total:All earnings:earnings',
      'earnings',
      'All time',
      st({ period: 'All time' }),
    ],
    ['transactions:Transactions', 'earnings', 'View all'],
    [
      'transaction:Transaction details',
      'transactions',
      'View',
      param({ id: 'FA-1033' }),
    ],
  ],
  [
    [
      'cash:Cash transactions:transactions',
      'transactions',
      'Cash',
      param({ method: 'cash' }),
    ],
    [
      'online:Online transactions:transactions',
      'transactions',
      'Online',
      param({ method: 'online' }),
    ],
    [
      'cashDetail:Cash details:transaction',
      'cash',
      'View',
      param({ id: 'FA-1031' }),
    ],
    [
      'paymentIssue:Payment status',
      'awaitingPayment',
      'Issue',
      param({ job: 'FA-1046' }),
    ],
  ],
);
flow(
  'Profile & preferences',
  [
    ['availability:Availability', 'profile', 'Hours'],
    [
      'offlineHours:Unavailable:availability',
      'availability',
      'Pause',
      st({ online: false }),
    ],
    ['ratings:Ratings & reviews', 'profile', 'Ratings'],
    ['skills:Edit skills:specializations', 'profile', 'Skills'],
  ],
  [
    ['language:Language', 'settings', 'Language'],
    ['permission:Location access', 'settings', 'Location'],
    ['privacy:Privacy & terms', 'settings', 'Privacy'],
    ['delete:Account deletion', 'settings', 'Delete'],
    [
      'deletion:Request recorded:delete',
      'delete',
      'Submit',
      st({ deletion: true }),
    ],
  ],
);
flow(
  'Support tickets',
  [
    ['tickets:Open tickets', 'profile', 'Support'],
    ['createTicket:Create ticket', 'tickets', 'Create'],
    ['ticket:Ticket conversation', 'tickets', 'View', param({ id: 'FA-T012' })],
    [
      'linked:Report job issue:createTicket',
      'transaction',
      'Report',
      param({ job: 'FA-1033' }),
    ],
  ],
  [
    [
      'resolved:Resolved tickets:tickets',
      'tickets',
      'Resolved',
      st({ filter: 'resolved' }),
    ],
    [
      'closedTicket:Resolved ticket:ticket',
      'resolved',
      'View',
      param({ id: 'FA-T008' }),
    ],
    [
      'error:Attachment error:createTicket',
      'createTicket',
      'Upload error',
      st({ failed: true }),
    ],
    ['noTickets:No tickets:tickets', 'tickets', 'Empty', st({ tickets: [] })],
  ],
);
function extra(id, title, route, parent, label, options, source = parent) {
  const board = boards.find((b) => b.nodes.some((n) => n.id === 't-' + parent));
  const y =
    1 +
    Math.max(
      ...board.nodes.map((n) => n.y).filter((_, i) => !board.nodes[i].extra),
    );
  const x = board.nodes.filter((n) => n.extra).length;
  board.nodes.push({
    id: 't-' + id,
    title,
    role: 't',
    route,
    x,
    y,
    extra: true,
    from: 't-' + source,
    label,
    ...options,
  });
}
extra(
  'workPhoto',
  'Completion photo',
  'completion',
  'completion',
  'Add photo',
  { ...job('working'), evidence: true },
);
extra(
  'ticketPhoto',
  'Ticket attachment',
  'createTicket',
  'createTicket',
  'Add photo',
  { evidence: true },
);
extra(
  'missingTicket',
  'Ticket unavailable',
  'ticket',
  'ticket',
  'Missing',
  param({ id: 'old' }),
);
extra(
  'paymentMissing',
  'Payment unavailable',
  'paymentComplete',
  'paymentComplete',
  'No record',
  job('awaitingPayment'),
);
extra(
  'missingTransaction',
  'Transaction unavailable',
  'transaction',
  'transaction',
  'Missing',
  param({ id: 'old' }),
);
extra(
  'keyDetail',
  'Key duplication payment',
  'transaction',
  'online',
  'FA-1027',
  param({ id: 'FA-1027' }),
);
extra(
  'safeDetail',
  'Safe opening payment',
  'transaction',
  'online',
  'FA-1004',
  param({ id: 'FA-1004' }),
);
extra(
  'keyRequest',
  'Key duplication request',
  'request',
  'request',
  'FA-1054',
  param({ id: 'FA-1054' }),
  'requests',
);
extra(
  'noAccepted',
  'No accepted bids',
  'bids',
  'accepted',
  'Empty',
  st({ filter: 'accepted' }),
);
extra(
  'noClosed',
  'No closed bids',
  'bids',
  'closed',
  'Empty',
  st({ filter: 'closed' }),
);
extra(
  'noScheduled',
  'No scheduled jobs',
  'jobs',
  'scheduledJobs',
  'Empty',
  st({ filter: 'scheduled' }),
);
extra(
  'noActive',
  'No active jobs',
  'jobs',
  'jobs',
  'Empty',
  stage('completed'),
);
extra(
  'cashReport',
  'Cash payment issue',
  'createTicket',
  'linked',
  'FA-1031',
  param({ job: 'FA-1031' }),
  'cashDetail',
);
extra(
  'keyReport',
  'Key payment issue',
  'createTicket',
  'linked',
  'FA-1027',
  param({ job: 'FA-1027' }),
  'keyDetail',
);
extra(
  'safeReport',
  'Safe payment issue',
  'createTicket',
  'linked',
  'FA-1004',
  param({ job: 'FA-1004' }),
  'safeDetail',
);
extra(
  'jobReport',
  'Active job issue',
  'createTicket',
  'linked',
  'FA-1046',
  param({ job: 'FA-1046' }),
  'status',
);
module.exports = boards;
