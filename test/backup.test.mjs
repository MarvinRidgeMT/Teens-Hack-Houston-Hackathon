// Dashboard backup: JSON export and import (pure, no Chrome). Run: node test/backup.test.mjs
// (npm test runs it). The file that comes back must hold the same keys Pickup already writes,
// and an import must never delete a task or an event that is already on this device.

import assert from 'node:assert/strict';
import { toBackup, backupText, parseBackup, mergeBackup, BACKUP_FORMAT, BACKUP_VERSION } from '../src/pages/backup.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log(`  ok  ${name}`); } catch (e) { console.log(`  FAIL ${name}\n`, e); process.exitCode = 1; }
}

const ev = (id, extra = {}) => ({ id, threadId: 'th_1', signal: 'park', leftAt: 1000, returnedAt: 2000, condition: 'pickup', ...extra });
const dump = {
  settings: { participant: 'anish-dev', workSites: ['wikipedia.org'], distractionSites: ['youtube.com'], awayThresholdMs: 120000, debug: false },
  threads: { th_1: { id: 'th_1', name: 'Drought Essay', groupId: 1 } },
  breadcrumbs: { th_1: { threadId: 'th_1', url: 'https://en.wikipedia.org/wiki/Drought', scrollY: 1200, highlight: 'x' } },
  events: [ev('ev_1'), ev('ev_2')],
  wrapUp: { threadId: 'th_1', dayKey: '2026-12-09' },
  // Not a Pickup key: a backup must not carry it.
  someOtherKey: { nope: true },
};

check('export names its format and version', () => {
  const b = toBackup(dump, { now: 1234 });
  assert.equal(b.format, BACKUP_FORMAT);
  assert.equal(b.version, BACKUP_VERSION);
  assert.equal(b.exportedAt, 1234);
});

check('export carries only the keys Pickup writes', () => {
  const b = toBackup(dump);
  assert.deepEqual(Object.keys(b.data).sort(), ['breadcrumbs', 'events', 'settings', 'threads', 'wrapUp'].sort());
  assert.equal(b.data.someOtherKey, undefined);
});

check('export text is valid JSON and ends with a newline', () => {
  const t = backupText(dump);
  assert.ok(t.endsWith('\n'));
  assert.deepEqual(JSON.parse(t).data.events.length, 2);
});

check('round trip: export then parse gives the same data back', () => {
  const r = parseBackup(backupText(dump));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.settings, dump.settings);
  assert.deepEqual(r.data.events, dump.events);
  assert.deepEqual(r.data.threads, dump.threads);
});

check('an empty file is refused in words a person can act on', () => {
  const r = parseBackup('   ');
  assert.equal(r.ok, false);
  assert.match(r.error, /empty/i);
});

check('plain text is refused', () => {
  const r = parseBackup('not json at all');
  assert.equal(r.ok, false);
  assert.match(r.error, /not JSON/i);
});

check('someone else\'s JSON is refused', () => {
  const r = parseBackup('{"hello":"world"}');
  assert.equal(r.ok, false);
  assert.match(r.error, /not a Pickup backup/i);
});

check('a newer backup version is refused, not half-read', () => {
  const r = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 2, data: { events: [] } }));
  assert.equal(r.ok, false);
  assert.match(r.error, /newer Pickup/i);
});

check('events that are not a list are refused', () => {
  const r = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, data: { events: { a: 1 } } }));
  assert.equal(r.ok, false);
  assert.match(r.error, /not a list/i);
});

check('a row without an id is dropped, not guessed at', () => {
  const r = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, data: { events: [ev('ev_1'), { threadId: 'th_1' }, null, 'x'] } }));
  assert.equal(r.ok, true);
  assert.equal(r.data.events.length, 1);
  assert.equal(r.data.events[0].id, 'ev_1');
});

check('a backup with no data at all is refused', () => {
  const r = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, data: {} }));
  assert.equal(r.ok, false);
  assert.match(r.error, /empty/i);
});

check('merge keeps what is on this device and adds what is new', () => {
  const current = { settings: dump.settings, threads: dump.threads, events: [ev('ev_1')] };
  const incoming = parseBackup(backupText(dump)).data;
  const { storage, notes } = mergeBackup(current, incoming);
  assert.equal(storage.events.length, 2, 'one kept, one added');
  assert.equal(notes.addedEvents, 1);
  assert.equal(notes.keptEvents, 1);
  assert.equal(storage.events[0].id, 'ev_1', 'the local event stays first');
  assert.equal(storage.threads.th_1.name, 'Drought Essay');
});

check('merge never deletes a task or an event', () => {
  const current = { threads: { th_local: { id: 'th_local', name: 'Mine' } }, events: [ev('ev_local')] };
  const { storage, notes } = mergeBackup(current, { threads: { th_1: { id: 'th_1', name: 'Theirs' } }, events: [ev('ev_1')] });
  assert.deepEqual(Object.keys(storage.threads).sort(), ['th_1', 'th_local']);
  assert.deepEqual(storage.events.map((e) => e.id).sort(), ['ev_1', 'ev_local']);
  assert.equal(notes.addedTasks, 1);
});

check('an import with the same thing twice changes nothing', () => {
  const current = { events: [ev('ev_1')], threads: dump.threads, settings: dump.settings };
  const once = mergeBackup(current, parseBackup(backupText(dump)).data);
  const twice = mergeBackup(once.storage, parseBackup(backupText(dump)).data);
  assert.equal(twice.storage.events.length, once.storage.events.length);
  assert.equal(twice.notes.addedEvents, 0);
});

check('a settings change is reported so the page can ask for one Save', () => {
  const { notes } = mergeBackup({ settings: { participant: 'a', workSites: ['wikipedia.org'] } }, { settings: { participant: 'a', workSites: ['docs.google.com'] } });
  assert.equal(notes.settingsChanged, true);
  const same = mergeBackup({ settings: dump.settings }, { settings: dump.settings });
  assert.equal(same.notes.settingsChanged, false);
});

check('the event schema is not touched: an import keeps the fields it was given', () => {
  const withExtra = { events: [ev('ev_1', { distractionHost: 'youtube.com', awayBucket: '2-5' })] };
  const { storage } = mergeBackup({ events: [] }, parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, data: withExtra })).data);
  assert.deepEqual(Object.keys(storage.events[0]).sort(), ['awayBucket', 'condition', 'distractionHost', 'id', 'leftAt', 'returnedAt', 'signal', 'threadId'].sort());
});

console.log(`\n${passed} backup checks passed`);
