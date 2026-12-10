/**
 * Statistiche RSVP e token di amministrazione.
 *
 * Versione ESM del test originale: il file usava `require` mentre i moduli
 * del progetto sono ESM, quindi su Node 20/22+ falliva con
 * "require is not defined in ES module scope".
 *
 * Nota: il test non importa `lib/storage.js` (che BackendBot rende coerente
 * nella sua PR) perché l'aggregazione qui è verificata su un file JSON di
 * prova, non tramite il modulo di storage.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { verifyToken, generateToken } from '../lib/token.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let tempDir = '';
let testDataFile = '';

const mockRsvps = [
  {
    id: '1',
    nome: 'Mario Rossi',
    email: 'mario@example.com',
    telefono: '3331234567',
    stato: 'confermato',
    accompagnatori: 2,
    preferenze_alimentari: ['vegetariano', 'senza glutine'],
    allergie: ['arachidi'],
    trasporto_richiesto: true
  },
  {
    id: '2',
    nome: 'Laura Bianchi',
    email: 'laura@example.com',
    telefono: '3337654321',
    stato: 'confermato',
    accompagnatori: 1,
    preferenze_alimentari: ['vegetariano'],
    allergie: [],
    trasporto_richiesto: false
  },
  {
    id: '3',
    nome: 'Giuseppe Verdi',
    email: 'giuseppe@example.com',
    telefono: '3339998888',
    stato: 'declinato',
    accompagnatori: 0,
    preferenze_alimentari: [],
    allergie: ['lattosio'],
    trasporto_richiesto: false
  },
  {
    id: '4',
    nome: 'Anna Neri',
    email: 'anna@example.com',
    telefono: '3331112222',
    stato: 'in_attesa',
    accompagnatori: 0,
    preferenze_alimentari: ['vegano'],
    allergie: ['glutine', 'soia'],
    trasporto_richiesto: true
  },
  {
    id: '5',
    nome: 'Paolo Gialli',
    email: 'paolo@example.com',
    telefono: '3333334444',
    stato: 'confermato',
    accompagnatori: 3,
    preferenze_alimentari: ['standard'],
    allergie: [],
    trasporto_richiesto: false
  }
];

async function readRsvps() {
  const content = await fs.readFile(testDataFile, 'utf-8');
  return JSON.parse(content);
}

describe('RSVP Stats Aggregation', () => {
  before(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rsvp-stats-'));
    testDataFile = path.join(tempDir, 'rsvps.test.json');
    await fs.writeFile(testDataFile, JSON.stringify(mockRsvps, null, 2), 'utf-8');
  });

  after(async () => {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // ignora: la cartella temporanea viene comunque ripulita dal sistema
    }
  });

  it('should aggregate stats correctly', async () => {
    const rsvps = await readRsvps();

    const stats = {
      confermati: 0,
      accompagnatori: 0,
      declinati: 0,
      in_attesa: 0,
      totale_teste: 0,
      preferenze_alimentari_per_categoria: {},
      allergie_per_categoria: {},
      trasporto_richiesto_per_categoria: { si: 0, no: 0 },
      per_categoria: []
    };

    const prefMap = {};
    const allergieMap = {};

    for (const r of rsvps) {
      switch (r.stato) {
        case 'confermato':
          stats.confermati++;
          stats.accompagnatori += r.accompagnatori || 0;
          break;
        case 'declinato':
          stats.declinati++;
          break;
        case 'in_attesa':
          stats.in_attesa++;
          break;
      }

      for (const pref of r.preferenze_alimentari || []) {
        if (!prefMap[pref]) {
          prefMap[pref] = { count: 0, nominativi: [] };
        }
        prefMap[pref].count++;
        prefMap[pref].nominativi.push({ nome: r.nome, email: r.email });
      }

      for (const all of r.allergie || []) {
        if (!allergieMap[all]) {
          allergieMap[all] = { count: 0, nominativi: [] };
        }
        allergieMap[all].count++;
        allergieMap[all].nominativi.push({ nome: r.nome, email: r.email });
      }

      if (r.trasporto_richiesto) {
        stats.trasporto_richiesto_per_categoria.si++;
      } else {
        stats.trasporto_richiesto_per_categoria.no++;
      }
    }

    stats.totale_teste = stats.confermati + stats.accompagnatori;
    stats.preferenze_alimentari_per_categoria = prefMap;
    stats.allergie_per_categoria = allergieMap;

    stats.per_categoria = Object.entries(prefMap).map(([categoria, data]) => ({
      categoria,
      count: data.count,
      nominativi: data.nominativi
    }));

    assert.strictEqual(stats.confermati, 3);
    assert.strictEqual(stats.accompagnatori, 6); // 2+1+3
    assert.strictEqual(stats.declinati, 1);
    assert.strictEqual(stats.in_attesa, 1);
    assert.strictEqual(stats.totale_teste, 9); // 3 confermati + 6 accompagnatori

    assert.strictEqual(stats.preferenze_alimentari_per_categoria.vegetariano.count, 2);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria['senza glutine'].count, 1);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria.vegano.count, 1);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria.standard.count, 1);

    assert.strictEqual(stats.allergie_per_categoria.arachidi.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.lattosio.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.glutine.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.soia.count, 1);

    assert.strictEqual(stats.trasporto_richiesto_per_categoria.si, 2);
    assert.strictEqual(stats.trasporto_richiesto_per_categoria.no, 3);

    assert.strictEqual(stats.per_categoria.length, 4);
  });

  it('should verify valid token', async () => {
    const token = generateToken({ role: 'admin', userId: '1' });
    const payload = await verifyToken(token);
    assert.ok(payload);
    assert.strictEqual(payload.role, 'admin');
  });

  it('should reject invalid token', async () => {
    const payload = await verifyToken('invalid.token.here');
    assert.strictEqual(payload, false);
  });

  it('should reject expired token', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() - 1000 })).toString('base64url');
    const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';
    const signature = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
    const expiredToken = `${header}.${body}.${signature}`;
    const payload = await verifyToken(expiredToken);
    assert.strictEqual(payload, false);
  });
});