import React from 'react';
import { createRoot } from 'react-dom/client';
import Customer from '../../faniaqfal-wireframe-source/apps/customer/src/shell/App';
import Technician from '../../faniaqfal-wireframe-source/apps/technician/src/shell/App';
import { routes as customer } from '../../faniaqfal-wireframe-source/apps/customer/src/navigation/routes';
import { routes as technician } from '../../faniaqfal-wireframe-source/apps/technician/src/navigation/routes';
import { sampleOffers } from '../../faniaqfal-wireframe-source/apps/customer/src/features/offers/demoOffers';
import { initialWork } from '../../faniaqfal-wireframe-source/apps/technician/src/features/marketplace/demoData';
window.routes = { c: Object.keys(customer), t: Object.keys(technician) };
const root = createRoot(document.getElementById('root'));
window.draw = (item, dark) => {
  const { id, role, route, params = {}, state = {}, status } = item;
  const draft = {
    serviceId: 'auto',
    type: 'now',
    address: 'Main entrance, Al Olaya, Riyadh',
    instructions: 'Near the main entrance',
    details: 'Keys locked inside the car.',
    make: 'Toyota',
    model: 'Camry',
    color: 'White',
    plate: '',
    photos: [],
    day: '',
    time: '',
    pin: { latitude: 24.698, longitude: 46.683 },
    ...item.draft,
  };
  if (item.photo)
    draft.photos = [
      require('../../faniaqfal-wireframe-source/apps/customer/assets/customer/photo-auto.png'),
    ];
  const booking = {
    ...draft,
    ref: 'FA-1048',
    createdAt: Date.now(),
    status: status || 'confirmed',
    offers: sampleOffers,
    offer: sampleOffers[0],
    method: 'online',
    messages: [
      { role: 'customer', text: 'I am at the main entrance.' },
      { role: 'technician', text: 'Thank you. I will be there shortly.' },
    ],
  };
  if (item.noOffers) booking.offers = [];
  if (item.later) booking.type = 'later';
  const history = [
    {
      ...booking,
      ref: 'FA-1033',
      status: 'paid',
      rating: 5,
      review: 'Quick and professional.',
    },
    {
      ...booking,
      ref: 'FA-1041',
      status: 'cancelled',
      cancellationReason: 'Plans changed',
    },
  ];
  const bid = {
    id: 'FA-1048',
    service: 100,
    travel: 20,
    total: 120,
    eta: 12,
    status: item.bid || 'pending',
  };
  const job = {
    ...initialWork.jobs[0],
    scheduled: !!item.scheduled,
    appointment: '10:00',
    status: status || 'enRoute',
    summary:
      status === 'completed' || status === 'awaitingPayment'
        ? 'Restored access and checked the lock.'
        : undefined,
    payment: status === 'completed' ? { amount: 120, mode: 'demo' } : null,
  };
  const work = {
    ...initialWork,
    bids: item.bid ? [bid] : [],
    jobs: [job, initialWork.jobs[1]],
  };
  window.cfg = {
    dark,
    mapError: item.mapError,
    route,
    params,
    thanks: item.thanks,
    state: {
      stack: [{ name: route, params }],
      darkMode: dark,
      rtl: !!item.ar,
      tab: route === 'bookings' ? params.filter || 'active' : route,
      work,
      history: item.blank ? [] : history,
      booking:
        item.blank ||
        (!status &&
          [
            'splash',
            'welcome',
            'home',
            'services',
            'service',
            'profile',
            'bookings',
          ].includes(route))
          ? null
          : booking,
      draft,
      ...state,
    },
  };
  const App = role === 'c' ? Customer : Technician;
  if (item.evidence)
    window.cfg.state.evidence = require('../../faniaqfal-wireframe-source/apps/technician/assets/brand/field-work.jpg');
  root.render(<App key={id + dark} />);
};
