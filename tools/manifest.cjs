const fs = require('fs');
const boards = require('./flows.cjs');
// Cross-flow actions and alternate exits that are not the primary wire.
const links = {
  'c-login': 'home',
  'c-verify': 'home',
  'c-recovered': 'home',
  'c-register': 'verify',
  'c-home': 'services bookings profile addresses',
  'c-profile': 'support privacy welcome',
  'c-service': 'type',
  'c-pickLater': 'auto',
  'c-type': 'later',
  'c-location': 'request',
  'c-later': 'location',
  'c-regular': 'finding',
  'c-scheduledSummary': 'finding schedule',
  'c-summary': 'type location request vehicle',
  'c-calendar': 'scheduledSummary',
  'c-offers': 'cancel',
  'c-technician': 'await',
  'c-empty': 'finding',
  'c-reason': 'cancelled',
  'c-track': 'chat cancel',
  'c-details': 'cancel',
  'c-onWay': 'details chat',
  'c-arrived': 'details chat',
  'c-bookings': 'track',
  'c-history': 'home',
  'c-completed': 'topic',
  'c-workDetail': 'completed',
  'c-method': 'paymentIssue',
  'c-cash': 'result',
  'c-paymentIssue': 'method',
  'c-receipt': 'review',
  'c-thanks': 'home',
  'c-settings': 'language',
  'c-safety': 'contact',
  'c-payHelp': 'contact',
  'c-cancelHelp': 'contact',
  'c-support': 'contact',
  'c-permission': 'settings',
  't-verification': 'home tickets',
  't-login': 'home',
  't-reset': 'login',
  't-home': 'jobs bids availability activeJob chat profile earnings',
  't-notifications': 'request',
  't-profile': 'welcome',
  't-confirmation': 'jobs requests activeJob',
  't-requestBid': 'editBid',
  't-scheduledRequest': 'bid',
  't-keyRequest': 'bid',
  't-activeJob': 'enRoute',
  't-jobReport': 'ticket',
  't-working': 'completion',
  't-jobs': 'activeJob',
  't-pastJobs': 'historyPaid',
  't-paymentComplete': 'home',
  't-createTicket': 'ticket',
  't-linked': 'ticket',
  't-requests': 'bids keyRequest',
  't-scheduled': 'bids',
  't-paused': 'bids scheduled',
  't-earnings': 'cash online transaction cashDetail',
  't-month': 'cash online transactions transaction cashDetail keyDetail',
  't-total': 'cash online transactions transaction cashDetail keyDetail',
  't-transactions': 'cashDetail keyDetail safeDetail',
  't-online': 'transaction',
  't-cashDetail': 'cashReport',
  't-keyDetail': 'keyReport',
  't-safeDetail': 'safeReport',
  't-cashReport': 'ticket',
  't-keyReport': 'ticket',
  't-safeReport': 'ticket',
  't-transaction': 'linked',
  't-paymentIssue': 'jobReport',
  't-history': 'transaction',
  't-availability': 'home',
  't-navigation': 'offline',
  't-bids': 'confirmation',
  't-specializations': 'verification',
  't-closedJobs': 'history',
};
for (const id of [
  'home',
  'auto',
  'smart',
  'remote',
  'key',
  'supply',
  'security',
  'safe',
  'rekey',
]) {
  if (id !== 'home') links['c-' + id] = 'location';
}
const maps = new Set(
  'c-finding c-workDetail c-pin c-details c-track t-requestBid t-request t-scheduledRequest t-keyRequest c-onWay c-onboardingLocation t-navigation t-activeJob c-collapsed c-arrived c-addressMissing c-mapError c-location'.split(
    ' ',
  ),
);
const data = boards.map(({ role, title, nodes }) => ({
  role,
  title,
  nodes: nodes.map(({ id, route, title, x, y, from, label }) => ({
    id,
    route,
    title,
    x,
    y,
    from,
    label,
    map: maps.has(id),
    more: (links[id] || '')
      .split(' ')
      .filter(Boolean)
      .map((k) => role + '-' + k),
  })),
}));
const all = data.flatMap((b) => b.nodes);
for (const b of data) {
  if (new Set(b.nodes.map((n) => n.x + '-' + n.y)).size !== b.nodes.length)
    throw Error('Duplicate location in ' + b.title);
  for (const n of b.nodes)
    for (const ref of [n.from, ...n.more].filter(Boolean))
      if (!all.some((t) => t.id === ref)) throw Error('Missing link ' + ref);
}
fs.writeFileSync('app/atlas.json', JSON.stringify(data, null, 2) + '\n');
console.log(
  data.length +
    ' flows, ' +
    all.length +
    ' frames, ' +
    new Set(all.map((n) => n.id[0] + n.route)).size +
    ' routes',
);
