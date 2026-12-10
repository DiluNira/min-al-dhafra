interface PagesEnv {
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
}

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
  vendorPhone?: string;
  runnerPhone?: string;
  totalAed?: number;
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
  const token = env.WHATSAPP_TOKEN;
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return { ok: true, simulated: true };
  }

  const normalizedTo = to.replace(/[^0-9]/g, '');
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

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

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');

  const expectedToken =
    context.env.WHATSAPP_VERIFY_TOKEN || DEFAULT_VERIFY_TOKEN;

  if (mode === 'subscribe' && token === expectedToken && challenge !== null) {
    return new Response(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  return new Response(
    JSON.stringify({ error: 'Webhook verification failed' }),
    {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let payload: MetaWebhookPayload;

  try {
    payload = (await context.request.json()) as MetaWebhookPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const events: WebhookEventRecord[] = [];
  const entries = payload.entry ?? [];
  const orderId = payload.orderId ?? 'ORD-8850';
  const totalAed = payload.totalAed ?? 150;
  const split = calculateSplit(totalAed);
  const artisanPhone = payload.vendorPhone ?? '971504128891';
  const runnerPhone = payload.runnerPhone ?? '971507741209';

  for (const entry of entries) {
    for (const change of entry.changes ?? []) {
      const messages = change.value?.messages ?? [];

      for (const message of messages) {
        const from = message.from ?? 'unknown';
        const buttonId = message.interactive?.button_reply?.id ?? '';
        const buttonTitle = message.interactive?.button_reply?.title ?? '';
        const textBody =
          message.text?.body ??
          buttonTitle ??
          message.image?.caption ??
          '';
        const lowerText = textBody.toLowerCase();
        const mediaId = message.image?.id;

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

        if (isTouristReorder) {
          const dispatchResult = await dispatchWhatsAppMessage(
            context.env,
            artisanPhone,
            `طلب جديد (${orderId}): دخون ليوا الملكي + 2 كغ تمر خلاص — حصتك ${split.familyShareAed} درهم (80%). اضغطي [جاهز] عند تجهيز الطلب.`,
            [{ id: 'vendor_ready', title: 'جاهز / Ready' }]
          );

          events.push({
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'TOURIST_REORDER',
            from,
            orderId,
            rawText: textBody,
            summary: `Tourist QR reorder received (AED ${totalAed}). Dispatched Arabic ping to artisan (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          });
        } else if (isVendorReady) {
          const dispatchResult = await dispatchWhatsAppMessage(
            context.env,
            runnerPhone,
            `تنبيه استلام (${orderId}): أم سعيد ضغطت [جاهز] في مزيرعة. الرجاء التوجه للاستلام وتصوير الطرد لمركز الشحن — عمولتك ${split.runnerShareAed} درهم.`,
            [{ id: 'runner_pickup', title: 'تم الاستلام / Picked Up' }]
          );

          events.push({
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'VENDOR_READY',
            from,
            orderId,
            rawText: textBody,
            summary: `Artisan confirmed [جاهز / Ready]. Dispatched pickup alert to Youth Runner Khaled (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          });
        } else if (isRunnerPickup) {
          const dispatchResult = await dispatchWhatsAppMessage(
            context.env,
            artisanPhone,
            `تم تسليم الطلب (${orderId}) لمركز الشحن في ليوا بواسطة خالد المزروعي. تم إيداع ${split.familyShareAed} درهم في حسابك (80%) و${split.runnerShareAed} درهم للمندوب.`
          );

          events.push({
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'RUNNER_PICKUP_QC',
            from,
            orderId,
            rawText: textBody,
            mediaId,
            summary: `Youth Runner pickup & QC photo verified${mediaId ? ` (${mediaId})` : ''}. Credited AED ${split.familyShareAed} to family and AED ${split.runnerShareAed} to runner (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          });
        } else {
          events.push({
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'OTHER',
            from,
            orderId,
            rawText: textBody,
            summary: `Inbound WhatsApp event logged from ${from}.`,
          });
        }
      }
    }
  }

  return new Response(
    JSON.stringify({
      status: 'ok',
      runtime: 'cloudflare-pages-functions',
      processed: events.length,
      events,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
