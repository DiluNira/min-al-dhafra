import { getSessionFromRequest, hasValidBearerAuth } from '../../_lib/auth';
import {
  createRlsTaggedClient,
  getDb,
  jsonResponse,
  maskPhone,
  optionsResponse,
  type PagesContext,
} from '../../_lib/db';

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

const globalCfStore = globalThis as typeof globalThis & {
  __minAlDhafraCfWebhookEvents?: WebhookEventRecord[];
};

function maskEvent(event: WebhookEventRecord): WebhookEventRecord {
  return {
    ...event,
    from:
      event.from && event.from !== 'unknown' ? maskPhone(event.from) : 'unknown',
    summary: event.summary.replace(/\+?\d{9,15}/g, (match) => maskPhone(match)),
  };
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const token =
      context.env.WHATSAPP_ACCESS_TOKEN || context.env.WHATSAPP_TOKEN;
    const isLive = Boolean(token && context.env.WHATSAPP_PHONE_NUMBER_ID);
    const sql = getDb(context.env);
    const session = await getSessionFromRequest(context.request, context.env);
    const hasBearer = hasValidBearerAuth(context.request, context.env);
    const authenticated = hasBearer || session !== null;

    let events: WebhookEventRecord[] = [];

    if (sql) {
      try {
        const rlsSql = createRlsTaggedClient(
          sql,
          hasBearer
            ? { role: 'admin' }
            : session
              ? {
                  userId: session.id,
                  role: session.role,
                  vendorId: session.vendorId,
                }
              : null
        );
        const rows = (await rlsSql`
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

    const safeEvents = authenticated ? events : events.map(maskEvent);

    return jsonResponse(
      {
        connected: true,
        runtime: 'cloudflare-pages-functions',
        mode: isLive ? 'live' : 'sandbox',
        database: sql ? 'neon_live' : 'demo_fallback',
        authenticated,
        events: safeEvents,
      },
      200,
      { 'Access-Control-Allow-Methods': 'GET, OPTIONS' },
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
    { Allow: 'GET, OPTIONS', 'Access-Control-Allow-Methods': 'GET, OPTIONS' },
    context?.request
  );
}
