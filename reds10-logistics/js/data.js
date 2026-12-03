/* Reds10 Logistics Intelligence — demonstration seed data.
 * ALL DATA IS FICTIONAL. Dates are generated relative to the day the demo is (re)seeded
 * so that the four-week lookahead is always current. No real MOD, personnel or site data. */
'use strict';

const DATA_VERSION = 4;

function buildSeed(T) {
  const d = n => U.add(T, n);
  const dow = U.dow(T);
  const M = ((8 - dow) % 7) || 7;      // offset to next Monday
  const W0 = -((dow + 6) % 7);          // offset to Monday of this week
  const m = n => d(M + n);              // relative to next Monday

  const subcontractors = [
    { id: 'S01', name: 'Apteriors', trade: 'Internal fit-out & partitions', contact: 'Daniel Price', email: 'd.price@apteriors.example', phone: '023 9200 1101', works: 'Partitions, doors & internal fit-out – Block A', operatives: 5 },
    { id: 'S02', name: 'Solent Floorcraft Ltd', trade: 'Flooring', contact: 'Karen Whitlock', email: 'karen.w@solentfloorcraft.example', phone: '023 9200 1102', works: 'Carpet & vinyl installation – Levels 1–3', operatives: 6 },
    { id: 'S03', name: 'Brightline Electrical Services', trade: 'Electrical', contact: 'Marcus Hale', email: 'm.hale@brightline-elec.example', phone: '023 9200 1103', works: 'Electrical second fix – Block A', operatives: 10 },
    { id: 'S04', name: 'Meridian Mechanical Ltd', trade: 'Mechanical', contact: 'Priya Natarajan', email: 'p.natarajan@meridianmech.example', phone: '023 9200 1104', works: 'Mechanical installations & second fix', operatives: 6 },
    { id: 'S05', name: 'Haven Office Interiors', trade: 'Furniture installation', contact: 'Tom Ellery', email: 'tom@havenoffice.example', phone: '023 9200 1105', works: 'Loose & fitted furniture installation – Level 1', operatives: 4 },
    { id: 'S06', name: 'GreenCycle Waste Management', trade: 'Waste management', contact: 'Sophie Lang', email: 'bookings@greencycle.example', phone: '023 9200 1106', works: 'Skip hire, exchanges & waste segregation', operatives: 1 },
    { id: 'S07', name: 'Coastline Decorators', trade: 'Decorating', contact: 'Gary Fenwick', email: 'gary@coastlinedecorators.example', phone: '023 9200 1107', works: 'Decorating – Levels 1–2', operatives: 4 },
    { id: 'S08', name: 'Portsdown Civils & Groundworks', trade: 'Groundworks', contact: 'Lee Barratt', email: 'l.barratt@portsdowncivils.example', phone: '023 9200 1108', works: 'External groundworks, drainage & car park', operatives: 5 },
    { id: 'S09', name: 'Wildmeadow Landscapes', trade: 'Landscaping', contact: 'Hannah Osei', email: 'hannah@wildmeadow.example', phone: '023 9200 1109', works: 'Soft landscaping & planting', operatives: 4 },
    { id: 'S10', name: 'Keystone Finishing Services', trade: 'Snagging & finishing', contact: 'Rob Mendes', email: 'rob@keystonefinishing.example', phone: '023 9200 1110', works: 'Final snagging & remedials – Level 1', operatives: 2 },
    { id: 'S11', name: 'Vertex Ceilings Ltd', trade: 'Suspended ceilings', contact: 'Chloe Barnes', email: 'c.barnes@vertexceilings.example', phone: '023 9200 1111', works: 'Suspended ceilings – Level 3', operatives: 3 },
    { id: 'S12', name: 'Fireguard Protection Systems', trade: 'Fire stopping', contact: 'Imran Shah', email: 'imran@fireguardps.example', phone: '023 9200 1112', works: 'Fire stopping – risers', operatives: 2 },
  ].map(s => Object.assign({ notes: '', manualActions: [] }, s));

  const activities = [
    { id: 'A01', name: 'Electrical second fix – Block A L1–2', subId: 'S03', start: d(W0), end: m(4), area: 'Block A – Levels 1–2', progress: 55, logistics: ['Luminaires & accessories delivery', 'Secure container storage', '6 operatives on site'], materials: [] },
    { id: 'A02', name: 'Electrical second fix – Block A L3', subId: 'S03', start: m(2), end: m(15), area: 'Block A – Level 3', progress: 0, logistics: ['4 new operatives – inductions', 'Guardroom access for new starters', 'Cable drum delivery'], materials: ['Cable & containment'] },
    { id: 'A03', name: 'Mechanical installations – plant room', subId: 'S04', start: d(W0), end: m(4), area: 'Plant room & risers', progress: 60, logistics: ['AHU delivery – telehandler & banksman', 'Exclusion zone during lift'], materials: [] },
    { id: 'A04', name: 'Mechanical second fix – Block A', subId: 'S04', start: m(7), end: m(18), area: 'Block A – all levels', progress: 0, logistics: ['Pipework & fittings delivery', 'Hot works permits'], materials: ['Pipework & fittings'] },
    { id: 'A05', name: 'Partitions & internal fit-out', subId: 'S01', start: m(0), end: m(11), area: 'Block A – Level 2', progress: 0, logistics: ['Partition panel delivery – forklift', 'Laydown Area B', '5 operatives – access approval'], materials: [] },
    { id: 'A06', name: 'Carpet installation – Level 1', subId: 'S02', start: m(1), end: m(9), area: 'Block A – Level 1', progress: 0, logistics: ['Carpet tile delivery', 'Flooring store L1', '6 operatives – workforce details'], materials: [] },
    { id: 'A07', name: 'Carpet installation – Levels 2–3', subId: 'S02', start: m(10), end: m(18), area: 'Block A – Levels 2–3', progress: 0, logistics: ['Second carpet delivery', 'Hoist booking'], materials: [] },
    { id: 'A08', name: 'Decorating – Levels 1–2', subId: 'S07', start: d(-1), end: m(3), area: 'Block A – Levels 1–2', progress: 25, logistics: ['Paint & sundries deliveries (van)', 'Ventilation in occupied areas'], materials: [] },
    { id: 'A09', name: 'Furniture installation – Level 1', subId: 'S05', start: m(3), end: m(8), area: 'Block A – Level 1', progress: 0, logistics: ['Articulated lorry delivery', 'Forklift & 4 unloading operatives', 'Escort from main gate'], materials: [] },
    { id: 'A10', name: 'External groundworks – car park & drainage', subId: 'S08', start: d(W0), end: m(6), area: 'External – car park', progress: 50, logistics: ['Aggregate tipper deliveries', 'Traffic management – gate 2 (fictional)'], materials: [] },
    { id: 'A11', name: 'Landscaping – soft landscaping & planting', subId: 'S09', start: m(11), end: m(20), area: 'External – courtyard', progress: 0, logistics: ['Topsoil & plant deliveries', 'Laydown Area A allocation', '4 operatives – access'], materials: ['Topsoil & plants'] },
    { id: 'A12', name: 'Final snagging – Level 1', subId: 'S10', start: m(12), end: m(19), area: 'Block A – Level 1', progress: 0, logistics: ['2 operatives – access', 'Snag list issue'], materials: [] },
    { id: 'A13', name: 'Suspended ceilings – Level 3', subId: 'S11', start: m(4), end: m(13), area: 'Block A – Level 3', progress: 0, logistics: ['Ceiling grid & tile delivery', 'Mobile towers'], materials: [] },
    { id: 'A14', name: 'Fire stopping – risers', subId: 'S12', start: m(7), end: m(11), area: 'Risers – all levels', progress: 0, logistics: ['Fire stopping materials (van)', 'Permit to work'], materials: [] },
    { id: 'A15', name: 'Waste management – skip exchanges', subId: 'S06', start: d(W0), end: d(W0 + 27), area: 'Site compound', progress: 0, logistics: ['Skip exchanges as scheduled', 'Segregated waste streams'], materials: [] },
  ];

  let pid = 0;
  const P = (name, subId, trade, firstDay, access, induction, cscs, expiry, idSubmitted) => ({
    id: 'P' + String(++pid).padStart(3, '0'), name, subId, trade, firstDay, access, induction,
    cscs, expiry: expiry || '', idSubmitted: idSubmitted !== undefined ? idSubmitted : access !== 'Not submitted', notes: '',
  });
  const exp = d(150);
  const personnel = [
    P('James Whitaker', 'S01', 'Supervisor', d(-20), 'Approved', 'Completed', 'Valid', exp),
    P('Ollie Brennan', 'S01', 'Partition fixer', d(-20), 'Approved', 'Completed', 'Valid', exp),
    P('Sean McCarthy', 'S01', 'Partition fixer', d(-6), 'Approved', 'Completed', 'Valid', exp),
    P('Tomasz Nowak', 'S01', 'Dryliner', m(0), 'Awaiting confirmation', 'Booked', 'Valid', ''),
    P('Callum Reid', 'S01', 'Dryliner', m(0), 'Awaiting confirmation', 'Booked', 'Valid', ''),

    P('Darren Cole', 'S03', 'Electrical supervisor', d(-40), 'Approved', 'Completed', 'Valid', exp),
    P('Aaron Pike', 'S03', 'Electrician (JIB)', d(-40), 'Approved', 'Completed', 'Valid', exp),
    P('Lewis Grant', 'S03', 'Electrician (JIB)', d(-33), 'Approved', 'Completed', 'Valid', exp),
    P('Ryan Douglas', 'S03', 'Electrician (JIB)', d(-33), 'Approved', 'Completed', 'Valid', d(9)),
    P('Kieran Walsh', 'S03', 'Electrical improver', d(-26), 'Approved', 'Completed', 'Valid', exp),
    P('Ben Fairley', 'S03', 'Electrical mate', d(-26), 'Approved', 'Completed', 'Valid', exp),
    P('Jordan Hayes', 'S03', 'Electrician (JIB)', m(2), 'Approved', 'Not booked', 'Valid', exp),
    P('Mohammed Akhtar', 'S03', 'Electrician (JIB)', m(2), 'Approved', 'Not booked', 'Valid', exp),
    P('Connor Blake', 'S03', 'Electrical improver', m(2), 'Awaiting confirmation', 'Not booked', 'Valid', ''),
    P('Liam Foster', 'S03', 'Electrical mate', m(2), 'Not submitted', 'Not booked', 'Pending', ''),

    P('Andrew Kemp', 'S04', 'Mechanical supervisor', d(-45), 'Approved', 'Completed', 'Valid', exp),
    P('Stuart Lowe', 'S04', 'Pipefitter', d(-45), 'Approved', 'Completed', 'Valid', exp),
    P('Neil Garside', 'S04', 'Pipefitter', d(-38), 'Approved', 'Completed', 'Valid', m(5)),
    P('Paul Ingram', 'S04', 'Ductwork fitter', d(-31), 'Approved', 'Completed', 'Valid', exp),
    P('Matt Rowley', 'S04', 'Ductwork fitter', d(-31), 'Approved', 'Completed', 'Valid', exp),
    P('Ethan Sharp', 'S04', 'Mechanical mate', m(7), 'Expired', 'Completed', 'Valid', d(-4)),

    P('Tom Ellery', 'S05', 'Installation manager', m(3), 'Approved', 'Booked', 'Valid', exp),
    P('Gemma Platt', 'S05', 'Furniture installer', m(3), 'Approved', 'Booked', 'Valid', exp),
    P('Jake Morrow', 'S05', 'Furniture installer', m(3), 'Not submitted', 'Not booked', 'Valid', ''),
    P('Dylan Shaw', 'S05', 'Furniture installer', m(3), 'Not submitted', 'Not booked', 'N/A', ''),

    P('Martin Cox', 'S06', 'Skip lorry driver', d(-60), 'Approved', 'Completed', 'Valid', exp),

    P('Gary Fenwick', 'S07', 'Decorator (foreman)', d(-1), 'Approved', 'Completed', 'Valid', exp),
    P('Shane Doyle', 'S07', 'Decorator', d(-1), 'Approved', 'Completed', 'Valid', exp),
    P('Kelly Ward', 'S07', 'Decorator', d(-1), 'Approved', 'Completed', 'Valid', exp),
    P('Ross Tierney', 'S07', 'Decorator', d(-1), 'Approved', 'Completed', 'Valid', exp),

    P('Lee Barratt', 'S08', 'Groundworks foreman', d(-50), 'Approved', 'Completed', 'Valid', exp),
    P('Craig Hollis', 'S08', 'Plant operator', d(-50), 'Approved', 'Completed', 'Valid', exp),
    P('Wayne Pritchard', 'S08', 'Groundworker', d(-43), 'Approved', 'Completed', 'Expired', exp),
    P('Josh Kirby', 'S08', 'Groundworker', d(-43), 'Approved', 'Completed', 'Valid', exp),
    P('Adam Novak', 'S08', 'Groundworker', d(1), 'Rejected', 'Not booked', 'Valid', ''),

    P('Freya Collins', 'S11', 'Ceiling fixer', m(4), 'Not submitted', 'Not booked', 'Valid', ''),
    P('Harry Bishop', 'S11', 'Ceiling fixer', m(4), 'Not submitted', 'Not booked', 'Valid', ''),
    P('Nathan Price', 'S11', 'Ceiling fixer', m(4), 'Awaiting confirmation', 'Not booked', 'Valid', ''),

    P('Imran Shah', 'S12', 'Fire stopping supervisor', m(7), 'Awaiting confirmation', 'Not booked', 'Valid', ''),
    P('Luke Adeyemi', 'S12', 'Fire stopping operative', m(7), 'Awaiting confirmation', 'Not booked', 'Valid', ''),
  ];

  const areas = [
    { id: 'LA1', name: 'Laydown Area A – North compound', type: 'Laydown', capacity: 400, base: 210, notes: 'Hardstanding. Aggregates & external materials.' },
    { id: 'LA2', name: 'Laydown Area B – East hardstanding', type: 'Laydown', capacity: 250, base: 150, notes: 'Covered racking for boards & panels.' },
    { id: 'ST1', name: 'Secure container store 1', type: 'Storage', capacity: 30, base: 18, notes: 'Lockable 20ft container – electrical stock.' },
    { id: 'ST2', name: 'Furniture holding area – L1 Zone 2', type: 'Storage', capacity: 120, base: 20, notes: 'Protected floor; keep fire route clear.' },
    { id: 'ST3', name: 'Flooring store – L1 corridor', type: 'Storage', capacity: 60, base: 35, notes: 'Acclimatisation store for carpet tiles (24h).' },
    { id: 'PR1', name: 'Plant room – direct install', type: 'Direct to workface', capacity: 999, base: 0, notes: 'No storage – lift direct into position.' },
  ];

  const equipment = [
    { id: 'FL1', type: 'Forklift', name: 'Forklift 2.5t (industrial)', status: 'Available', operator: 'Reds10 logistics team', notes: 'LOLER valid' },
    { id: 'FL2', type: 'Forklift', name: 'Rough-terrain forklift 3t', status: 'In service', operator: '—', notes: `Back in use ${U.fmt(m(2))}` },
    { id: 'TH1', type: 'Telehandler', name: 'Telehandler 9.5m / 3.5t', status: 'Available', operator: 'C. Hollis (CPCS A17)', notes: 'Shared with groundworks' },
    { id: 'TH2', type: 'Telehandler', name: 'Telehandler 14m / 4t', status: 'On hire request', operator: '—', notes: `Hire requested from ${U.fmt(m(10))} for landscaping` },
    { id: 'PT1', type: 'Pallet truck', name: 'Pallet trucks ×3', status: 'Available', operator: 'Any trained operative', notes: '' },
  ];

  let did = 0;
  const D = o => Object.assign({
    id: 'DEL-' + String(++did).padStart(3, '0'), escort: false, internalApproved: false, unloadConfirmed: false,
    notes: '', footprint: 0, requiredDate: '', activityId: '', bookedOn: d(-5),
  }, o);
  const deliveries = [
    D({ subId: 'S03', label: 'Luminaire delivery', supplier: 'Wessex Electrical Wholesale', date: d(1), time: '09:00', materials: 'Luminaires, switches & accessories (14 pallets)', vehicle: 'Rigid 7.5t', reg: 'WX21 KLM', guardroom: 'Booked', unloading: 'Pallet truck', equipmentId: 'PT1', unloadBy: 'Brightline operatives (2)', unloadConfirmed: true, storage: 'ST1', footprint: 8, status: 'Confirmed', internalApproved: true, requiredDate: d(2), activityId: 'A01', bookedOn: d(-8) }),
    D({ subId: 'S01', label: 'Partition panel delivery', supplier: 'Panelform Systems', date: m(0), time: '08:30', materials: 'Partition panels, studs & track', vehicle: 'Rigid 18t', reg: 'GN70 PFS', guardroom: 'Requested', unloading: 'Forklift', equipmentId: 'FL1', unloadBy: 'Reds10 logistics team', unloadConfirmed: true, storage: 'LA2', footprint: 30, status: 'Awaiting confirmation', internalApproved: true, requiredDate: m(1), activityId: 'A05', bookedOn: d(-3) }),
    D({ subId: 'S02', label: 'Carpet tile delivery', supplier: 'Northgate Flooring Supplies', date: m(1), time: '08:45', materials: 'Carpet tiles (1,150m²) & adhesive', vehicle: 'Rigid 18t', reg: 'TBC', guardroom: 'Not booked', unloading: 'Manual', equipmentId: 'PT1', unloadBy: '', storage: 'ST3', footprint: 40, status: 'Proposed', requiredDate: m(1), activityId: 'A06', bookedOn: d(-1) }),
    D({ subId: 'S04', label: 'AHU delivery', supplier: 'Climatech Distribution', date: m(1), time: '09:00', materials: 'Air handling units ×2 & attenuators', vehicle: 'Rigid 26t (HIAB)', reg: 'CT19 AHU', guardroom: 'Booked', unloading: 'Telehandler', equipmentId: 'TH1', unloadBy: 'Meridian supervisor + Reds10 banksman', unloadConfirmed: true, storage: 'PR1', footprint: 0, status: 'Confirmed', internalApproved: true, requiredDate: m(1), activityId: 'A03', bookedOn: d(-10) }),
    D({ subId: 'S05', label: 'Furniture delivery', supplier: 'Ergonomic Furniture Group', date: m(3), time: '07:30', materials: 'Desks, storage & seating – Level 1 (26 cages)', vehicle: 'Articulated (16.5m)', reg: 'TBC', guardroom: 'Requested', unloading: 'Forklift', equipmentId: 'FL1', unloadBy: '', escort: true, storage: 'ST2', footprint: 90, status: 'Awaiting confirmation', requiredDate: m(3), activityId: 'A09', bookedOn: d(-2), notes: 'Supplier confirms 16.5m trailer. Tail-lift not available.' }),
    D({ subId: 'S08', label: 'Aggregate delivery', supplier: 'Solent Aggregates', date: d(1), time: '07:30', materials: 'Type 1 sub-base (20t)', vehicle: 'Tipper 26t', reg: 'SA68 AGG', guardroom: 'Booked', unloading: 'Tipped', equipmentId: '', unloadBy: 'Portsdown banksman', unloadConfirmed: true, storage: 'LA1', footprint: 25, status: 'Confirmed', internalApproved: true, requiredDate: d(1), activityId: 'A10', bookedOn: d(-7) }),
    D({ subId: 'S07', label: 'Paint & sundries', supplier: 'Trade Paint Direct', date: d(0), time: '13:00', materials: 'Emulsion, mist coat & sundries', vehicle: 'Van (3.5t)', reg: 'TP22 DEC', guardroom: 'Booked', unloading: 'Manual', equipmentId: '', unloadBy: 'Coastline operatives', unloadConfirmed: true, storage: 'LA2', footprint: 4, status: 'Arrived', internalApproved: true, requiredDate: d(0), activityId: 'A08', bookedOn: d(-4) }),
    D({ subId: 'S11', label: 'Ceiling grid delivery', supplier: 'Gridline Ceiling Distribution', date: d(1), time: '14:00', materials: 'Ceiling grid & tiles – Level 3', vehicle: 'Rigid 18t', reg: 'TBC', guardroom: 'Not booked', unloading: 'Forklift', equipmentId: 'FL1', unloadBy: '', storage: 'LA2', footprint: 35, status: 'Proposed', requiredDate: m(4), activityId: 'A13', bookedOn: d(0) }),
    D({ subId: 'S09', label: 'Topsoil & plant delivery', supplier: 'Hampshire Landscape Supplies', date: m(11), time: '08:00', materials: 'Topsoil (40t) & specimen planting', vehicle: 'Tipper 26t', reg: 'TBC', guardroom: 'Not booked', unloading: 'Tipped', equipmentId: '', unloadBy: '', storage: 'LA1', footprint: 60, status: 'Proposed', requiredDate: m(11), activityId: 'A11', bookedOn: d(0) }),
    D({ subId: 'S12', label: 'Fire stopping materials', supplier: 'Firestop Supplies UK', date: m(6), time: '11:00', materials: 'Intumescent sealant, batts & collars', vehicle: 'Van (3.5t)', reg: 'TBC', guardroom: 'Not booked', unloading: 'Manual', equipmentId: '', unloadBy: 'Fireguard operatives', unloadConfirmed: true, storage: 'ST1', footprint: 3, status: 'Proposed', requiredDate: m(7), activityId: 'A14', bookedOn: d(0) }),
    D({ subId: 'S04', label: 'Pipework delivery', supplier: 'Climatech Distribution', date: m(7), time: '10:00', materials: 'Copper pipework & fittings', vehicle: 'Rigid 7.5t', reg: 'TBC', guardroom: 'Not booked', unloading: 'Forklift', equipmentId: 'FL1', unloadBy: 'Reds10 logistics team', unloadConfirmed: true, storage: 'LA2', footprint: 12, status: 'Proposed', internalApproved: true, requiredDate: m(7), activityId: 'A04', bookedOn: d(-1) }),
    D({ subId: 'S02', label: 'Carpet delivery (L2–3)', supplier: 'Northgate Flooring Supplies', date: m(9), time: '08:30', materials: 'Carpet tiles (2,100m²)', vehicle: 'Rigid 18t', reg: 'TBC', guardroom: 'Not booked', unloading: 'Manual', equipmentId: 'PT1', unloadBy: '', storage: 'ST3', footprint: 40, status: 'Proposed', requiredDate: m(10), activityId: 'A07', bookedOn: d(0) }),
    D({ subId: 'S03', label: 'Cable drum delivery', supplier: 'Wessex Electrical Wholesale', date: d(-2), time: '10:30', materials: 'Cable drums ×6', vehicle: 'Rigid 18t (HIAB)', reg: 'WX19 CBL', guardroom: 'Booked', unloading: 'Telehandler', equipmentId: 'TH1', unloadBy: 'Reds10 banksman', unloadConfirmed: true, storage: 'LA1', footprint: 0, status: 'Completed', internalApproved: true, requiredDate: d(-1), activityId: 'A01', bookedOn: d(-9) }),
    D({ subId: 'S08', label: 'Drainage pipe delivery', supplier: 'Southern Drainage Supplies', date: d(-3), time: '08:00', materials: 'Twin-wall drainage pipe', vehicle: 'Rigid 26t', reg: 'SD20 PIP', guardroom: 'Not booked', unloading: 'Telehandler', equipmentId: 'TH1', unloadBy: 'Portsdown banksman', unloadConfirmed: true, storage: 'LA1', footprint: 0, status: 'Failed delivery', internalApproved: false, requiredDate: d(-3), activityId: 'A10', bookedOn: d(-3), notes: 'Vehicle arrived without guardroom booking – turned away. Re-delivery cost £380; 6 labour hours lost.' }),
    D({ subId: 'S07', label: 'Decorating materials', supplier: 'Trade Paint Direct', date: d(-4), time: '11:00', materials: 'Paint & sundries', vehicle: 'Van (3.5t)', reg: 'TP22 DEC', guardroom: 'Booked', unloading: 'Manual', equipmentId: '', unloadBy: 'Coastline operatives', unloadConfirmed: true, storage: 'LA2', footprint: 0, status: 'Completed', internalApproved: true, requiredDate: d(-1), activityId: 'A08', bookedOn: d(-8) }),
    D({ subId: 'S04', label: 'Ductwork delivery', supplier: 'Climatech Distribution', date: d(2), time: '10:00', materials: 'Ductwork sections', vehicle: 'Rigid 7.5t', reg: 'CT19 DCT', guardroom: 'Booked', unloading: 'Manual', equipmentId: '', unloadBy: 'Meridian operatives', unloadConfirmed: true, storage: 'LA2', footprint: 0, status: 'Cancelled', internalApproved: true, requiredDate: d(3), activityId: 'A03', bookedOn: d(-6), notes: 'Cancelled by supplier – combined with pipework delivery.' }),
  ];

  const skips = [
    { id: 'SK1', type: '8yd mixed waste', location: 'Site compound – bay 1', service: 'Exchange', due: m(1), booked: false, fill: 90 },
    { id: 'SK2', type: '12yd plasterboard (segregated)', location: 'Block A – east elevation', service: 'Exchange', due: d(1), booked: true, fill: 75 },
    { id: 'SK3', type: '40yd RoRo general waste', location: 'Site compound – bay 3', service: 'Exchange', due: m(4), booked: true, fill: 55 },
    { id: 'SK4', type: '8yd timber', location: 'Laydown Area B', service: 'Exchange', due: m(6), booked: false, fill: 60 },
    { id: 'SK5', type: '6yd packaging / cardboard', location: 'Block A – Level 1 loading', service: 'New placement', due: m(3), booked: false, fill: 0 },
  ];

  const banksmen = [
    { id: 'B1', name: 'Steve Hartley (Reds10)', days: [1, 1, 1, 1, 1] },
    { id: 'B2', name: 'Craig Hollis (Portsdown)', days: [1, 1, 1, 0, 1] },
    { id: 'B3', name: 'Dean Mortimer (Reds10)', days: [1, 0, 1, 1, 0] },
  ];

  const labour = [
    { role: 'Logistics labourers (Reds10)', available: [3, 3, 3, 2, 3], demand: [2, 3, 2, 4, 2] },
    { role: 'Traffic marshals / banksmen', available: [3, 2, 3, 2, 2], demand: [2, 3, 1, 2, 1] },
    { role: 'Cleaners / housekeeping', available: [2, 2, 2, 2, 2], demand: [2, 2, 2, 2, 2] },
  ];

  const housekeeping = [
    { id: 'H1', item: 'Fire escape routes clear on all levels', done: true },
    { id: 'H2', item: 'Laydown Area B racking tidy & labelled', done: true },
    { id: 'H3', item: 'Packaging removed from Level 1 corridors', done: false },
    { id: 'H4', item: 'Waste segregation signage replaced at skip bays', done: false },
    { id: 'H5', item: 'Welfare cabins cleaned & stocked', done: true },
    { id: 'H6', item: 'Pedestrian walkways free of trailing cables', done: false },
  ];

  const emails = [

    { id: 'EM-001', subId: 'S03', activityId: 'A02', subject: 'Action required: Electrical second fix – Block A L3 – workforce & access details', body: '', status: 'Sent', created: d(-5), sentAt: d(-4), dueAt: d(-2), reminders: 1, lastReminder: d(-1), responseAt: '', type: 'request' },
    { id: 'EM-002', subId: 'S01', activityId: 'A05', subject: 'Action required: Partitions & internal fit-out – start confirmation', body: '', status: 'Responded', created: d(-6), sentAt: d(-5), dueAt: d(-3), reminders: 0, responseAt: d(-3) },
    { id: 'EM-003', subId: 'S02', activityId: 'A06', subject: 'Action required: Carpet installation – Level 1 – workforce & delivery details', body: '', status: 'Sent', created: d(-3), sentAt: d(-3), dueAt: d(-1), reminders: 0, responseAt: '' },
    { id: 'EM-004', subId: 'S05', activityId: 'A09', subject: 'Action required: Furniture installation – Level 1 – delivery & unloading', body: '', status: 'Sent', created: d(-1), sentAt: d(-1), dueAt: d(1), reminders: 0, responseAt: '' },
    { id: 'EM-005', subId: 'S07', activityId: 'A08', subject: 'Action required: Decorating – Levels 1–2 – start confirmation', body: '', status: 'Responded', created: d(-9), sentAt: d(-9), dueAt: d(-7), reminders: 0, responseAt: d(-8) },
  ];

  const inbox = [
    { id: 'IN-001', subId: 'S01', date: d(-3), type: 'Reply', subject: 'RE: Partitions & internal fit-out – start confirmation', body: `Hi Alex,\n\nConfirmed for ${U.fmt(m(0))}. We'll have 5 on site – 3 already approved, Tomasz and Callum have submitted ID through the guardroom process this week.\n\nPanels arriving on the Monday morning, 18t rigid, we'd need the forklift.\n\nThanks,\nDaniel`, read: true },
    { id: 'IN-002', subId: 'S07', date: d(-8), type: 'Reply', subject: 'RE: Decorating – Levels 1–2 – start confirmation', body: 'All good – 4 lads, all approved and inducted. Paint deliveries by van as and when.\n\nGary', read: true },
    { id: 'IN-003', subId: 'S04', date: d(-6), type: 'Portal submission', subject: 'Portal submission: AHU delivery details', body: 'Meridian Mechanical submitted delivery details via the subcontractor portal:\n• AHU delivery – Rigid 26t (HIAB), reg CT19 AHU\n• Telehandler & banksman requested\n• Direct install to plant room', read: true },
    { id: 'IN-004', subId: 'S05', date: d(0), type: 'Reply', subject: 'RE: Furniture installation – delivery & unloading', body: `Hi Alex,\n\nThe furniture will come on a 16.5m artic on ${U.fmtLong(m(3))}, 07:30. The supplier won't have a tail-lift. Can you let me know who'll unload and whether the forklift is free?\n\nJake and Dylan's ID will go to the guardroom this week.\n\nTom`, read: false },
  ];

  const comms = [
    { id: 'C001', subId: 'S08', date: d(-3), dir: 'in', channel: 'Phone', subject: 'Drainage delivery turned away at gate – no booking. Re-delivery to be arranged.' },
    { id: 'C002', subId: 'S06', date: d(-2), dir: 'out', channel: 'Phone', subject: 'Discussed skip exchange schedule – awaiting formal booking.' },
    { id: 'C003', subId: 'S09', date: d(-12), dir: 'out', channel: 'Email', subject: 'Programme issued – landscaping provisional dates.' },
    { id: 'C004', subId: 'S11', date: d(-1), dir: 'in', channel: 'Phone', subject: 'Ceiling grid delivery requested for tomorrow – materials not required until Level 3 start.' },
  ];
  emails.forEach(e => comms.push({ id: 'C-' + e.id, subId: e.subId, date: e.sentAt, dir: 'out', channel: 'Email', subject: e.subject }));
  inbox.forEach(i => comms.push({ id: 'C-' + i.id, subId: i.subId, date: i.date, dir: 'in', channel: i.type === 'Reply' ? 'Email' : 'Portal', subject: i.subject }));

  const actions = [
    { id: 'AC-001', text: 'Chase Solent Floorcraft for workforce details (6 operatives)', subId: 'S02', due: d(1), priority: 'High', done: false, source: 'Manual' },
    { id: 'AC-002', text: 'Confirm unloading team & forklift for articulated furniture delivery', subId: 'S05', due: m(1), priority: 'High', done: false, source: 'Manual' },
    { id: 'AC-003', text: 'Book site inductions for 4 new Brightline operatives', subId: 'S03', due: m(1), priority: 'High', done: false, source: 'Manual' },
    { id: 'AC-004', text: 'Book 8yd mixed skip exchange with GreenCycle', subId: 'S06', due: m(0), priority: 'High', done: false, source: 'Manual' },
    { id: 'AC-005', text: 'Review traffic management plan for 16.5m articulated vehicle', subId: '', due: m(2), priority: 'Medium', done: false, source: 'Manual' },
    { id: 'AC-006', text: 'Confirm laydown allocation for landscaping materials', subId: 'S09', due: m(8), priority: 'Low', done: false, source: 'Manual' },
    { id: 'AC-007', text: 'Re-arrange drainage pipe delivery with guardroom booking', subId: 'S08', due: d(2), priority: 'Medium', done: false, source: 'Manual' },
    { id: 'AC-008', text: 'Update guardroom with revised Apteriors start date', subId: 'S01', due: d(-2), priority: 'Medium', done: true, source: 'Manual' },
  ];

  // Eight weeks of history (fictional) – improvement after the system "went live" in week 4.
  const weeks = [];
  const hist = {
    approved: [68, 71, 66, 74, 82, 88, 91, 93], booked: [61, 64, 60, 70, 79, 85, 89, 92],
    failed: [4, 3, 5, 3, 2, 1, 1, 1], accessFail: [6, 5, 7, 4, 3, 2, 1, 1], lostHours: [52, 44, 61, 38, 24, 15, 9, 8],
    readiness: [64, 67, 62, 71, 80, 86, 90, 92], responses: [9, 8, 10, 7, 5, 4, 3, 4], cc: [38, 41, 40, 52, 70, 79, 85, 89],
  };
  for (let i = 0; i < 8; i++) {
    const wk = U.add(U.mondayOf(T), -7 * (8 - i));
    weeks.push({
      week: wk, approved: hist.approved[i], booked: hist.booked[i], failed: hist.failed[i], accessFail: hist.accessFail[i],
      lostHours: hist.lostHours[i], readiness: hist.readiness[i], responses: hist.responses[i], cc: hist.cc[i],
      cost: hist.lostHours[i] * 45 + hist.failed[i] * 350 + hist.accessFail[i] * 120,
    });
  }


  /* ---- Guardroom booking model ----
   * Subcontractors book their own operatives and vehicles with the guardroom.
   * Reds10 only counts a booking as confirmed when there is proof: the guardroom
   * booking email with Reds10 CC'd (mandatory), or a logged confirmation call. */
  const accessMap = { 'Not submitted': 'Not booked', 'Awaiting confirmation': 'Booked' };
  const noProof = ['Tomasz Nowak', 'Callum Reid', 'Connor Blake', 'Nathan Price', 'Imran Shah', 'Luke Adeyemi', 'Gemma Platt'];
  const byCall = ['Andrew Kemp', 'Stuart Lowe', 'Gary Fenwick', 'Shane Doyle'];
  personnel.forEach(p => {
    p.access = accessMap[p.access] || p.access;
    p.proof = null;
    if (['Booked', 'Approved', 'Expired'].includes(p.access) && !noProof.includes(p.name)) {
      const when = U.add(p.firstDay < d(-10) ? p.firstDay : p.firstDay, -4);
      p.proof = byCall.includes(p.name)
        ? { method: 'Phone call', date: when, ref: 'Call – ' + (subcontractors.find(s => s.id === p.subId) || {}).contact, note: '' }
        : { method: 'CC email', date: when, ref: 'CC from ' + (subcontractors.find(s => s.id === p.subId) || {}).email, note: '' };
    }
    p.chases = 0;
  });
  personnel.find(p => p.name === 'Jordan Hayes').access = 'Booked';
  personnel.find(p => p.name === 'Mohammed Akhtar').access = 'Booked';
  deliveries.forEach(x => {
    if (x.guardroom === 'Requested') x.guardroom = 'Booked';
    x.proof = null;
    x.chases = 0;
    if (x.guardroom === 'Booked' && !['DEL-002', 'DEL-005'].includes(x.id)) {
      x.proof = x.id === 'DEL-004'
        ? { method: 'Phone call', date: d(-6), ref: 'Call – Priya Natarajan', note: 'Guardroom ref quoted on call' }
        : { method: 'CC email', date: U.add(x.date, -3) < d(0) ? U.add(x.date, -3) : d(-1), ref: 'CC from ' + x.supplier, note: '' };
    }
    if (['Awaiting confirmation', 'Confirmed'].includes(x.status) && x.guardroom === 'Booked' && !x.proof) x.status = 'Awaiting confirmation';
  });

  const pidOf = n => personnel.find(p => p.name === n).id;
  const ccInbox = [
    { id: 'CC-001', subId: 'S01', from: 'bookings@panelform.example', fromName: 'Panelform Systems (supplier to Apteriors)', date: d(0), time: '08:12', subject: `Vehicle booking – GN70 PFS – ${U.fmt(m(0))} 08:30 – HMS Collingwood accommodation project`, body: `To: Guardroom vehicle bookings (fictional)\nCc: ${'guardroom-cc@reds10-logistics.example'}\n\nPlease book the following vehicle:\n\nDate: ${U.fmtLong(m(0))}\nArrival: 08:30\nVehicle: Rigid 18t, registration GN70 PFS\nDriver: details submitted via the approved process\nDestination: Reds10 contractor compound – Laydown Area B\nLoad: partition panels for Apteriors\n\nRegards,\nPanelform Transport`, matches: [{ kind: 'delivery', id: 'DEL-002' }], processed: false },
    { id: 'CC-002', subId: 'S05', from: 'tom@havenoffice.example', fromName: 'Tom Ellery – Haven Office Interiors', date: d(0), time: '09:40', subject: `Personnel booking – J. Morrow, D. Shaw – from ${U.fmt(m(3))}`, body: `To: Guardroom pass office (fictional)\nCc: guardroom-cc@reds10-logistics.example\n\nPlease find booking for two operatives attending from ${U.fmtLong(m(3))}:\n\n1. Jake Morrow – furniture installer\n2. Dylan Shaw – furniture installer\n\nIdentification has been submitted through the approved process.\n\nThanks,\nTom`, matches: [{ kind: 'person', id: pidOf('Jake Morrow') }, { kind: 'person', id: pidOf('Dylan Shaw') }], processed: false },
    { id: 'CC-003', subId: 'S11', from: 'c.barnes@vertexceilings.example', fromName: 'Chloe Barnes – Vertex Ceilings', date: d(-1), time: '16:05', subject: `Guardroom booking – Vertex Ceilings – 3 operatives from ${U.fmt(m(4))}`, body: `To: Guardroom pass office (fictional)\nCc: guardroom-cc@reds10-logistics.example\n\nBooking request for:\n• Freya Collins\n• Harry Bishop\n• Nathan Price\n\nStarting ${U.fmtLong(m(4))}, Block A Level 3.\n\nKind regards,\nChloe`, matches: [{ kind: 'person', id: pidOf('Freya Collins') }, { kind: 'person', id: pidOf('Harry Bishop') }, { kind: 'person', id: pidOf('Nathan Price') }], processed: false },
    { id: 'CC-004', subId: 'S02', from: 'transport@northgateflooring.example', fromName: 'Northgate Flooring Supplies – transport', date: d(0), time: '10:22', subject: 'Delivery booking – NF70 KRT', body: `To: Guardroom vehicle bookings (fictional)\nCc: guardroom-cc@reds10-logistics.example\n\nVehicle NF70 KRT (rigid 18t) booked for carpet delivery, ${U.fmtLong(m(1))} 08:45.\n\nNorthgate Transport`, matches: [], hint: 'Delivery DEL-003 (Carpet tile delivery, ' + U.fmt(m(1)) + ' 08:45) has registration "TBC" – check and match manually.', processed: false },
  ];
  const calls = [
    { id: 'CL-001', subId: 'S04', date: d(-6), caller: 'Priya Natarajan', items: [{ kind: 'delivery', id: 'DEL-004' }], ref: 'Guardroom ref quoted', note: 'Confirmed AHU vehicle booked with guardroom for ' + U.fmt(m(1)) + ' 09:00.' },
    { id: 'CL-002', subId: 'S07', date: d(-3), caller: 'Gary Fenwick', items: personnel.filter(p => p.subId === 'S07').slice(0, 2).map(p => ({ kind: 'person', id: p.id })), ref: '', note: 'Confirmed decorators booked in.' },
  ];

  return {
    version: DATA_VERSION, seededOn: T, clockOffset: 0,
    settings: { responseDays: 2, reminderIntervalDays: 1, escalateAfter: 2, bookingDeadlineHours: 48, accessLeadDays: 5, inductionLeadDays: 2, labourRate: 45, failedDeliveryCost: 350, managerName: 'Alex Morgan', autoReminders: false, ccAddress: 'guardroom-cc@reds10-logistics.example', logisticsPhone: '023 9200 0100', chaseDays: 7 },
    programme: { source: 'Demonstration programme (preloaded)', windowStart: d(W0), loadedOn: T },
    subcontractors, activities, personnel, deliveries, areas, equipment, skips, banksmen, labour, housekeeping,
    emails, inbox, comms, actions, weeks, ccInbox, calls, analysis: null, chat: [],
  };
}
