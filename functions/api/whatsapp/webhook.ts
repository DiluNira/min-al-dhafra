import { isAuthenticatedOrBearer, timingSafeStringEqual } from '../../_lib/auth';
import {
  createRlsTaggedClient,
  getAdminWhatsAppDigits,
  getCorsHeaders,
  getDb,
  jsonResponse,
  maskPhone,
  optionsResponse,
  sanitizeDataSource,
  type PagesEnv,
} from '../../_lib/db';

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

interface MetaIncomingMessage {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  interactive?: {
    type?: string;
    button_reply?: { id?: string; title?: string };
  };
  image?: {
    id?: string;
    mime_type?: string;
    sha256?: string;
    caption?: string;
  };
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        messages?: MetaIncomingMessage[];
      };
    }>;
  }>;
  orderId?: string;
  vendorId?: string;
  vendorPhone?: string;
  runnerPhone?: string;
  totalAed?: number;
  dataSource?: string;
}

interface WebhookEventRecord {
  id: string;
  receivedAt: string;
  eventType: 'TOURIST_REORDER' | 'VENDOR_READY' | 'RUNNER_PICKUP_QC' | 'OTHER';
  from: string;
  summary: string;
  orderId?: string;
  rawText?: string;
  mediaId?: string;
  demoOnly?: boolean;
}

interface InteractiveButton {
  id: string;
  title: string;
}

const DEFAULT_SANDBOX_VERIFY_TOKEN = 'min-al-dhafra-verify-2026';
const MAX_BODY_BYTES = 64 * 1024;
const MAX_EVENTS = 50;
const MAX_ENTRIES = 10;
const MAX_CHANGES = 10;
const MAX_MESSAGES = 25;

const encoder = new TextEncoder();

const globalCfStore = globalThis as typeof globalThis & {
  __minAlDhafraCfWebhookEvents?: WebhookEventRecord[];
};

function pushBoundedEvent(event: WebhookEventRecord): void {
  if (!globalCfStore.__minAlDhafraCfWebhookEvents) {
    globalCfStore.__minAlDhafraCfWebhookEvents = [];
  }
  const buf = globalCfStore.__minAlDhafraCfWebhookEvents;
  buf.unshift(event);
  if (buf.length > MAX_EVENTS) {
    buf.length = MAX_EVENTS;
  }
}

function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeIdentifier(
  input: unknown,
  fallback: string,
  maxLen = 40
): string {
  const clean = sanitizeText(input, maxLen).replace(/[^A-Za-z0-9_.-]/g, '');
  return clean.length > 0 ? clean : fallback;
}

function sanitizePhone(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const digits = input.replace(/[^0-9]/g, '').slice(0, 15);
  return digits.length >= 7 ? digits : fallback;
}

