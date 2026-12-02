import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

/**
 * Tiny JSON-file persistence layer. Keeps the project zero-setup for demos.
 * The interface (insert / list / get / remove) maps 1:1 onto a MongoDB
 * collection, so swapping to Mongoose later only touches this file.
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'db.json');

let cache = null;
let writeQueue = Promise.resolve();

async function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(DB_PATH, 'utf8'));
  } catch {
    cache = { analyses: [] };
  }
  return cache;
}

function persist() {
  // Serialise writes and write atomically (tmp file + rename) to avoid corruption
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    const tmp = `${DB_PATH}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(cache, null, 2));
    await fs.rename(tmp, DB_PATH);
  });
  return writeQueue;
}

export async function insertAnalysis(doc) {
  const db = await load();
  const record = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...doc };
  db.analyses.unshift(record);
  await persist();
  return record;
}

export async function listAnalyses({ userId, limit = 50 } = {}) {
  const db = await load();
  return db.analyses.filter((a) => !userId || a.userId === userId).slice(0, limit);
}

export async function getAnalysis(id) {
  const db = await load();
  return db.analyses.find((a) => a.id === id) || null;
}

export async function removeAnalysis(id) {
  const db = await load();
  const before = db.analyses.length;
  db.analyses = db.analyses.filter((a) => a.id !== id);
  if (db.analyses.length !== before) await persist();
  return db.analyses.length !== before;
}

/** For tests */
export function _resetStore(data = { analyses: [] }) {
  cache = data;
}
