import { NextRequest, NextResponse } from 'next/server';
import { calculateSplit } from '@/lib/mock-data';
import { WebhookEventRecord } from '@/lib/types';
import { addWebhookEvent } from '@/lib/webhook-store';
import { sendWhatsAppCloudMessage } from '@/lib/whatsapp-client';

export const dynamic = 'force-dynamic';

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
        messaging_product?: string;
        metadata?: {
          display_phone_number?: string;
          phone_number_id?: string;
        };
        contacts?: Array<{
          profile?: { name?: string };
          wa_id?: string;
        }>;
        messages?: MetaIncomingMessage[];
        statuses?: Array<{
          id?: string;
          status?: string;
          recipient_id?: string;
        }>;
      };
    }>;
  }>;
  // Optional lightweight fields from local dashboard simulator
  orderId?: string;
  vendorPhone?: string;
  runnerPhone?: string;
  totalAed?: number;
}

const DEFAULT_VERIFY_TOKEN = 'min-al-dhafra-verify-2026';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || DEFAULT_VERIFY_TOKEN;

  if (mode === 'subscribe' && token === expectedToken && challenge !== null) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  return NextResponse.json(
    { error: 'Webhook verification failed' },
    { status: 403 }
  );
}

export async function POST(request: NextRequest) {
  let payload: MetaWebhookPayload;

  try {
    payload = (await request.json()) as MetaWebhookPayload;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload' },
      { status: 400 }
    );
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
          const dispatchResult = await sendWhatsAppCloudMessage({
            to: artisanPhone,
            body: `طلب جديد (${orderId}): دخون ليوا الملكي + 2 كغ تمر خلاص — حصتك ${split.familyShareAed} درهم (80%). اضغطي [جاهز] عند تجهيز الطلب.`,
            buttons: [{ id: 'vendor_ready', title: 'جاهز / Ready' }],
          });

          const record: WebhookEventRecord = {
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'TOURIST_REORDER',
            from,
            orderId,
            rawText: textBody,
            summary: `Tourist QR reorder received (AED ${totalAed}). Dispatched Arabic ping to artisan (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          };
          addWebhookEvent(record);
          events.push(record);
        } else if (isVendorReady) {
          const dispatchResult = await sendWhatsAppCloudMessage({
            to: runnerPhone,
            body: `تنبيه استلام (${orderId}): أم سعيد ضغطت [جاهز] في مزيرعة. الرجاء التوجه للاستلام وتصوير الطرد لمركز الشحن — عمولتك ${split.runnerShareAed} درهم.`,
            buttons: [{ id: 'runner_pickup', title: 'تم الاستلام / Picked Up' }],
          });

          const record: WebhookEventRecord = {
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'VENDOR_READY',
            from,
            orderId,
            rawText: textBody,
            summary: `Artisan confirmed [جاهز / Ready]. Dispatched pickup alert to Youth Runner Khaled (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          };
          addWebhookEvent(record);
          events.push(record);
        } else if (isRunnerPickup) {
          const dispatchResult = await sendWhatsAppCloudMessage({
            to: artisanPhone,
            body: `تم تسليم الطلب (${orderId}) لمركز الشحن في ليوا بواسطة خالد المزروعي. تم إيداع ${split.familyShareAed} درهم في حسابك (80%) و${split.runnerShareAed} درهم للمندوب.`,
          });

          const record: WebhookEventRecord = {
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'RUNNER_PICKUP_QC',
            from,
            orderId,
            rawText: textBody,
            mediaId,
            summary: `Youth Runner pickup & QC photo verified${mediaId ? ` (${mediaId})` : ''}. Credited AED ${split.familyShareAed} to family and AED ${split.runnerShareAed} to runner (${dispatchResult.simulated ? 'sandbox' : 'live'}).`,
          };
          addWebhookEvent(record);
          events.push(record);
        } else {
          const record: WebhookEventRecord = {
            id: message.id ?? `evt_${Date.now()}`,
            receivedAt: new Date().toISOString(),
            eventType: 'OTHER',
            from,
            orderId,
            rawText: textBody,
            summary: `Inbound WhatsApp event logged from ${from}.`,
          };
          addWebhookEvent(record);
          events.push(record);
        }
      }
    }
  }

  return NextResponse.json(
    {
      status: 'ok',
      processed: events.length,
      events,
    },
    { status: 200 }
  );
}
