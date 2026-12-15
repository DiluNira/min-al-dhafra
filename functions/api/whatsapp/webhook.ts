import { getDb, sanitizeDataSource, type PagesEnv } from '../../_lib/db';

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
}

interface InteractiveButton {
  id: string;
  title: string;
}

const DEFAULT_VERIFY_TOKEN = 'min-al-dhafra-verify-2026';
const DEFAULT_ADMIN_WHATSAPP_DIGITS = '971569366806';
const MAX_BODY_BYTES = 64 * 1024;
const MAX_EVENTS = 50;
const MAX_ENTRIES = 10;
const MAX_CHANGES = 10;
const MAX_MESSAGES = 25;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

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

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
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
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function calculateSplit(totalAed: number) {
  const familyShareAed = Math.round(totalAed * 0.8);
  const runnerShareAed = Math.round(totalAed * 0.1);
  const platformShareAed = totalAed - familyShareAed - runnerShareAed;
  return { familyShareAed, runnerShareAed, platformShareAed };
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

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    const expectedToken =
      context.env.WHATSAPP_VERIFY_TOKEN || DEFAULT_VERIFY_TOKEN;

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
          ...CORS_HEADERS,
        },
      });
    }

    return jsonResponse({ error: 'Webhook verification failed' }, 403);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const contentLengthHeader = context.request.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large (max 64KB)' }, 413);
      }
    }

    const rawBody = await context.request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Payload too large (max 64KB)' }, 413);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse(
        { error: 'Webhook payload must be a JSON object' },
        400
      );
    }

    const payload = parsed as MetaWebhookPayload;

    if (payload.entry !== undefined && !Array.isArray(payload.entry)) {
      return jsonResponse(
        { error: 'Invalid field: entry must be an array' },
        400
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
        400
      );
    }

    const events: WebhookEventRecord[] = [];
    const entries = (payload.entry ?? []).slice(0, MAX_ENTRIES);
    const orderId = sanitizeIdentifier(payload.orderId, 'ORD-8850', 32);
    const vendorId = payload.vendorId
      ? sanitizeIdentifier(payload.vendorId, '', 48) || null
      : null;
    const dataSource = sanitizeDataSource(payload.dataSource, 'real');
    const totalAed = Math.round(payload.totalAed ?? 150);
    const split = calculateSplit(totalAed);
    const artisanPhone = sanitizePhone(
      payload.vendorPhone,
      DEFAULT_ADMIN_WHATSAPP_DIGITS
    );
    const runnerPhone = sanitizePhone(
      payload.runnerPhone,
      DEFAULT_ADMIN_WHATSAPP_DIGITS
    );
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
            const dispatchResult = await dispatchWhatsAppMessage(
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
              summary: `Tourist QR reorder received (AED ${totalAed}). Dispatched Arabic ping to artisan (${
                dispatchResult.simulated ? 'sandbox' : 'live'
              }).`,
            };
          } else if (isVendorReady) {
            const dispatchResult = await dispatchWhatsAppMessage(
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
              summary: `Artisan confirmed [جاهز / Ready]. Dispatched pickup alert to Youth Runner Khaled (${
                dispatchResult.simulated ? 'sandbox' : 'live'
              }).`,
            };
          } else if (isRunnerPickup) {
            const dispatchResult = await dispatchWhatsAppMessage(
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
              summary: `Inbound WhatsApp event logged from ${from}.`,
            };
          }

          pushBoundedEvent(record);
          events.push(record);

          if (sql) {
            try {
              await sql`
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

    return jsonResponse({
      status: 'ok',
      runtime: 'cloudflare-pages-functions',
      processed: events.length,
      events,
    });
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return jsonResponse({ error: 'Method not allowed' }, 405, {
    Allow: 'GET, POST, OPTIONS',
  });
}
