// Pickup dashboard: backup export and import (pure, tested in Node). Owner: Sidd (dashboard).
// Storage only: no network, no new permission, no new storage key. The file holds exactly the
// keys Pickup already writes, so an import can never invent a field the engine does not know,
// and the pilot event schema stays frozen.

import { KEYS } from '../shared/constants.js';

export const BACKUP_FORMAT = 'pickup-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_KEYS = Object.freeze([KEYS.settings, KEYS.threads, KEYS.breadcrumbs, KEYS.events, KEYS.wrapUp]);
export const MAX_BACKUP_CHARS = 5 * 1024 * 1024; // a pilot log is a few hundred KB
export const MAX_EVENTS = 20000;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Build the file contents from a chrome.storage.local dump. Missing keys are left out.
export function toBackup(storage, { now = Date.now() } = {}) {
  const data = {};
  for (const k of BACKUP_KEYS) if (storage && storage[k] !== undefined) data[k] = storage[k];
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, app: 'Pickup', exportedAt: now, data };
}

export function backupText(storage, opts) {
  return `${JSON.stringify(toBackup(storage, opts), null, 2)}\n`;
}

// Read a file a person picked. Every message says what to do next, never which field was wrong.
export function parseBackup(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'The file is empty.' };
  if (text.length > MAX_BACKUP_CHARS) return { ok: false, error: 'The file is too large to be a Pickup backup.' };
  let raw;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'The file is not JSON. Pick the file Pickup exported.' }; }
  if (!isObject(raw)) return { ok: false, error: 'This is not a Pickup backup file.' };
  if (raw.format !== BACKUP_FORMAT) return { ok: false, error: 'This is not a Pickup backup file.' };
  if (!Number.isInteger(raw.version) || raw.version < 1) return { ok: false, error: 'The backup has no usable version number.' };
  if (raw.version > BACKUP_VERSION) return { ok: false, error: 'The backup comes from a newer Pickup. Update Pickup, then import it again.' };
  const d = raw.data;
  if (!isObject(d)) return { ok: false, error: 'The backup has no data in it.' };

  const data = {};
  for (const k of [KEYS.settings, KEYS.threads, KEYS.breadcrumbs, KEYS.wrapUp]) {
    if (d[k] === undefined) continue;
    if (!isObject(d[k])) return { ok: false, error: `The ${k} in this file is not what Pickup writes.` };
    data[k] = d[k];
  }
  if (d[KEYS.events] !== undefined) {
    if (!Array.isArray(d[KEYS.events])) return { ok: false, error: 'The events in this file are not a list.' };
    if (d[KEYS.events].length > MAX_EVENTS) return { ok: false, error: 'The file holds more events than Pickup can import.' };
    // A row without an id cannot be merged or read, so it is dropped, not guessed at.
    data[KEYS.events] = d[KEYS.events].filter((e) => isObject(e) && typeof e.id === 'string' && e.id);
  }
  if (!Object.keys(data).length) return { ok: false, error: 'The backup is empty: no settings, tasks or events.' };
  return { ok: true, data };
}

// Merge, never delete: a task or event already on this device wins, a new one is added.
// Settings keys in the file replace the ones on this device (the setup page re-registers
// the work sites after an import that changes them).
export function mergeBackup(current = {}, incoming = {}) {
  const out = { ...current };
  const notes = { addedEvents: 0, keptEvents: 0, addedTasks: 0, keptTasks: 0, settingsChanged: false };

  if (isObject(incoming[KEYS.settings])) {
    const before = isObject(current[KEYS.settings]) ? current[KEYS.settings] : {};
    out[KEYS.settings] = { ...before, ...incoming[KEYS.settings] };
    notes.settingsChanged = JSON.stringify(before) !== JSON.stringify(out[KEYS.settings]);
  }
  for (const k of [KEYS.threads, KEYS.breadcrumbs]) {
    if (!isObject(incoming[k])) continue;
    const before = isObject(current[k]) ? current[k] : {};
    for (const id of Object.keys(incoming[k])) { if (before[id]) notes.keptTasks++; else notes.addedTasks++; }
    out[k] = { ...before, ...incoming[k] };
  }
  if (isObject(incoming[KEYS.wrapUp])) out[KEYS.wrapUp] = incoming[KEYS.wrapUp];

  if (Array.isArray(incoming[KEYS.events])) {
    const existing = Array.isArray(current[KEYS.events]) ? current[KEYS.events].filter((e) => isObject(e) && e.id) : [];
    const seen = new Set(existing.map((e) => e.id));
    const added = [];
    for (const e of incoming[KEYS.events]) {
      if (!isObject(e) || typeof e.id !== 'string' || !e.id) continue;
      if (seen.has(e.id)) { notes.keptEvents++; continue; }
      seen.add(e.id);
      added.push(e);
      notes.addedEvents++;
    }
    out[KEYS.events] = [...existing, ...added];
  }
  return { storage: out, notes };
}
