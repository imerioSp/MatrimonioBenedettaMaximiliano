/**
 * Regressione RSVP (frontend): invio in errore e doppia conferma.
 *
 * Carica index.html + js/rsvp.js in un DOM reale (jsdom) e simula l'invio.
 * Verifica che:
 *  - con rete assente o risposta 5xx il riepilogo resti visibile e inviabile a mano;
 *  - dopo un invio riuscito il modulo non permetta una seconda conferma.
 *
 * Il test gira su Node 20 (CI) senza browser esterno.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX_HTML = path.join(ROOT, 'index.html');
const RSVP_JS = path.join(ROOT, 'js', 'rsvp.js');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate, timeoutMs = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return true;
    await sleep(10);
  }
  return false;
}

/**
 * Crea la pagina con index.html e il modulo RSVP.
 * @param {(url: string, options: object) => Promise<object>} fetchImpl
 */
function loadRsvpPage(fetchImpl) {
  const dom = new JSDOM(readFileSync(INDEX_HTML, 'utf8'), {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const { document } = window;

  // jsdom non implementa scrollIntoView: il modulo lo chiama a fine invio.
  window.HTMLElement.prototype.scrollIntoView = () => {};
  Object.defineProperty(window.navigator, 'clipboard', {
    value: { writeText: async () => {} },
    configurable: true
  });

  const state = { fetchCalls: 0 };
  window.CONFIG = {
    rsvpEndpoint: 'https://example.test/api/rsvp',
    whatsappNumber: '',
    emailAddress: ''
  };
  window.fetch = async (url, options) => {
    state.fetchCalls += 1;
    return fetchImpl(url, options);
  };

  window.eval(readFileSync(RSVP_JS, 'utf8'));
  assert.equal(typeof window.initRsvpForm, 'function', 'initRsvpForm deve essere definita');
  window.initRsvpForm();

  return { dom, window, document, state };
}

function submitRsvp(document, window) {
  const guest = document.getElementById('guestName');
  guest.value = 'Test QA';
  guest.dispatchEvent(new window.Event('input', { bubbles: true }));

  const radio = document.querySelector('input[name="attendance"][value^="Sì"]');
  radio.checked = true;
  radio.dispatchEvent(new window.Event('change', { bubbles: true }));

  document.getElementById('adultsCount').value = '2';

  document
    .getElementById('rsvpForm')
    .dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

const resultBox = (document) => document.getElementById('rsvpResult');
const summaryText = (document) => document.getElementById('summaryPreview').textContent;
const badgeText = (document) =>
  document.querySelector('#rsvpResult .result-badge').textContent.trim();
const submitButton = (document) =>
  document.querySelector('#rsvpForm button[type="submit"]');

describe('Link "clicca qui": destinazioni consentite', () => {
  it('ogni "(clicca qui)" rimanda a Google Maps, Google Search o Omio', () => {
    const dom = new JSDOM(readFileSync(INDEX_HTML, 'utf8'));
    const anchors = [...dom.window.document.querySelectorAll('a')].filter((a) =>
      a.textContent.includes('clicca qui')
    );

    assert.ok(anchors.length > 0, 'attesi link "(clicca qui)" nella pagina');
    for (const anchor of anchors) {
      assert.match(
        anchor.getAttribute('href') || '',
        /^https:\/\/(www\.)?(google\.com\/maps|google\.com\/search(?=\?|$)|maps\.google\.com|omio\.com)/,
        `"${anchor.textContent.trim()}" deve puntare a Google Maps, Google Search o Omio, non a ${anchor.getAttribute('href')}`
      );
      assert.equal(anchor.getAttribute('target'), '_blank');
      assert.match(anchor.getAttribute('rel') || '', /noopener/);
    }
  });
});

describe('RSVP: riepilogo e doppia conferma su errore', () => {
  let harness = null;

  after(() => {
    if (harness) harness.dom.window.close();
  });

  it('rete assente: il riepilogo resta visibile e inviabile a mano', async () => {
    harness = loadRsvpPage(async () => {
      throw new Error('rete non disponibile (simulata)');
    });
    const { document, window, state } = harness;

    submitRsvp(document, window);
    const shown = await waitFor(() => !resultBox(document).classList.contains('hidden'));

    assert.equal(shown, true, 'il riepilogo deve essere mostrato anche se la rete fallisce');
    assert.match(summaryText(document), /Ospite\/i: Test QA/);
    assert.equal(badgeText(document), 'Da inviare a mano');
    assert.equal(state.fetchCalls, 1);
    assert.equal(
      submitButton(document).disabled,
      false,
      'dopo un errore il pulsante deve tornare attivo per riprovare'
    );
  });

  it('risposta 5xx: il riepilogo resta visibile e inviabile a mano', async () => {
    harness = loadRsvpPage(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ ok: false, error: 'Errore interno simulato' })
    }));
    const { document, window, state } = harness;

    submitRsvp(document, window);
    const shown = await waitFor(() => !resultBox(document).classList.contains('hidden'));

    assert.equal(shown, true, 'il riepilogo deve essere mostrato anche con 5xx');
    assert.match(summaryText(document), /Ospite\/i: Test QA/);
    assert.equal(badgeText(document), 'Da inviare a mano');
    assert.equal(state.fetchCalls, 1);
    assert.equal(submitButton(document).disabled, false);
  });

  it('dopo un invio riuscito non è possibile una doppia conferma', async () => {
    harness = loadRsvpPage(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, message: 'Grazie, la vostra conferma è stata registrata.' })
    }));
    const { document, window, state } = harness;

    submitRsvp(document, window);
    const shown = await waitFor(() => !resultBox(document).classList.contains('hidden'));

    assert.equal(shown, true);
    assert.equal(badgeText(document), '✓ Conferma registrata');
    assert.match(summaryText(document), /Ospite\/i: Test QA/);
    assert.equal(state.fetchCalls, 1);
    assert.equal(submitButton(document).disabled, true, 'dopo il successo il pulsante resta bloccato');
    assert.equal(submitButton(document).textContent.trim(), 'Conferma inviata');

    // Un secondo submit non deve inviare una nuova conferma.
    document
      .getElementById('rsvpForm')
      .dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(150);

    assert.equal(state.fetchCalls, 1, 'il secondo submit non deve chiamare di nuovo l’API');
    assert.equal(submitButton(document).disabled, true);
  });

  it('dopo un errore si può riprovare e la conferma va a buon fine', async () => {
    harness = loadRsvpPage(async () => {
      throw new Error('prima chiamata fallita (simulata)');
    });
    const { document, window, state } = harness;

    submitRsvp(document, window);
    await waitFor(() => !resultBox(document).classList.contains('hidden'));
    assert.equal(state.fetchCalls, 1);
    assert.equal(submitButton(document).disabled, false);

    // Secondo tentativo: ora l'API risponde.
    window.fetch = async () => {
      state.fetchCalls += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, message: 'Grazie' })
      };
    };
    submitRsvp(document, window);
    const done = await waitFor(() => badgeText(document) === '✓ Conferma registrata');

    assert.equal(done, true, 'il secondo tentativo deve registrare la conferma');
    assert.equal(state.fetchCalls, 2);
    assert.equal(submitButton(document).disabled, true);
  });

  before(() => {
    // Se il markup atteso non c'è, meglio fallire subito con un messaggio chiaro.
    const html = readFileSync(INDEX_HTML, 'utf8');
    assert.match(html, /id="rsvpForm"/);
    assert.match(html, /id="rsvpResult"/);
    assert.match(html, /id="summaryPreview"/);
  });
});