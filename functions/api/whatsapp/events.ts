import { getDb, type PagesEnv } from '../../_lib/db';

interface PagesContext {
  env: PagesEnv;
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

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

const globalCfStore = globalThis as typeof globalThis & {
  __minAlDhafraCfWebhookEvents?: WebhookEventRecord[];
};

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

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const token =
      context.env.WHATSAPP_ACCESS_TOKEN || context.env.WHATSAPP_TOKEN;
    const isLive = Boolean(token && context.env.WHATSAPP_PHONE_NUMBER_ID);
    const sql = getDb(context.env);

    let events: WebhookEventRecord[] = [];

    if (sql) {
      try {
        const rows = (await sql`
          SELECT id, event_type, from_phone, text_body, payload_json, created_at
          FROM whatsapp_events
          ORDER BY created_at DESC
          LIMIT 50
        `) as Array<{
          id: string;
          event_type: WebhookEventRecord['eventType'];
          from_phone: string;
          text_body: string;
          payload_json?: Partial<WebhookEventRecord> | null;
          created_at: string;
        }>;

        events = rows.map((row) => ({
          id: row.id,
          receivedAt: row.payload_json?.receivedAt || row.created_at,
          eventType: row.event_type || 'OTHER',
          from: row.from_phone || 'unknown',
          summary:
            row.payload_json?.summary ||
            `Inbound WhatsApp event logged from ${row.from_phone}.`,
          orderId: row.payload_json?.orderId,
          rawText: row.text_body || row.payload_json?.rawText,
          mediaId: row.payload_json?.mediaId,
        }));
      } catch {
        events = Array.isArray(globalCfStore.__minAlDhafraCfWebhookEvents)
          ? [...globalCfStore.__minAlDhafraCfWebhookEvents]
          : [];
      }
    } else {
      events = Array.isArray(globalCfStore.__minAlDhafraCfWebhookEvents)
        ? [...globalCfStore.__minAlDhafraCfWebhookEvents]
        : [];
    }

    return jsonResponse({
      connected: true,
      runtime: 'cloudflare-pages-functions',
      mode: isLive ? 'live' : 'sandbox',
      database: sql ? 'neon_live' : 'demo_fallback',
      events,
    });
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return jsonResponse({ error: 'Method not allowed' }, 405, {
    Allow: 'GET, OPTIONS',
  });
}
