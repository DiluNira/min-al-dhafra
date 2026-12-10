import { NextResponse } from 'next/server';
import { getWebhookEvents } from '@/lib/webhook-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const isLive = Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );

  return NextResponse.json({
    connected: true,
    mode: isLive ? 'live' : 'sandbox',
    events: getWebhookEvents(),
  });
}
