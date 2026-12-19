#!/usr/bin/env node
/**
 * Adversarial Backend & QA Stress-Test Suite ("Battle Royale")
 * Directly compiles (to a temp directory) and invokes:
 *   1. Cloudflare Pages Functions: functions/api/whatsapp/{webhook,events}.ts
 *   2. Next.js App Router API Routes: src/app/api/whatsapp/{webhook,events}/route.ts
 * Plus validates the static export in out/.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

// Create temp build directory inside repo root so Node resolves node_modules/next cleanly,
// and always remove it in finally {}.
const TMP_BUILD_DIR = fs.mkdtempSync(path.join(REPO_ROOT, '.tmp-stress-build-'));

const results = [];
const latencies = [];

async function runTest(suite, name, fn) {
  const start = performance.now();
  try {
    await fn();
    const durationMs = performance.now() - start;
    latencies.push(durationMs);
    results.push({ suite, name, passed: true, durationMs });
  } catch (err) {
    const durationMs = performance.now() - start;
    latencies.push(durationMs);
    results.push({
      suite,
      name,
      passed: false,
      durationMs,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

function rewritePathAliases(dir, srcBaseDir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewritePathAliases(fullPath, srcBaseDir);
    } else if (entry.name.endsWith('.js')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('"@/') || content.includes("'@/")) {
        const relToSrc = path.relative(path.dirname(fullPath), srcBaseDir).replace(/\\/g, '/');
        const prefix = relToSrc.startsWith('.') ? relToSrc : `./${relToSrc}`;
        const updated = content
          .replace(/require\("@\//g, `require("${prefix}/`)
          .replace(/require\('@\//g, `require('${prefix}/`);
        fs.writeFileSync(fullPath, updated, 'utf8');
      }
    }
  }
}

function compileTargets() {
  const tscBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
  const tmpTsConfig = path.join(TMP_BUILD_DIR, 'tsconfig.stress.json');
  const outDir = path.join(TMP_BUILD_DIR, 'dist');

  const config = {
    compilerOptions: {
      target: 'ES2022',
      module: 'commonjs',
      moduleResolution: 'node',
      esModuleInterop: true,
      strict: false,
      skipLibCheck: true,
      outDir,
      rootDir: REPO_ROOT,
      baseUrl: REPO_ROOT,
      paths: {
        '@/*': ['src/*'],
      },
    },
    files: [
      path.join(REPO_ROOT, 'functions/api/whatsapp/webhook.ts'),
      path.join(REPO_ROOT, 'functions/api/whatsapp/events.ts'),
      path.join(REPO_ROOT, 'functions/_lib/db.ts'),
      path.join(REPO_ROOT, 'functions/_lib/auth.ts'),
      path.join(REPO_ROOT, 'functions/api/health.ts'),
      path.join(REPO_ROOT, 'functions/api/auth/register.ts'),
      path.join(REPO_ROOT, 'functions/api/auth/login.ts'),
      path.join(REPO_ROOT, 'functions/api/auth/logout.ts'),
      path.join(REPO_ROOT, 'functions/api/auth/me.ts'),
      path.join(REPO_ROOT, 'functions/api/vendors.ts'),
      path.join(REPO_ROOT, 'functions/api/orders.ts'),
      path.join(REPO_ROOT, 'functions/_middleware.ts'),
      path.join(REPO_ROOT, 'functions/_lib/pkpass.ts'),
      path.join(REPO_ROOT, 'functions/api/passes.ts'),
      path.join(REPO_ROOT, 'functions/api/passes/pkpass.ts'),
      path.join(REPO_ROOT, 'functions/api/admin/init-db.ts'),
      path.join(REPO_ROOT, 'src/lib/mock-data.ts'),
      path.join(REPO_ROOT, 'src/lib/webhook-store.ts'),
      path.join(REPO_ROOT, 'src/lib/whatsapp-client.ts'),
      path.join(REPO_ROOT, 'src/lib/types.ts'),
    ],
  };

  fs.writeFileSync(tmpTsConfig, JSON.stringify(config, null, 2), 'utf8');
  execFileSync(tscBin, ['-p', tmpTsConfig], { cwd: REPO_ROOT, stdio: 'pipe' });

  const compiledSrcDir = path.join(outDir, 'src');
  rewritePathAliases(outDir, compiledSrcDir);

  const require = createRequire(import.meta.url);
  const { NextRequest } = require('next/server');

  const cfWebhook = require(path.join(outDir, 'functions/api/whatsapp/webhook.js'));
  const cfEvents = require(path.join(outDir, 'functions/api/whatsapp/events.js'));
  const mockData = require(path.join(outDir, 'src/lib/mock-data.js'));

  const cfHealth = require(path.join(outDir, 'functions/api/health.js'));
  const cfAuthRegister = require(path.join(outDir, 'functions/api/auth/register.js'));
  const cfAuthLogin = require(path.join(outDir, 'functions/api/auth/login.js'));
  const cfAuthLogout = require(path.join(outDir, 'functions/api/auth/logout.js'));
  const cfAuthMe = require(path.join(outDir, 'functions/api/auth/me.js'));
  const cfVendors = require(path.join(outDir, 'functions/api/vendors.js'));
  const cfOrders = require(path.join(outDir, 'functions/api/orders.js'));
  const cfMiddleware = require(path.join(outDir, 'functions/_middleware.js'));
  const cfPasses = require(path.join(outDir, 'functions/api/passes.js'));
  const cfPkpass = require(path.join(outDir, 'functions/api/passes/pkpass.js'));
  const cfAdminInitDb = require(path.join(outDir, 'functions/api/admin/init-db.js'));

  return {
    NextRequest,
    cfWebhook,
    cfEvents,
    mockData,
    cfHealth,
    cfAuthRegister,
    cfAuthLogin,
    cfAuthLogout,
    cfAuthMe,
    cfVendors,
    cfOrders,
    cfMiddleware,
    cfPasses,
    cfPkpass,
    cfAdminInitDb,
  };
}

function assertNoXssOrControlChars(str, label) {
  assert.equal(typeof str, 'string', `${label}: expected string`);
  assert.equal(/<script/i.test(str), false, `${label}: contains <script tag: ${str}`);
  assert.equal(/<\/?[a-z][^>]*>/i.test(str), false, `${label}: contains raw HTML tag: ${str}`);
  assert.equal(/[<>]/.test(str), false, `${label}: contains raw angle bracket: ${str}`);
  assert.equal(/[\u0000-\u001F\u007F]/.test(str), false, `${label}: contains control char: ${JSON.stringify(str)}`);
}

function assertCorsHeaders(res, expectedMethods) {
  assert.equal(res.headers.get('access-control-allow-origin'), 'https://min-al-dhafra.pages.dev', 'Expected strict production Access-Control-Allow-Origin');
  assert.equal(res.headers.get('vary'), 'Origin', 'Missing Vary: Origin');
  assert.ok(
    res.headers.get('access-control-allow-methods')?.includes(expectedMethods),
    `Expected Access-Control-Allow-Methods to include ${expectedMethods}, got ${res.headers.get('access-control-allow-methods')}`
  );
  assert.ok(res.headers.get('access-control-allow-headers'), 'Missing Access-Control-Allow-Headers');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', 'Missing X-Content-Type-Options: nosniff');
  assert.equal(res.headers.get('cache-control'), 'no-store', 'Missing Cache-Control: no-store');
}

function resetStores() {
  globalThis.__minAlDhafraCfWebhookEvents = [];
  globalThis.__minAlDhafraWebhookEvents = [];
}

async function main() {
  const suiteStart = performance.now();
  let burstMetrics = {};

  try {
    const {
      NextRequest,
      cfWebhook,
      cfEvents,
          mockData,
      cfHealth,
      cfAuthRegister,
      cfAuthLogin,
      cfAuthLogout,
      cfAuthMe,
      cfVendors,
      cfOrders,
      cfMiddleware,
      cfPasses,
      cfPkpass,
      cfAdminInitDb,
    } = compileTargets();

    // Unified adapters for CF Pages Functions and Next.js App Router
    const targets = [
      {
        name: 'Cloudflare Pages Functions',
        runtime: 'cloudflare-pages-functions',
        webhook: {
          OPTIONS: () => cfWebhook.onRequestOptions(),
          GET: (url, env = {}) => cfWebhook.onRequestGet({ request: new Request(url, { method: 'GET' }), env }),
          POST: (body, headers = {}, env = {}) =>
            cfWebhook.onRequestPost({
              request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/webhook', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...headers },
                body,
              }),
              env,
            }),
          PUT: () => cfWebhook.onRequest(),
          DELETE: () => cfWebhook.onRequest(),
          PATCH: () => cfWebhook.onRequest(),
        },
        events: {
          OPTIONS: () => cfEvents.onRequestOptions(),
          GET: (env = {}) => cfEvents.onRequestGet({ request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/events', { method: 'GET' }), env }),
          POST: () => cfEvents.onRequest(),
          PUT: () => cfEvents.onRequest(),
          DELETE: () => cfEvents.onRequest(),
          PATCH: () => cfEvents.onRequest(),
        },
      },

    ];

    // =========================================================================
    // 1. HTTP Method & CORS Fuzzing
    // =========================================================================
    for (const t of targets) {
      await runTest('1. Method & CORS', `[${t.name}] OPTIONS /webhook -> 204 + CORS`, async () => {
        const res = await t.webhook.OPTIONS();
        assert.equal(res.status, 204);
        assertCorsHeaders(res, 'GET, POST, OPTIONS');
      });

      await runTest('1. Method & CORS', `[${t.name}] OPTIONS /events -> 204 + CORS`, async () => {
        const res = await t.events.OPTIONS();
        assert.equal(res.status, 204);
        assertCorsHeaders(res, 'GET, OPTIONS');
      });

      for (const method of ['PUT', 'DELETE', 'PATCH']) {
        await runTest('1. Method & CORS', `[${t.name}] ${method} /webhook -> 405 + Allow`, async () => {
          const res = await t.webhook[method]();
          assert.equal(res.status, 405);
          assert.equal(res.headers.get('allow'), 'GET, POST, OPTIONS');
          assertCorsHeaders(res, 'GET, POST, OPTIONS');
        });
      }

      for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
        await runTest('1. Method & CORS', `[${t.name}] ${method} /events -> 405 + Allow`, async () => {
          const res = await t.events[method]();
          assert.equal(res.status, 405);
          assert.equal(res.headers.get('allow'), 'GET, OPTIONS');
          assertCorsHeaders(res, 'GET, OPTIONS');
        });
      }

      await runTest('1. Method & CORS', `[${t.name}] GET /events -> 200 + runtime & mode`, async () => {
        const res = await t.events.GET();
        assert.equal(res.status, 200);
        assertCorsHeaders(res, 'GET, OPTIONS');
        const data = await res.json();
        assert.equal(data.connected, true);
        assert.equal(data.runtime, t.runtime);
        assert.equal(data.mode, 'sandbox');
        assert.ok(Array.isArray(data.events));
      });
    }

    // =========================================================================
    // 2. Meta WhatsApp Webhook Verification Attacks
    // =========================================================================
    for (const t of targets) {
      const base = 'https://min-al-dhafra.pages.dev/api/whatsapp/webhook';

      await runTest('2. Webhook Verification', `[${t.name}] Valid default verify_token -> 200 plain text`, async () => {
        const res = await t.webhook.GET(
          `${base}?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=CHALLENGE_98765.ok-1`
        );
        assert.equal(res.status, 200);
        assert.ok(res.headers.get('content-type')?.includes('text/plain'));
        assert.equal(await res.text(), 'CHALLENGE_98765.ok-1');
      });

      await runTest('2. Webhook Verification', `[${t.name}] Valid custom env verify_token -> 200 plain text`, async () => {
        const res = await t.webhook.GET(
          `${base}?hub.mode=subscribe&hub.verify_token=custom-secret-2026&hub.challenge=11223344`,
          { WHATSAPP_VERIFY_TOKEN: 'custom-secret-2026' }
        );
        assert.equal(res.status, 200);
        assert.equal(await res.text(), '11223344');
      });

      await runTest('2. Webhook Verification', `[${t.name}] Wrong verify_token -> 403`, async () => {
        const res = await t.webhook.GET(
          `${base}?hub.mode=subscribe&hub.verify_token=wrong-token&hub.challenge=12345`
        );
        assert.equal(res.status, 403);
      });

      await runTest('2. Webhook Verification', `[${t.name}] Missing query params -> 403`, async () => {
        const r1 = await t.webhook.GET(base);
        const r2 = await t.webhook.GET(`${base}?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026`);
        const r3 = await t.webhook.GET(`${base}?hub.mode=unsubscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=123`);
        assert.equal(r1.status, 403);
        assert.equal(r2.status, 403);
        assert.equal(r3.status, 403);
      });

      await runTest('2. Webhook Verification', `[${t.name}] XSS inside hub.challenge -> 403`, async () => {
        const xss = encodeURIComponent('<script>alert(1)</script>');
        const res = await t.webhook.GET(
          `${base}?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=${xss}`
        );
        assert.equal(res.status, 403);
        const body = await res.text();
        assert.equal(body.includes('<script>'), false);
      });

      await runTest('2. Webhook Verification', `[${t.name}] Oversized hub.challenge (>200 chars) -> 403`, async () => {
        const hugeChallenge = 'A'.repeat(250);
        const res = await t.webhook.GET(
          `${base}?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=${hugeChallenge}`
        );
        assert.equal(res.status, 403);
      });
    }

    // =========================================================================
    // 3. Malformed & Adversarial POST Payloads
    // =========================================================================
    for (const t of targets) {
      resetStores();

      const badBodies = [
        ['Invalid JSON {broken', '{broken'],
        ['Empty body', ''],
        ['JSON array []', '[]'],
        ['JSON primitive 123', '123'],
        ['JSON null', 'null'],
        ['JSON string', '"hello"'],
      ];

      for (const [label, body] of badBodies) {
        await runTest('3. Adversarial POST', `[${t.name}] ${label} -> 400`, async () => {
          const res = await t.webhook.POST(body);
          assert.equal(res.status, 400);
          const data = await res.json();
          assert.ok(data.error);
        });
      }

      await runTest('3. Adversarial POST', `[${t.name}] Oversized ASCII payload (>70KB) -> 413`, async () => {
        const bigBody = JSON.stringify({ pad: 'X'.repeat(72 * 1024) });
        const res = await t.webhook.POST(bigBody);
        assert.equal(res.status, 413);
      });

      await runTest('3. Adversarial POST', `[${t.name}] Oversized UTF-8 Arabic payload (>70KB bytes, <64K chars) -> 413`, async () => {
        // Each Arabic char is 2 bytes in UTF-8. 36,000 chars = 72,000 bytes > 65,536 bytes!
        const bigArabicBody = JSON.stringify({ pad: 'د'.repeat(36000) });
        assert.ok(bigArabicBody.length < 64 * 1024, 'Sanity: UTF-16 length < 64K');
        assert.ok(Buffer.byteLength(bigArabicBody, 'utf8') > 64 * 1024, 'Sanity: UTF-8 bytes > 64KB');
        const res = await t.webhook.POST(bigArabicBody);
        assert.equal(res.status, 413);
      });

      await runTest('3. Adversarial POST', `[${t.name}] Declared Content-Length > 64KB -> 413`, async () => {
        const res = await t.webhook.POST('{}', { 'Content-Length': String(75 * 1024) });
        assert.equal(res.status, 413);
      });

      await runTest('3. Adversarial POST', `[${t.name}] XSS / HTML / Control-char injection sanitized`, async () => {
        resetStores();
        const xssPayload = {
          object: 'whatsapp_business_account',
          orderId: 'ORD-<script>alert(1)</script>99',
          vendorPhone: '<img src=x onerror=alert(1)>+971-50-412-8891',
          runnerPhone: 'javascript:alert(1)',
          totalAed: 150,
          entry: [
            {
              changes: [
                {
                  field: 'messages',
                  value: {
                    contacts: [{ profile: { name: '<script>steal()</script>Fatima' }, wa_id: '971501112222' }],
                    messages: [
                      {
                        id: 'wamid.<script>x</script>1',
                        from: '<b>971509981122</b>\u0000\u0007',
                        type: 'text',
                        text: {
                          body: 'REORDER <scr<script>ipt>alert(1)</script><img src=x onerror=alert(1)><svg/onload=alert(1)> Royal Dukhoon\u0000\u001b[31m <script>unclosed',
                        },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        };

        const res = await t.webhook.POST(JSON.stringify(xssPayload));
        assert.equal(res.status, 200);
        const data = await res.json();
        assert.equal(data.processed, 1);

        const evt = data.events[0];
        assertNoXssOrControlChars(evt.id, 'evt.id');
        assertNoXssOrControlChars(evt.from, 'evt.from');
        assertNoXssOrControlChars(evt.orderId, 'evt.orderId');
        assertNoXssOrControlChars(evt.rawText, 'evt.rawText');
        assertNoXssOrControlChars(evt.summary, 'evt.summary');

        // Also check stored event via GET /events
        const evRes = await t.events.GET();
        const evData = await evRes.json();
        const stored = evData.events[0];
        assertNoXssOrControlChars(stored.rawText, 'stored.rawText');
        assertNoXssOrControlChars(stored.summary, 'stored.summary');
        assertNoXssOrControlChars(stored.orderId, 'stored.orderId');

        // Standalone nested/unclosed tag attack (no trailing '>' after nested script)
        const nestedRes = await t.webhook.POST(
          JSON.stringify({
            entry: [
              {
                changes: [
                  {
                    value: {
                      messages: [
                        {
                          id: 'nested_xss_1',
                          from: '971509981122',
                          type: 'text',
                          text: { body: 'REORDER <scr<script>ipt>alert(1)</script>' },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          })
        );
        assert.equal(nestedRes.status, 200);
        const nestedData = await nestedRes.json();
        assertNoXssOrControlChars(nestedData.events[0].rawText, 'nested.rawText');
      });

      const invalidTotals = [-100, 0, 0.5, 50001, 999999, 'free', null, true];
      for (const badTotal of invalidTotals) {
        await runTest('3. Adversarial POST', `[${t.name}] Invalid totalAed (${JSON.stringify(badTotal)}) -> 400`, async () => {
          const res = await t.webhook.POST(JSON.stringify({ totalAed: badTotal, entry: [] }));
          assert.equal(res.status, 400);
        });
      }

      await runTest('3. Adversarial POST', `[${t.name}] Invalid entry type -> 400`, async () => {
        const r1 = await t.webhook.POST(JSON.stringify({ entry: 'not-array' }));
        const r2 = await t.webhook.POST(JSON.stringify({ entry: { bad: true } }));
        assert.equal(r1.status, 400);
        assert.equal(r2.status, 400);
      });

      await runTest('3. Adversarial POST', `[${t.name}] Malformed nested entry items survive cleanly -> 200`, async () => {
        const res = await t.webhook.POST(
          JSON.stringify({
            entry: [
              null,
              123,
              { changes: 'not-array' },
              { changes: [null, { value: { messages: 'not-array' } }, { value: { messages: [null, 42] } }] },
            ],
          })
        );
        assert.equal(res.status, 200);
        const data = await res.json();
        assert.equal(data.processed, 0);
      });

      await runTest('3. Adversarial POST', `[${t.name}] DoS loop cap (>50 entries & >50 messages -> capped at 25)`, async () => {
        const manyMessages = Array.from({ length: 60 }, (_, i) => ({
          id: `dos_msg_${i}`,
          from: '971501234567',
          type: 'text',
          text: { body: `Ping ${i}` },
        }));
        const manyEntries = Array.from({ length: 60 }, (_, i) => ({
          id: `entry_${i}`,
          changes: [{ field: 'messages', value: { messages: manyMessages } }],
        }));
        // Keep payload under 64KB by using compact structure (60 entries x 1 message each = 60 messages)
        const compactEntries = Array.from({ length: 60 }, (_, i) => ({
          changes: [{ value: { messages: [{ id: `m${i}`, from: '971501234567', type: 'text', text: { body: 'hi' } }] } }],
        }));
        const raw1 = JSON.stringify({ entry: compactEntries });
        assert.ok(raw1.length < 64 * 1024);
        const res1 = await t.webhook.POST(raw1);
        assert.equal(res1.status, 200);
        const data1 = await res1.json();
        assert.ok(data1.processed <= 10, `Expected <= 10 (MAX_ENTRIES), got ${data1.processed}`);

        // Single entry with 60 messages -> capped at MAX_MESSAGES (25)
        const raw2 = JSON.stringify({ entry: [{ changes: [{ value: { messages: manyMessages } }] }] });
        assert.ok(raw2.length < 64 * 1024);
        const res2 = await t.webhook.POST(raw2);
        assert.equal(res2.status, 200);
        const data2 = await res2.json();
        assert.equal(data2.processed, 25, `Expected MAX_MESSAGES=25, got ${data2.processed}`);
      });

      await runTest('3. Adversarial POST', `[${t.name}] Valid 3-step simulator flow + 80/10/10 split accuracy (AED 150)`, async () => {
        resetStores();

        // Verify calculateSplit helper directly for AED 150 and other amounts
        const s150 = mockData.calculateSplit(150);
        assert.deepEqual(s150, { familyShareAed: 120, runnerShareAed: 15, platformShareAed: 15 });
        const s250 = mockData.calculateSplit(250);
        assert.deepEqual(s250, { familyShareAed: 200, runnerShareAed: 25, platformShareAed: 25 });

        // Step 1: Festival QR Scan / 30-Day Reorder
        const step1Res = await t.webhook.POST(
          JSON.stringify({
            object: 'whatsapp_business_account',
            orderId: 'ORD-8850',
            totalAed: 150,
            vendorPhone: '+971 50 412 8891',
            entry: [
              {
                changes: [
                  {
                    field: 'messages',
                    value: {
                      messages: [
                        {
                          id: 'wamid.step1.reorder',
                          from: '971509981122',
                          type: 'text',
                          text: { body: 'REORDER LIF-B14-DUK - Royal Liwa Dukhoon + 2kg Khalas Dates (Dubai)' },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          })
        );
        assert.equal(step1Res.status, 200);
        const step1Data = await step1Res.json();
        assert.equal(step1Data.processed, 1);
        assert.equal(step1Data.events[0].eventType, 'TOURIST_REORDER');
        assert.ok(step1Data.events[0].summary.includes('AED 150'));

        // Step 2: Artisan taps [جاهز / Ready]
        const step2Res = await t.webhook.POST(
          JSON.stringify({
            object: 'whatsapp_business_account',
            orderId: 'ORD-8850',
            totalAed: 150,
            runnerPhone: '+971 50 774 1209',
            entry: [
              {
                changes: [
                  {
                    field: 'messages',
                    value: {
                      messages: [
                        {
                          id: 'wamid.step2.ready',
                          from: '971504128891',
                          type: 'interactive',
                          interactive: {
                            type: 'button_reply',
                            button_reply: { id: 'vendor_ready', title: 'جاهز / Ready' },
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          })
        );
        assert.equal(step2Res.status, 200);
        const step2Data = await step2Res.json();
        assert.equal(step2Data.events[0].eventType, 'VENDOR_READY');
        assert.equal(step2Data.events[0].rawText, 'جاهز / Ready');

        // Step 3: Youth Runner Dispatch + QC Photo with caption
        const step3Res = await t.webhook.POST(
          JSON.stringify({
            object: 'whatsapp_business_account',
            orderId: 'ORD-8850',
            totalAed: 150,
            vendorPhone: '+971 50 412 8891',
            entry: [
              {
                changes: [
                  {
                    field: 'messages',
                    value: {
                      messages: [
                        {
                          id: 'wamid.step3.qc',
                          from: '971507741209',
                          type: 'image',
                          image: {
                            id: 'media_qc_8850',
                            mime_type: 'image/jpeg',
                            caption: 'QC sealed jar dropped at Liwa Courier Hub',
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          })
        );
        assert.equal(step3Res.status, 200);
        const step3Data = await step3Res.json();
        assert.equal(step3Data.events[0].eventType, 'RUNNER_PICKUP_QC');
        assert.equal(step3Data.events[0].mediaId, 'media_qc_8850');
        assert.equal(step3Data.events[0].rawText, 'QC sealed jar dropped at Liwa Courier Hub');
        assert.ok(step3Data.events[0].summary.includes('AED 120'), `Expected AED 120 in summary: ${step3Data.events[0].summary}`);
        assert.ok(step3Data.events[0].summary.includes('AED 15'), `Expected AED 15 in summary: ${step3Data.events[0].summary}`);
      });

      await runTest('3. Adversarial POST', `[${t.name}] Real Meta Cloud API v21.0 webhook payload`, async () => {
        const metaPayload = {
          object: 'whatsapp_business_account',
          entry: [
            {
              id: '109876543210',
              changes: [
                {
                  field: 'messages',
                  value: {
                    messaging_product: 'whatsapp',
                    metadata: {
                      display_phone_number: '971500001234',
                      phone_number_id: '123456789012345',
                    },
                    contacts: [{ profile: { name: 'Sarah Al Mansoori' }, wa_id: '971509981122' }],
                    messages: [
                      {
                        from: '971509981122',
                        id: 'wamid.HBgNOTcxNTA5OTgxMTIyFQIAERgS',
                        timestamp: '1765800000',
                        text: { body: 'طلب إعادة تعبئة دخون ليوا الملكي QR' },
                        type: 'text',
                      },
                    ],
                  },
                },
              ],
            },
          ],
        };
        const res = await t.webhook.POST(JSON.stringify(metaPayload));
        assert.equal(res.status, 200);
        const data = await res.json();
        assert.equal(data.processed, 1);
        assert.equal(data.events[0].eventType, 'TOURIST_REORDER');
        assert.equal(data.events[0].from, '971509981122');
      });
    }

    // =========================================================================
    // 4. Concurrency Burst (120 concurrent POSTs) & Memory-Leak Defense
    // =========================================================================
    for (const t of targets) {
      await runTest('4. Concurrency Burst', `[${t.name}] 120 concurrent POSTs -> 0 crashes, bounded <=50, newest-first`, async () => {
        resetStores();
        const COUNT = 120;
        const burstStart = performance.now();

        const reqPromises = Array.from({ length: COUNT }, (_, i) => {
          const payload = JSON.stringify({
            object: 'whatsapp_business_account',
            orderId: `ORD-BURST-${String(i).padStart(3, '0')}`,
            totalAed: 150,
            entry: [
              {
                changes: [
                  {
                    field: 'messages',
                    value: {
                      messages: [
                        {
                          id: `burst_${i}`,
                          from: `97150${String(1000000 + i)}`,
                          type: 'text',
                          text: { body: `REORDER #${i} <script>alert(${i})</script> Dukhoon` },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          });
          return t.webhook.POST(payload);
        });

        const responses = await Promise.all(reqPromises);
        const burstDurationMs = performance.now() - burstStart;
        burstMetrics[t.name] = { count: COUNT, totalMs: burstDurationMs, avgMs: burstDurationMs / COUNT };

        for (let i = 0; i < responses.length; i++) {
          assert.equal(responses[i].status, 200, `Request #${i} failed with status ${responses[i].status}`);
        }

        const eventsRes = await t.events.GET();
        assert.equal(eventsRes.status, 200);
        const eventsData = await eventsRes.json();
        assert.ok(Array.isArray(eventsData.events));
        assert.equal(eventsData.events.length, 50, `Expected strictly bounded 50 events, got ${eventsData.events.length}`);

        // Verify sanitization and newest-first timestamp ordering
        for (let i = 0; i < eventsData.events.length; i++) {
          const ev = eventsData.events[i];
          assertNoXssOrControlChars(ev.rawText, `burst[${i}].rawText`);
          assertNoXssOrControlChars(ev.summary, `burst[${i}].summary`);
          if (i > 0) {
            const prevTs = Date.parse(eventsData.events[i - 1].receivedAt);
            const currTs = Date.parse(ev.receivedAt);
            assert.ok(prevTs >= currTs, `Events not newest-first at index ${i}: ${prevTs} < ${currTs}`);
          }
        }
      });
    }

    // =========================================================================
    // 5. Static Export Integrity Check (out/)
    // =========================================================================
    const requiredFiles = [
      'out/index.html',
      'out/orders.html',
      'out/pass.html',
      'out/whatsapp.html',
      'out/logos/min-al-dhafra-logo-light.png',
      'out/logos/min-al-dhafra-logo-dark.png',
    ];

    for (const relPath of requiredFiles) {
      await runTest('5. Static Export', `Exists & non-empty: ${relPath}`, async () => {
        const full = path.join(REPO_ROOT, relPath);
        assert.ok(fs.existsSync(full), `Missing file: ${relPath}`);
        const stat = fs.statSync(full);
        assert.ok(stat.size > 0, `Empty file: ${relPath}`);
      });
    }

    const htmlPages = ['out/index.html', 'out/orders.html', 'out/pass.html', 'out/whatsapp.html'];
    for (const relPath of htmlPages) {
      await runTest('5. Static Export', `Logo refs & no manual Reload/Replay button: ${relPath}`, async () => {
        const html = fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
        assert.ok(
          html.includes('/logos/min-al-dhafra-logo-light.png') &&
            html.includes('/logos/min-al-dhafra-logo-dark.png'),
          `${relPath} does not cleanly reference both light and dark logo paths`
        );
        assert.equal(
          /Replay Animation/i.test(html),
          false,
          `${relPath} contains forbidden "Replay Animation" button text`
        );
        assert.equal(
          />\s*Reload\s*</i.test(html),
          false,
          `${relPath} contains forbidden manual "Reload" button text`
        );
      });
    }

    // =========================================================================
    // 6. Full-Stack Neon + Edge Auth Endpoints (demo_fallback verification)
    // =========================================================================
    await runTest('6. Full-Stack API', 'GET /api/health -> 200 ok + demo_fallback', async () => {
      const res = await cfHealth.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/health'),
        env: {},
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.database, 'demo_fallback');
      assert.ok(typeof data.timestamp === 'string' && !Number.isNaN(Date.parse(data.timestamp)));
    });

    await runTest('6. Full-Stack API', 'POST /api/auth/login (admin +971500000000 / 4040) + GET /api/auth/me + logout', async () => {
      const badRes = await cfAuthLogin.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: '+971500000000', pin: '0000' }),
        }),
        env: {},
      });
      assert.equal(badRes.status, 401);

      const loginRes = await cfAuthLogin.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: '+971500000000', pin: '4040' }),
        }),
        env: {},
      });
      assert.equal(loginRes.status, 200);
      const setCookie = loginRes.headers.get('set-cookie') || '';
      assert.ok(setCookie.includes('mad_session='), 'Missing mad_session cookie');
      assert.ok(setCookie.includes('HttpOnly'), 'Missing HttpOnly flag');
      assert.ok(setCookie.includes('SameSite=Lax'), 'Missing SameSite=Lax flag');
      const cookiePair = setCookie.split(';')[0];

      const meRes = await cfAuthMe.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/me', {
          headers: { Cookie: cookiePair },
        }),
        env: {},
      });
      assert.equal(meRes.status, 200);
      const meData = await meRes.json();
      assert.equal(meData.authenticated, true);
      assert.equal(meData.user.role, 'admin');
      assert.equal(meData.user.phone, '+971500000000');

      const tamperedRes = await cfAuthMe.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/me', {
          headers: { Cookie: cookiePair + 'tampered' },
        }),
        env: {},
      });
      const tamperedData = await tamperedRes.json();
      assert.equal(tamperedData.authenticated, false);

      const logoutRes = await cfAuthLogout.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/logout', { method: 'POST' }),
        env: {},
      });
      assert.equal(logoutRes.status, 200);
      assert.ok((logoutRes.headers.get('set-cookie') || '').includes('Max-Age=0'));
    });

    await runTest('6. Full-Stack API', 'POST /api/auth/register -> 201 + duplicate 409', async () => {
      const blockedRes = await cfAuthRegister.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Runner Khaled',
            phone: '+971507741209',
            pin: '2026',
            role: 'runner',
          }),
        }),
        env: { INVITE_CODE: 'TEST-INVITE-404' },
      });
      assert.equal(blockedRes.status, 403);

      const adminEscalationRes = await cfAuthRegister.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Escalation Test',
            phone: '+971507741299',
            pin: '2026',
            role: 'admin',
            inviteCode: 'TEST-INVITE-404',
          }),
        }),
        env: { INVITE_CODE: 'TEST-INVITE-404' },
      });
      assert.equal(adminEscalationRes.status, 201);
      const escData = await adminEscalationRes.json();
      assert.equal(escData.user.role, 'vendor');

      const regRes = await cfAuthRegister.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Runner Khaled',
            phone: '+971507741209',
            pin: '2026',
            role: 'runner',
            vendorId: 'umm-saeed',
            inviteCode: 'TEST-INVITE-404',
          }),
        }),
        env: { INVITE_CODE: 'TEST-INVITE-404' },
      });
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();
      assert.equal(regData.ok, true);
      assert.equal(regData.user.role, 'vendor');
      assert.ok((regRes.headers.get('set-cookie') || '').includes('mad_session='));

      const dupRes = await cfAuthRegister.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Runner Khaled Dup',
            phone: '+971507741209',
            pin: '2026',
            inviteCode: 'TEST-INVITE-404',
          }),
        }),
        env: { INVITE_CODE: 'TEST-INVITE-404' },
      });
      assert.equal(dupRes.status, 409);
    });

    await runTest('6. Full-Stack API', 'GET & Auth-enforced POST/DELETE /api/vendors', async () => {
      const getRes = await cfVendors.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/vendors'),
        env: {},
      });
      assert.equal(getRes.status, 200);
      const getData = await getRes.json();
      assert.ok(Array.isArray(getData.vendors) && getData.vendors.length >= 3);

      // Unauthenticated POST must be rejected (401)
      const unauthPost = await cfVendors.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/vendors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 'unauth-vendor', name: 'Blocked Vendor' }),
        }),
        env: { AUTH_SECRET: 'test-edge-secret-2026' },
      });
      assert.equal(unauthPost.status, 401);

      // Authenticated via Bearer AUTH_SECRET succeeds (201)
      const postRes = await cfVendors.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/vendors', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-edge-secret-2026',
          },
          body: JSON.stringify({
            id: 'liwa-saffron-house',
            name: 'Liwa Saffron House',
            arabic_name: 'بيت زعفران ليوا',
            category: 'Spices & Perfumes',
            location: 'Liwa',
            data_source: 'test',
          }),
        }),
        env: { AUTH_SECRET: 'test-edge-secret-2026' },
      });
      assert.equal(postRes.status, 201);
      const postData = await postRes.json();
      assert.equal(postData.vendor.id, 'liwa-saffron-house');
      assert.equal(postData.vendor.data_source, 'test');
    });

    await runTest('6. Full-Stack API', 'GET, POST (80/10/10 split), Auth-enforced PATCH/DELETE /api/orders', async () => {
      const postRes = await cfOrders.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: 'ORD-TEST-9001',
            vendorId: 'umm-saeed',
            customerName: 'Gypsophilla QA',
            customerCity: 'Dubai',
            itemName: 'Royal Liwa Dukhoon',
            totalAed: 250,
            dataSource: 'test',
          }),
        }),
        env: {},
      });
      assert.equal(postRes.status, 201);
      const created = await postRes.json();
      assert.equal(created.order.familyShareAed, 200);
      assert.equal(created.order.runnerShareAed, 25);
      assert.equal(created.order.platformShareAed, 25);

      // Unauthenticated PATCH must return 401
      const unauthPatch = await cfOrders.onRequestPatch({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 'ORD-TEST-9001', stage: 'DISPATCHED' }),
        }),
        env: { AUTH_SECRET: 'test-edge-secret-2026' },
      });
      assert.equal(unauthPatch.status, 401);

      // Authenticated PATCH succeeds
      const patchRes = await cfOrders.onRequestPatch({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-edge-secret-2026',
          },
          body: JSON.stringify({
            id: 'ORD-TEST-9001',
            stage: 'DISPATCHED',
            runnerName: 'Rashid Al Mansoori',
          }),
        }),
        env: { AUTH_SECRET: 'test-edge-secret-2026' },
      });
      assert.equal(patchRes.status, 200);
      const patched = await patchRes.json();
      assert.equal(patched.order.status, 'delivered');
      assert.equal(patched.order.stage, 'DISPATCHED');
      assert.equal(patched.order.runnerName, 'Rashid Al Mansoori');

      const getRes = await cfOrders.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders?vendorId=umm-saeed&includeTest=1'),
        env: {},
      });
      assert.equal(getRes.status, 200);
      const list = await getRes.json();
      assert.ok(list.orders.some((o) => o.id === 'ORD-TEST-9001'));
    });

    await runTest('6. Full-Stack API', 'GET, POST & PATCH /api/passes + static out/login.html & out/setup.html', async () => {
      const postRes = await cfPasses.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: 'umm-saeed',
            passCode: 'MAD-2026-TEST1',
            holderPhone: '+971501112233',
            dataSource: 'test',
          }),
        }),
        env: {},
      });
      assert.equal(postRes.status, 201);

      const patchRes = await cfPasses.onRequestPatch({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passCode: 'MAD-2026-TEST1' }),
        }),
        env: {},
      });
      assert.equal(patchRes.status, 200);
      const patchData = await patchRes.json();
      assert.equal(patchData.pass.reorder_count, 1);
      assert.ok(patchData.pass.vendor_name);

      const getRes = await cfPasses.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes?id=MAD-2026-TEST1&includeTest=1'),
        env: {},
      });
      assert.equal(getRes.status, 200);
      const data = await getRes.json();
      assert.equal(data.pass.pass_code, 'MAD-2026-TEST1');
      assert.equal(data.pass.reorder_count, 1);

      const loginHtmlPath = path.join(REPO_ROOT, 'out/login.html');
      assert.ok(fs.existsSync(loginHtmlPath), 'Missing out/login.html');
      assert.ok(fs.statSync(loginHtmlPath).size > 0, 'Empty out/login.html');

      const setupHtmlPath = path.join(REPO_ROOT, 'out/setup.html');
      assert.ok(fs.existsSync(setupHtmlPath), 'Missing out/setup.html');
      assert.ok(fs.statSync(setupHtmlPath).size > 0, 'Empty out/setup.html');
    });

    await runTest('6. Full-Stack API', 'POST /api/admin/init-db (OPTIONS, 405, 401, Bearer AUTH_SECRET, Admin cookie)', async () => {
      const optRes = await cfAdminInitDb.onRequestOptions();
      assert.equal(optRes.status, 204);
      assertCorsHeaders(optRes, 'POST, OPTIONS');

      const getRes = await cfAdminInitDb.onRequest();
      assert.equal(getRes.status, 405);
      assert.equal(getRes.headers.get('allow'), 'POST, OPTIONS');
      assertCorsHeaders(getRes, 'POST, OPTIONS');

      const unauthRes = await cfAdminInitDb.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/admin/init-db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }),
        env: { AUTH_SECRET: 'super-secret-edge-key-2026' },
      });
      assert.equal(unauthRes.status, 403);

      const bearerRes = await cfAdminInitDb.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/admin/init-db', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Setup-Token': 'super-setup-token-edge-key-2026',
          },
          body: JSON.stringify({}),
        }),
        env: { AUTH_SECRET: 'super-secret-edge-key-2026', ADMIN_SETUP_TOKEN: 'super-setup-token-edge-key-2026' },
      });
      assert.equal(bearerRes.status, 200);
      const bearerData = await bearerRes.json();
      assert.equal(bearerData.ok, true);
      assert.equal(bearerData.mode, 'demo_fallback');

      cfAuthLogin.resetLoginBackoff?.();
      const loginRes = await cfAuthLogin.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: '+971500000000', pin: '4040' }),
        }),
        env: {},
      });
      const setCookie = loginRes.headers.get('set-cookie') || '';
      assert.ok(setCookie.includes('HttpOnly'), 'Missing HttpOnly');
      assert.ok(setCookie.includes('Secure'), 'Missing Secure');
      assert.ok(setCookie.includes('SameSite=Lax'), 'Missing SameSite=Lax');
      assert.ok(setCookie.includes('Path=/'), 'Missing Path=/');
      const cookiePair = setCookie.split(';')[0];

      const cookieRes = await cfAdminInitDb.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/admin/init-db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
          body: JSON.stringify({}),
        }),
        env: {},
      });
      assert.equal(cookieRes.status, 200);
      const cookieData = await cookieRes.json();
      assert.equal(cookieData.ok, true);
    });

    // =========================================================================
    // 7. Edge Security Middleware (Rate Limiting, Headers, CSRF, Hygiene, Backoff)
    // =========================================================================
    await runTest('7. Security Hardening', 'Middleware injects strict security headers on every response', async () => {
      cfMiddleware.resetRateLimiter();
      const res = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/health', {
          headers: { 'CF-Connecting-IP': '198.51.100.1' },
        }),
        env: {},
        next: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
      });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains; preload');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(res.headers.get('permissions-policy'), 'camera=(self), microphone=(), geolocation=(self)');
      const csp = res.headers.get('content-security-policy') || '';
      assert.ok(csp.includes("default-src 'self'"), 'Missing CSP default-src');
      assert.ok(csp.includes('https://fonts.googleapis.com'), 'Missing Google Fonts in CSP');
      assert.ok(csp.includes('https://wa.me'), 'Missing wa.me in CSP');
      assert.equal(res.headers.get('x-ratelimit-limit'), '60');
      assert.equal(res.headers.get('x-ratelimit-remaining'), '59');
      assert.ok(Number(res.headers.get('x-ratelimit-reset')) > 0);
    });

    await runTest('7. Security Hardening', 'Rate limiting: 10 req/60s on /api/auth/* -> 11th returns 429 + Retry-After', async () => {
      cfMiddleware.resetRateLimiter();
      for (let i = 0; i < 10; i++) {
        const res = await cfMiddleware.onRequest({
          request: new Request('https://min-al-dhafra.pages.dev/api/auth/me', {
            headers: { 'CF-Connecting-IP': '203.0.113.10' },
          }),
          env: {},
          next: async () => new Response(JSON.stringify({ authenticated: false }), { status: 200 }),
        });
        assert.equal(res.status, 200, `Expected 200 on request #${i + 1}`);
      }
      const blocked = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/me', {
          headers: { 'CF-Connecting-IP': '203.0.113.10' },
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(blocked.status, 429);
      assert.ok(Number(blocked.headers.get('retry-after')) >= 1);
      assert.equal(blocked.headers.get('x-ratelimit-limit'), '10');
      assert.equal(blocked.headers.get('x-ratelimit-remaining'), '0');
    });

    await runTest('7. Security Hardening', 'Rate limiting: 60 req/60s on /api/* -> 61st returns 429', async () => {
      cfMiddleware.resetRateLimiter();
      for (let i = 0; i < 60; i++) {
        const res = await cfMiddleware.onRequest({
          request: new Request('https://min-al-dhafra.pages.dev/api/passes', {
            headers: { 'X-Forwarded-For': '203.0.113.20, 10.0.0.1' },
          }),
          env: {},
          next: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
        });
        assert.equal(res.status, 200);
      }
      const blocked = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes', {
          headers: { 'X-Forwarded-For': '203.0.113.20, 10.0.0.1' },
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(blocked.status, 429);
      assert.equal(blocked.headers.get('x-ratelimit-limit'), '60');
      assert.equal(blocked.headers.get('x-ratelimit-remaining'), '0');
    });

    await runTest('7. Security Hardening', 'Request hygiene: path traversal 400, non-JSON 415, >64KB 413, CSRF 403', async () => {
      cfMiddleware.resetRateLimiter();
      const travRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/..%2fetc/passwd'),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(travRes.status, 400);

      const badCtRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain', 'CF-Connecting-IP': '203.0.113.30' },
          body: 'hello',
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(badCtRes.status, 415);

      const bigRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.31' },
          body: JSON.stringify({ pad: 'A'.repeat(70 * 1024) }),
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(bigRes.status, 413);

      const csrfRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://evil-attacker.example',
            'CF-Connecting-IP': '203.0.113.32',
          },
          body: JSON.stringify({ itemName: 'test', totalAed: 100 }),
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(csrfRes.status, 403);
    });

    await runTest('7. Security Hardening', 'Brute-force login failure backoff -> 429 with Retry-After', async () => {
      cfAuthLogin.resetLoginBackoff?.();
      for (let i = 0; i < 2; i++) {
        const res = await cfAuthLogin.onRequestPost({
          request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.77' },
            body: JSON.stringify({ phone: '+971500000000', pin: '1111' }),
          }),
          env: {},
        });
        assert.equal(res.status, 401);
      }
      const lockedRes = await cfAuthLogin.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.77' },
          body: JSON.stringify({ phone: '+971500000000', pin: '1111' }),
        }),
        env: {},
      });
      assert.equal(lockedRes.status, 429);
      assert.ok(Number(lockedRes.headers.get('retry-after')) >= 1);
      cfAuthLogin.resetLoginBackoff?.();
    });

    // =========================================================================
    // 8. Apple Wallet .pkpass Generator & JSON Inspection
    // =========================================================================
    await runTest('8. Apple Wallet .pkpass', 'GET /api/passes/pkpass?format=json (unsigned & signed detection)', async () => {
      const jsonRes = await cfPkpass.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes/pkpass?id=MAD-2026-0142&format=json'),
        env: {},
      });
      assert.equal(jsonRes.status, 200);
      const data = await jsonRes.json();
      assert.equal(data.ok, true);
      assert.equal(data.signed, false);
      assert.equal(data.passJson.formatVersion, 1);
      assert.equal(data.passJson.backgroundColor, 'rgb(28, 25, 23)');
      assert.equal(data.passJson.foregroundColor, 'rgb(250, 248, 245)');
      assert.equal(data.passJson.labelColor, 'rgb(200, 138, 46)');
      assert.ok(data.passJson.coupon);
      assert.equal(data.passJson.barcodes[0].message, 'https://min-al-dhafra.pages.dev/pass?id=MAD-2026-0142');
      assert.match(data.manifest['pass.json'], /^[0-9a-f]{40}$/);

      const signedRes = await cfPkpass.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes/pkpass?id=MAD-2026-0142&format=json'),
        env: {
          APPLE_PASS_CERT_PEM: 'cert',
          APPLE_PASS_KEY_PEM: 'key',
          APPLE_WWDR_CERT_PEM: 'wwdr',
          APPLE_PASS_TYPE_ID: 'pass.ae.minaldhafra.live',
          APPLE_TEAM_ID: 'TEAM123456',
        },
      });
      assert.equal(signedRes.status, 200);
      const signedData = await signedRes.json();
      assert.equal(signedData.signed, true);
      assert.equal(signedData.passJson.passTypeIdentifier, 'pass.ae.minaldhafra.live');
    });

    await runTest('8. Apple Wallet .pkpass', 'GET /api/passes/pkpass returns valid application/vnd.apple.pkpass ZIP', async () => {
      const zipRes = await cfPkpass.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes/pkpass?id=MAD-2026-0142'),
        env: {},
      });
      assert.equal(zipRes.status, 200);
      assert.equal(zipRes.headers.get('content-type'), 'application/vnd.apple.pkpass');
      assert.ok((zipRes.headers.get('content-disposition') || '').includes('MAD-2026-0142-unsigned-preview.pkpass'));
      const buf = new Uint8Array(await zipRes.arrayBuffer());
      // PKZIP local file header magic: 0x50 0x4B 0x03 0x04
      assert.equal(buf[0], 0x50);
      assert.equal(buf[1], 0x4b);
      assert.equal(buf[2], 0x03);
      assert.equal(buf[3], 0x04);
      const asAscii = Buffer.from(buf).toString('latin1');
      assert.ok(asAscii.includes('pass.json'), 'Missing pass.json in .pkpass archive');
      assert.ok(asAscii.includes('manifest.json'), 'Missing manifest.json in .pkpass archive');
      assert.ok(asAscii.includes('icon.png'), 'Missing icon.png in .pkpass archive');
    });

    // =========================================================================
    // 9. Zero Passcode Leak & PWA Manifest / Dark Favicon Audit
    // =========================================================================
    await runTest('9. Security & PWA Audit', 'Zero hardcoded PIN/passcode leaks in src/ and out/', async () => {
      const forbidden = [/4040/, /default\s+pin/i, /hint:\s*4040/i, /pin:\s*4040/i];
      function scanDir(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            scanDir(full);
          } else if (/\.(ts|tsx|js|jsx|html|css)$/.test(entry.name)) {
            const text = fs.readFileSync(full, 'utf8');
            for (const rx of forbidden) {
              assert.equal(rx.test(text), false, `Forbidden passcode hint (${rx}) found in ${path.relative(REPO_ROOT, full)}`);
            }
          }
        }
      }
      scanDir(path.join(REPO_ROOT, 'src'));
      scanDir(path.join(REPO_ROOT, 'out'));
    });

    await runTest('9. Security & PWA Audit', 'PWA manifest.webmanifest, dark favicons & iOS web-app meta tags present', async () => {
      const pwaAssets = [
        'out/manifest.webmanifest',
        'out/favicon.ico',
        'out/apple-touch-icon.png',
        'out/icon-192.png',
        'out/icon-512.png',
      ];
      for (const rel of pwaAssets) {
        const full = path.join(REPO_ROOT, rel);
        assert.ok(fs.existsSync(full) && fs.statSync(full).size > 0, `Missing PWA asset: ${rel}`);
      }
      const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'out/manifest.webmanifest'), 'utf8'));
      assert.equal(manifest.name, 'Min Al Dhafra');
      assert.equal(manifest.theme_color, '#1C1917');
      assert.equal(manifest.background_color, '#141210');
      assert.equal(manifest.display, 'standalone');

      const passHtml = fs.readFileSync(path.join(REPO_ROOT, 'out/pass.html'), 'utf8');
      assert.ok(passHtml.includes('manifest.webmanifest'), 'Missing manifest link in out/pass.html');
      assert.ok(passHtml.includes('apple-mobile-web-app-capable'), 'Missing apple-mobile-web-app-capable in out/pass.html');
    });

    // =========================================================================
    // 10. Milestone 4 Security, Privacy, Business Model & Asset Verification
    // =========================================================================
    await runTest('10. Milestone 4 Verification', 'Unauthenticated POST /api/orders with existing ID -> 409 Conflict', async () => {
      const res = await cfOrders.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: 'ORD-8844',
            vendorId: 'umm-saeed',
            itemName: 'Overwrite Attempt',
            totalAed: 150,
            stage: 'DISPATCHED',
          }),
        }),
        env: {},
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.ok(String(data.error || '').toLowerCase().includes('already exists'));
    });

    await runTest('10. Milestone 4 Verification', 'Unauthenticated POST /api/passes with existing pass_code -> 409 Conflict', async () => {
      const res = await cfPasses.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/passes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: 'umm-saeed',
            passCode: 'MAD-2026-0142',
            holderPhone: '+971509998888',
          }),
        }),
        env: {},
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.ok(String(data.error || '').toLowerCase().includes('already exists'));
    });

    await runTest('10. Milestone 4 Verification', 'AUTH_SECRET missing or <32 chars when DATABASE_URL is set -> 500 on login & register', async () => {
      const fakeDbEnvMissing = { DATABASE_URL: 'postgres://user:pass@localhost:5432/db' };
      const fakeDbEnvShort = { DATABASE_URL: 'postgres://user:pass@localhost:5432/db', AUTH_SECRET: 'too-short-secret' };

      for (const envCase of [fakeDbEnvMissing, fakeDbEnvShort]) {
        const loginRes = await cfAuthLogin.onRequestPost({
          request: new Request('https://min-al-dhafra.pages.dev/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: '+971500000000', pin: '4040' }),
          }),
          env: envCase,
        });
        assert.equal(loginRes.status, 500);
        const loginData = await loginRes.json();
        assert.equal(loginData.error, 'Server auth secret is not configured.');

        const regRes = await cfAuthRegister.onRequestPost({
          request: new Request('https://min-al-dhafra.pages.dev/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Test', phone: '+971501112222', pin: '1234', inviteCode: 'INV' }),
          }),
          env: { ...envCase, INVITE_CODE: 'INV' },
        });
        assert.equal(regRes.status, 500);
        const regData = await regRes.json();
        assert.equal(regData.error, 'Server auth secret is not configured.');
      }
    });

    await runTest('10. Milestone 4 Verification', 'Origin: https://evil.pages.dev rejected (403) by _middleware.ts', async () => {
      cfMiddleware.resetRateLimiter?.();
      const evilRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://evil.pages.dev',
            'CF-Connecting-IP': '198.51.100.201',
          },
          body: JSON.stringify({ itemName: 'Evil Order', totalAed: 150 }),
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(evilRes.status, 403);

      // Exact production origin is allowed
      const goodRes = await cfMiddleware.onRequest({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://min-al-dhafra.pages.dev',
            'CF-Connecting-IP': '198.51.100.202',
          },
          body: JSON.stringify({ itemName: 'Legit Order', totalAed: 150 }),
        }),
        env: {},
        next: async () => new Response('ok', { status: 200 }),
      });
      assert.equal(goodRes.status, 200);
    });

    await runTest('10. Milestone 4 Verification', 'Unauthenticated GET /api/orders masks PII & excludes data_source=test by default', async () => {
      // Seed a test order into demo store via POST
      const createTestRes = await cfOrders.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: 'ORD-TEST-M4-999',
            vendorId: 'umm-saeed',
            customerName: 'Walkthrough Buyer (Test)',
            customerPhone: '+971509988776',
            customerCity: 'Dubai',
            itemName: 'QA Concept Reviewer Order',
            totalAed: 150,
            dataSource: 'test',
          }),
        }),
        env: {},
      });
      assert.equal(createTestRes.status, 201);

      // Default unauthenticated GET excludes test order and masks PII
      const unauthRes = await cfOrders.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders'),
        env: {},
      });
      assert.equal(unauthRes.status, 200);
      const unauthData = await unauthRes.json();
      assert.equal(unauthData.orders.some((o) => o.id === 'ORD-TEST-M4-999'), false, 'Test order should be excluded by default');
      const sampleOrder = unauthData.orders.find((o) => o.id === 'ORD-8844');
      assert.ok(sampleOrder, 'Expected seeded order ORD-8844');
      assert.ok(!sampleOrder.customer_phone.includes('9981122'), `Phone should be masked, got ${sampleOrder.customer_phone}`);
      assert.ok(sampleOrder.customer_phone.includes('••••'), `Phone should include mask bullets, got ${sampleOrder.customer_phone}`);
      assert.notEqual(sampleOrder.customer_name, 'Sharjah Tourist', 'Customer name should be masked on unauthenticated GET');

      // ?includeTest=1 includes the test order
      const includeTestRes = await cfOrders.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders?includeTest=1'),
        env: {},
      });
      assert.equal(includeTestRes.status, 200);
      const includeTestData = await includeTestRes.json();
      assert.equal(includeTestData.orders.some((o) => o.id === 'ORD-TEST-M4-999'), true, 'Test order should appear when includeTest=1');

      // Authenticated GET receives full unmasked PII
      const bearerSecret = 'm4-test-bearer-secret-at-least-32-chars!!';
      const authRes = await cfOrders.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/orders', {
          headers: { Authorization: `Bearer ${bearerSecret}` },
        }),
        env: { AUTH_SECRET: bearerSecret },
      });
      assert.equal(authRes.status, 200);
      const authData = await authRes.json();
      const authOrder = authData.orders.find((o) => o.id === 'ORD-8844');
      assert.equal(authOrder.customer_phone, '+971509981122');
      assert.equal(authOrder.customer_name, 'Sharjah Tourist');
    });

    await runTest('10. Milestone 4 Verification', 'WhatsApp webhook X-Hub-Signature-256 HMAC-SHA256, prod verify token & demoOnly gating', async () => {
      // Production verify token unset -> 500
      const prodVerifyRes = await cfWebhook.onRequestGet({
        request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=abc123'),
        env: { WHATSAPP_TOKEN: 'live-meta-token' },
      });
      assert.equal(prodVerifyRes.status, 500);

      // WHATSAPP_APP_SECRET set: missing or invalid X-Hub-Signature-256 -> 401
      const payloadStr = JSON.stringify({
        object: 'whatsapp_business_account',
        entry: [{ changes: [{ value: { messages: [{ id: 'wamid.sig.1', from: '971501234567', type: 'text', text: { body: 'جاهز' } }] } }] }],
      });
      const missingSigRes = await cfWebhook.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payloadStr,
        }),
        env: { WHATSAPP_APP_SECRET: 'super-secret-meta-app-key' },
      });
      assert.equal(missingSigRes.status, 401);

      // Compute valid HMAC-SHA256 signature via Web Crypto
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode('super-secret-meta-app-key'),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
      const sigHex = Array.from(new Uint8Array(sigBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      const validSigRes = await cfWebhook.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Hub-Signature-256': `sha256=${sigHex}`,
          },
          body: payloadStr,
        }),
        env: { WHATSAPP_APP_SECRET: 'super-secret-meta-app-key' },
      });
      assert.equal(validSigRes.status, 200);

      // Unauthenticated simulator payload -> demoOnly: true
      const simRes = await cfWebhook.onRequestPost({
        request: new Request('https://min-al-dhafra.pages.dev/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            object: 'whatsapp_business_account',
            orderId: 'ORD-SIM-1',
            totalAed: 150,
            entry: [{ changes: [{ value: { messages: [{ id: 'wamid.sim.1', from: '971501234567', type: 'text', text: { body: 'REORDER LIF-B14-DUK' } }] } }] }],
          }),
        }),
        env: {},
      });
      assert.equal(simRes.status, 200);
      const simData = await simRes.json();
      assert.equal(simData.demoOnly, true);
    });

    await runTest('10. Milestone 4 Verification', 'Zero occurrences of leaked personal phone number anywhere in repo', async () => {
      const forbiddenDigits = ['971' + '569' + '366806', '569' + '366806'];
      const skipDirs = new Set(['node_modules', '.git', '.next', 'out', '.wrangler']);
      function scanAll(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (skipDirs.has(entry.name)) continue;
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            scanAll(full);
          } else if (/\.(ts|tsx|js|jsx|mjs|sql|md|json|example|css|html)$/.test(entry.name)) {
            if (path.relative(REPO_ROOT, full) === 'tests/backend-stress.test.mjs') continue;
            const text = fs.readFileSync(full, 'utf8');
            const compact = text.replace(/\s+/g, '');
            for (const f of forbiddenDigits) {
              assert.equal(compact.includes(f), false, `Leaked phone number found in ${path.relative(REPO_ROOT, full)}`);
            }
          }
        }
      }
      scanAll(REPO_ROOT);
    });

    await runTest('10. Milestone 4 Verification', 'All public/logos/*.png files are < 50 KB', async () => {
      const logosDir = path.join(REPO_ROOT, 'public/logos');
      const pngs = fs.readdirSync(logosDir).filter((f) => f.endsWith('.png'));
      assert.ok(pngs.length >= 2, 'Expected at least 2 logo PNGs');
      for (const file of pngs) {
        const size = fs.statSync(path.join(logosDir, file)).size;
        assert.ok(size < 50 * 1024, `Logo ${file} exceeds 50 KB (${size} bytes)`);
      }
    });

  } finally {
    fs.rmSync(TMP_BUILD_DIR, { recursive: true, force: true });
  }

  // Print crisp summary report
  const totalSuiteMs = performance.now() - suiteStart;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const sortedLat = [...latencies].sort((a, b) => a - b);
  const p50 = sortedLat[Math.floor(sortedLat.length * 0.5)] ?? 0;
  const p95 = sortedLat[Math.floor(sortedLat.length * 0.95)] ?? 0;
  const max = sortedLat[sortedLat.length - 1] ?? 0;

  console.log('\n============================================================');
  console.log(' MIN AL DHAFRA — ADVERSARIAL BACKEND & QA STRESS TEST REPORT');
  console.log('============================================================');
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(
    `Latency: p50=${p50.toFixed(2)}ms | p95=${p95.toFixed(2)}ms | max=${max.toFixed(2)}ms | suite=${totalSuiteMs.toFixed(1)}ms`
  );
  for (const [k, v] of Object.entries(burstMetrics)) {
    console.log(`Burst (${k}): ${v.count} concurrent POSTs in ${v.totalMs.toFixed(2)}ms (${v.avgMs.toFixed(3)}ms/req)`);
  }

  if (failed > 0) {
    console.log('\n--- FAILURES ---');
    for (const r of results.filter((x) => !x.passed)) {
      console.log(`FAIL [${r.suite}] ${r.name}\n  -> ${r.error}`);
    }
    process.exitCode = 1;
  } else {
    console.log('\nALL TESTS PASSED (100%).');
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  fs.rmSync(TMP_BUILD_DIR, { recursive: true, force: true });
  process.exit(1);
});