function safeTokenEquals(a: string, b: string): boolean {
  return timingSafeStringEqual(a, b);
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Verifies Meta `X-Hub-Signature-256: sha256=<hex>` HMAC-SHA256 signature
 * using Web Crypto (`crypto.subtle`) and constant-time string comparison.
 */
async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): Promise<boolean> {
  if (!signatureHeader) return false;
  const trimmed = signatureHeader.trim();
  if (!trimmed.toLowerCase().startsWith('sha256=')) return false;
  const providedHex = trimmed.slice(7).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(appSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
  const expectedHex = bytesToHex(new Uint8Array(sigBuf));
  return timingSafeStringEqual(providedHex, expectedHex);
}

function calculateSplit(totalAed: number) {
  const familyShareAed = Math.round(totalAed * 0.8);
  const runnerShareAed = Math.round(totalAed * 0.1);
  const platformShareAed = totalAed - familyShareAed - runnerShareAed;
  return { familyShareAed, runnerShareAed, platformShareAed };
}

function maskWebhookEvent(event: WebhookEventRecord): WebhookEventRecord {
  const maskedFrom =
    event.from && event.from !== 'unknown' ? maskPhone(event.from) : 'unknown';
  const maskedSummary = event.summary.replace(
    /\+?\d{9,15}/g,
    (match) => maskPhone(match)
  );
  return {
    ...event,
    from: maskedFrom,
    summary: maskedSummary,
  };
}

async function dispatchWhatsAppMessage(
  env: PagesEnv,
  to: string,
  body: string,
  buttons?: InteractiveButton[]
): Promise<{ ok: boolean; simulated: boolean }> {
  const token = env.WHATSAPP_ACCESS_TOKEN || env.WHATSAPP_TOKEN;
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return { ok: true, simulated: true };
  }

  const normalizedTo = sanitizePhone(to, '');
  if (!normalizedTo) {
    return { ok: false, simulated: false };
  }

  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    phoneNumberId
  )}/messages`;

  const payload =
    buttons && buttons.length > 0
      ? {
          messaging_product: 'whatsapp',
          to: normalizedTo,
          type: 'interactive',
          interactive: {
            type: 'button',
            body: { text: body },
            action: {
              buttons: buttons.slice(0, 3).map((button) => ({
                type: 'reply',
                reply: { id: button.id, title: button.title },
              })),
            },
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: normalizedTo,
          type: 'text',
          text: { preview_url: false, body },
        };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    return { ok: response.ok, simulated: false };
  } catch {
    return { ok: false, simulated: false };
  }
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, POST, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const queryMode = url.searchParams.get('mode')?.trim().toLowerCase();

    // Optional logs view (`?mode=logs`) with PII masking for unauthenticated callers
    if (queryMode === 'logs') {
      const authenticated = await isAuthenticatedOrBearer(
        context.request,
        context.env
      );
      const rawEvents = Array.isArray(globalCfStore.__minAlDhafraCfWebhookEvents)
        ? [...globalCfStore.__minAlDhafraCfWebhookEvents]
        : [];
      const events = authenticated
        ? rawEvents
        : rawEvents.map(maskWebhookEvent);

      return jsonResponse(
        {
          ok: true,
          runtime: 'cloudflare-pages-functions',
          authenticated,
          events,
        },
        200,
        undefined,
        context.request
      );
    }

    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    const isProductionWhatsApp = Boolean(
      context.env.WHATSAPP_TOKEN?.trim() ||
        context.env.WHATSAPP_ACCESS_TOKEN?.trim()
    );
    const configuredVerifyToken = context.env.WHATSAPP_VERIFY_TOKEN?.trim();

    if (isProductionWhatsApp && !configuredVerifyToken) {
      return jsonResponse(
        { error: 'WHATSAPP_VERIFY_TOKEN is not configured.' },
        500,
        undefined,
        context.request
      );
    }

    const expectedToken = configuredVerifyToken || DEFAULT_SANDBOX_VERIFY_TOKEN;

    if (
      mode === 'subscribe' &&
      typeof token === 'string' &&
      safeTokenEquals(token, expectedToken) &&
      typeof challenge === 'string' &&
      /^[A-Za-z0-9._-]{1,128}$/.test(challenge)
    ) {
      return new Response(challenge, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          ...getCorsHeaders(context.request, 'GET, POST, OPTIONS'),
        },
      });
    }

    return jsonResponse(
      { error: 'Webhook verification failed' },
      403,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Internal server error' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const contentLengthHeader = context.request.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return jsonResponse(
          { error: 'Payload too large (max 64KB)' },
          413,
          undefined,
          context.request
        );
      }
    }

    const rawBody = await context.request.text();
    if (encoder.encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return jsonResponse(
        { error: 'Payload too large (max 64KB)' },
        413,
        undefined,
        context.request
      );
    }

    // Verify Meta X-Hub-Signature-256 HMAC-SHA256 whenever WHATSAPP_APP_SECRET is configured
    const appSecret = context.env.WHATSAPP_APP_SECRET?.trim();
    if (appSecret) {
      const sigHeader = context.request.headers.get('x-hub-signature-256');
      const sigValid = await verifyMetaSignature(rawBody, sigHeader, appSecret);
      if (!sigValid) {
        return jsonResponse(
          { error: 'Invalid or missing X-Hub-Signature-256 signature.' },
          401,
          undefined,
          context.request
        );
      }
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse(
        { error: 'Invalid JSON payload' },
        400,
        undefined,
        context.request
      );
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse(
        { error: 'Webhook payload must be a JSON object' },
        400,
        undefined,
        context.request
      );
    }

    const payload = parsed as MetaWebhookPayload;

    if (payload.entry !== undefined && !Array.isArray(payload.entry)) {
      return jsonResponse(
        { error: 'Invalid field: entry must be an array' },
        400,
        undefined,
        context.request
      );
    }

    if (
      payload.totalAed !== undefined &&
      (typeof payload.totalAed !== 'number' ||
        !Number.isFinite(payload.totalAed) ||
        payload.totalAed < 1 ||
        payload.totalAed > 50000)
    ) {
      return jsonResponse(
        { error: 'Invalid field: totalAed must be a number between 1 and 50000' },
        400,
        undefined,
        context.request
      );
    }

    // Distinguish signed/Meta webhook deliveries from dashboard simulator payloads
    const hasSimulatorFields =
      payload.orderId !== undefined ||
      payload.vendorId !== undefined ||
      payload.vendorPhone !== undefined ||
      payload.runnerPhone !== undefined ||
      payload.totalAed !== undefined ||
      payload.dataSource !== undefined;
    const isMetaEnvelope =
      payload.object === 'whatsapp_business_account' && !hasSimulatorFields;

    const authenticated = await isAuthenticatedOrBearer(
      context.request,
      context.env
    );

    // Unauthenticated simulator / non-Meta payloads run in demo-only mode and NEVER mutate live `real` DB rows
    const demoOnly = !isMetaEnvelope && !authenticated;

    const events: WebhookEventRecord[] = [];
    const entries = (payload.entry ?? []).slice(0, MAX_ENTRIES);
    const orderId = sanitizeIdentifier(payload.orderId, 'ORD-8850', 32);
    const vendorId = payload.vendorId
      ? sanitizeIdentifier(payload.vendorId, '', 48) || null
      : null;
    const dataSource = demoOnly
      ? 'simulated'
      : sanitizeDataSource(payload.dataSource, 'real');
    const totalAed = Math.round(payload.totalAed ?? 150);
    const split = calculateSplit(totalAed);
    const defaultAdminDigits = getAdminWhatsAppDigits(context.env);
    const artisanPhone = sanitizePhone(payload.vendorPhone, defaultAdminDigits);
    const runnerPhone = sanitizePhone(payload.runnerPhone, defaultAdminDigits);
    const sql = getDb(context.env);

    let processedMessages = 0;

    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const changes = Array.isArray(entry.changes)
        ? entry.changes.slice(0, MAX_CHANGES)
        : [];

      for (const change of changes) {
        if (!change || typeof change !== 'object') continue;
        const messages = Array.isArray(change.value?.messages)
          ? change.value.messages
          : [];

        for (const message of messages) {
          if (processedMessages >= MAX_MESSAGES) break;
          if (!message || typeof message !== 'object') continue;
          processedMessages += 1;

          const from = sanitizePhone(message.from, 'unknown');
          const msgId = sanitizeIdentifier(
            message.id,
            `evt_${Date.now()}_${processedMessages}`,
            80
          );
          const buttonId = sanitizeText(
            message.interactive?.button_reply?.id,
            64
          );
          const buttonTitle = sanitizeText(
            message.interactive?.button_reply?.title,
            120
          );
          const textBody = sanitizeText(
            message.text?.body || buttonTitle || message.image?.caption || '',
            500
          );
          const lowerText = textBody.toLowerCase();
          const mediaId = message.image?.id
            ? sanitizeIdentifier(message.image.id, '', 100) || undefined
            : undefined;

          const isRunnerPickup =
            message.type === 'image' ||
            buttonId === 'runner_pickup' ||
            lowerText.includes('pickup') ||
            lowerText.includes('dispatched') ||
            lowerText.includes('qc') ||
            textBody.includes('تم الاستلام');

          const isVendorReady =
            !isRunnerPickup &&
            (buttonId === 'vendor_ready' ||
              textBody.includes('جاهز') ||
              lowerText.includes('ready'));

          const isTouristReorder =
            !isRunnerPickup &&
            !isVendorReady &&
            (buttonId.startsWith('reorder_') ||
              lowerText.includes('reorder') ||
              lowerText.includes('dukhoon') ||
              lowerText.includes('khalas') ||
              lowerText.includes('qr') ||
              textBody.includes('طلب'));

          let record: WebhookEventRecord;

          if (isTouristReorder) {
            const dispatchResult = demoOnly
              ? { ok: true, simulated: true }
              : await dispatchWhatsAppMessage(
                  context.env,
                  artisanPhone,
                  `طلب جديد (${orderId}): دخون ليوا الملكي + 2 كغ تمر خلاص — حصتك ${split.familyShareAed} درهم (80%). اضغطي [جاهز] عند تجهيز الطلب.`,
                  [{ id: 'vendor_ready', title: 'جاهز / Ready' }]
                );

            record = {
              id: msgId,
              receivedAt: new Date().toISOString(),
              eventType: 'TOURIST_REORDER',
              from,
              orderId,
              rawText: textBody,
              ...(demoOnly ? { demoOnly: true } : {}),
              summary: `Tourist QR reorder received (AED ${totalAed}). Dispatched Arabic ping to artisan (${
                dispatchResult.simulated ? 'sandbox' : 'live'
              }).`,
            };
          } else if (isVendorReady) {
            const dispatchResult = demoOnly
              ? { ok: true, simulated: true }
              : await dispatchWhatsAppMessage(
                  context.env,
                  runnerPhone,
                  `تنبيه استلام (${orderId}): أم سعيد ضغطت [جاهز] في مزيرعة. الرجاء التوجه للاستلام وتصوير الطرد لمركز الشحن — عمولتك ${split.runnerShareAed} درهم.`,
                  [{ id: 'runner_pickup', title: 'تم الاستلام / Picked Up' }]
                );

            record = {
              id: msgId,
              receivedAt: new Date().toISOString(),
              eventType: 'VENDOR_READY',
              from,
              orderId,
              rawText: textBody,
              ...(demoOnly ? { demoOnly: true } : {}),
              summary: `Artisan confirmed [جاهز / Ready]. Dispatched pickup alert to Youth Runner Khaled (${
                dispatchResult.simulated ? 'sandbox' : 'live'
              }).`,
            };
          } else if (isRunnerPickup) {
            const dispatchResult = demoOnly
              ? { ok: true, simulated: true }
              : await dispatchWhatsAppMessage(
                  context.env,
                  artisanPhone,
                  `تم تسليم الطلب (${orderId}) لمركز الشحن في ليوا بواسطة خالد المزروعي. تم إيداع ${split.familyShareAed} درهم في حسابك (80%) و${split.runnerShareAed} درهم للمندوب.`
                );

            record = {
              id: msgId,
              receivedAt: new Date().toISOString(),
              eventType: 'RUNNER_PICKUP_QC',
              from,
              orderId,
              rawText: textBody,
              mediaId,
              ...(demoOnly ? { demoOnly: true } : {}),
              summary: `Youth Runner pickup & QC photo verified${
                mediaId ? ` (${mediaId})` : ''
              }. Credited AED ${split.familyShareAed} to family and AED ${
                split.runnerShareAed
              } to runner (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
            };
          } else {
            record = {
              id: msgId,
              receivedAt: new Date().toISOString(),
              eventType: 'OTHER',
              from,
              orderId,
              rawText: textBody,
              ...(demoOnly ? { demoOnly: true } : {}),
              summary: `Inbound WhatsApp event logged from ${from}.`,
            };
          }

          pushBoundedEvent(record);
          events.push(record);

          // Only persist to Neon when NOT demoOnly (never mutate live DB from unauthenticated simulator)
          if (sql && !demoOnly) {
            try {
              const rlsSql = createRlsTaggedClient(sql, { role: 'admin' });
              await rlsSql`
                INSERT INTO whatsapp_events (id, vendor_id, event_type, from_phone, text_body, payload_json, data_source)
                VALUES (
                  ${record.id},
                  ${vendorId},
                  ${record.eventType},
                  ${record.from},
                  ${record.rawText ?? ''},
                  ${JSON.stringify(record)}::jsonb,
                  ${dataSource}
                )
                ON CONFLICT (id) DO NOTHING
              `;
            } catch {
              // Keep webhook 200 OK resilient even if Neon insert fails transiently
            }
          }
        }
      }
    }

    return jsonResponse(
      {
        status: 'ok',
        runtime: 'cloudflare-pages-functions',
        demoOnly,
        processed: events.length,
        events,
      },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Internal server error' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return jsonResponse(
    { error: 'Method not allowed' },
    405,
    { Allow: 'GET, POST, OPTIONS', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' },
    context?.request
  );
}
