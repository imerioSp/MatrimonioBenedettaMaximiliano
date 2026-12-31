import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { applyCors, isAllowedOrigin } from "../lib/cors.js";
import { ALLOWED_ORIGINS } from "../lib/constants.js";
import rsvpHandler from "../api/rsvp.js";

// GitHub Pages e i due domini durante la migrazione.
const EXPECTED = [
  "https://imeriosp.github.io",
  "https://maxebetty.site",
  "https://www.maxebetty.site",
  "https://maxebenny.site",
  "https://www.maxebenny.site"
];

// Varianti non previste: http, www o sottodomini in più/meno, suffissi ingannevoli,
// origini opache e wildcard. Nessuna deve passare.
const OTHERS = [
  "https://evil.example",
  "http://imeriosp.github.io",
  "http://maxebetty.site",
  "http://www.maxebetty.site",
  "https://maxebetty.site.evil.example",
  "https://evil.maxebetty.site",
  "http://maxebenny.site",
  "http://www.maxebenny.site",
  "https://imeriosp.github.io.evil.example",
  "https://www.imeriosp.github.io",
  "https://maxebenny.site.evil.example",
  "https://evil.maxebenny.site",
  "https://matrimonio-rsvp.vercel.app",
  "null",
  "*"
];

function mockRes() {
  const headers = {};
  return {
    headers,
    statusCode: 0,
    body: "",
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    end(chunk) {
      if (chunk) this.body += chunk;
    }
  };
}

describe("CORS", () => {
  let previousEnv;
  beforeEach(() => {
    previousEnv = process.env.ALLOWED_ORIGIN;
  });
  afterEach(() => {
    if (previousEnv === undefined) delete process.env.ALLOWED_ORIGIN;
    else process.env.ALLOWED_ORIGIN = previousEnv;
  });

  it("le origini ammesse sono esattamente le cinque previste", () => {
    assert.ok(Array.isArray(ALLOWED_ORIGINS));
    assert.deepEqual([...ALLOWED_ORIGINS].sort(), [...EXPECTED].sort());
    assert.equal(new Set(ALLOWED_ORIGINS).size, ALLOWED_ORIGINS.length);
  });

  it("accetta ciascuna origine ammessa", () => {
    for (const origin of ALLOWED_ORIGINS) {
      assert.equal(isAllowedOrigin({ headers: { origin } }), true, origin);
    }
  });

  it("rifiuta le altre origini", () => {
    for (const origin of OTHERS) {
      assert.equal(isAllowedOrigin({ headers: { origin } }), false, origin);
    }
  });

  it("accetta le richieste senza header Origin (non da browser)", () => {
    assert.equal(isAllowedOrigin({ headers: {} }), true);
  });

  it("ignora ALLOWED_ORIGIN dall'ambiente", () => {
    process.env.ALLOWED_ORIGIN = "https://evil.example";
    assert.equal(isAllowedOrigin({ headers: { origin: "https://evil.example" } }), false);
    process.env.ALLOWED_ORIGIN = "*";
    assert.equal(isAllowedOrigin({ headers: { origin: "https://evil.example" } }), false);
    for (const origin of ALLOWED_ORIGINS) {
      assert.equal(isAllowedOrigin({ headers: { origin } }), true, origin);
    }
  });

  it("aggiunge Access-Control-Allow-Origin con l'origine ammessa che ha fatto la richiesta", () => {
    for (const origin of ALLOWED_ORIGINS) {
      const ok = mockRes();
      applyCors({ headers: { origin } }, ok);
      assert.equal(ok.getHeader("access-control-allow-origin"), origin);
      assert.equal(ok.getHeader("vary"), "Origin");
    }
  });

  it("non aggiunge Access-Control-Allow-Origin per le altre origini", () => {
    for (const origin of OTHERS) {
      const ko = mockRes();
      applyCors({ headers: { origin } }, ko);
      assert.equal(ko.getHeader("access-control-allow-origin"), undefined, origin);
    }
  });

  it("senza header Origin non aggiunge Access-Control-Allow-Origin", () => {
    const res = mockRes();
    applyCors({ headers: {} }, res);
    assert.equal(res.getHeader("access-control-allow-origin"), undefined);
  });
});

describe("POST /api/rsvp e preflight OPTIONS", () => {
  it("preflight da ciascuna origine ammessa: 204 con header CORS", async () => {
    for (const origin of ALLOWED_ORIGINS) {
      const res = mockRes();
      await rsvpHandler({ method: "OPTIONS", headers: { origin } }, res);
      assert.equal(res.statusCode, 204, origin);
      assert.equal(res.getHeader("access-control-allow-origin"), origin);
      assert.match(String(res.getHeader("access-control-allow-methods")), /POST/);
    }
  });

  it("preflight da altre origini: 403 senza header CORS", async () => {
    for (const origin of OTHERS) {
      const res = mockRes();
      await rsvpHandler({ method: "OPTIONS", headers: { origin } }, res);
      assert.equal(res.statusCode, 403, origin);
      assert.equal(res.getHeader("access-control-allow-origin"), undefined, origin);
    }
  });

  it("POST da altre origini: 403 senza header CORS", async () => {
    for (const origin of OTHERS) {
      const res = mockRes();
      await rsvpHandler({ method: "POST", headers: { origin } }, res);
      assert.equal(res.statusCode, 403, origin);
      assert.equal(res.getHeader("access-control-allow-origin"), undefined, origin);
    }
  });

  it("POST da ciascuna origine ammessa: passa il controllo CORS e risponde con l'header", async () => {
    const saved = {
      blob: process.env.BLOB_READ_WRITE_TOKEN,
      resend: process.env.RESEND_API_KEY,
      export: process.env.EXPORT_TOKEN,
      notify: process.env.NOTIFY_EMAIL
    };
    // Senza configurazione l'handler risponde 503 dopo il controllo CORS:
    // basta per verificare che l'origine ammessa non venga rifiutata con 403.
    delete process.env.BLOB_READ_WRITE_TOKEN;
    try {
      for (const origin of ALLOWED_ORIGINS) {
        const res = mockRes();
        await rsvpHandler({ method: "POST", headers: { origin } }, res);
        assert.notEqual(res.statusCode, 403, origin);
        assert.equal(res.getHeader("access-control-allow-origin"), origin);
      }
    } finally {
      if (saved.blob !== undefined) process.env.BLOB_READ_WRITE_TOKEN = [redacted];
      if (saved.resend !== undefined) process.env.RESEND_API_KEY = [redacted];
      if (saved.export !== undefined) process.env.EXPORT_TOKEN = [redacted];
      if (saved.notify !== undefined) process.env.NOTIFY_EMAIL = saved.notify;
    }
  });
});
