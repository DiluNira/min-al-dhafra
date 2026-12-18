const CONFIGURED_PUBLIC_WHATSAPP =
  process.env.NEXT_PUBLIC_ADMIN_WHATSAPP?.trim() || '+971 50 000 0000';

export const DEFAULT_ADMIN_WHATSAPP_NUMBER = CONFIGURED_PUBLIC_WHATSAPP;
export const DEFAULT_ADMIN_WHATSAPP_DIGITS =
  CONFIGURED_PUBLIC_WHATSAPP.replace(/[^0-9]/g, '').slice(0, 15) ||
  '971500000000';

export function normalizeWhatsAppNumber(
  input: string | undefined | null,
  fallback = DEFAULT_ADMIN_WHATSAPP_DIGITS
): string {
  if (typeof input !== 'string') return fallback;
  const digits = input.replace(/[^0-9]/g, '').slice(0, 15);
  return digits.length >= 7 ? digits : fallback;
}

export function formatWhatsAppDisplay(input: string | undefined | null): string {
  const digits = normalizeWhatsAppNumber(input);
  if (digits.startsWith('971') && digits.length === 12) {
    return `+971 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return `+${digits}`;
}

export function buildWhatsAppDeepLink(
  phone: string | undefined | null,
  text: string
): string {
  const digits = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export interface WhatsAppInteractiveButton {
  id: string;
  title: string;
}

export interface SendWhatsAppParams {
  to: string;
  body: string;
  buttons?: WhatsAppInteractiveButton[];
}

export interface SendWhatsAppResult {
  ok: boolean;
  simulated: boolean;
  status: number;
  messageId: string;
  error?: string;
}

/**
 * Dispatches an outbound message via Meta WhatsApp Business Cloud API v21.0.
 * Falls back cleanly to a sandbox acknowledgment when WHATSAPP_TOKEN is unset.
 */
export async function sendWhatsAppCloudMessage({
  to,
  body,
  buttons,
}: SendWhatsAppParams): Promise<SendWhatsAppResult> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return {
      ok: true,
      simulated: true,
      status: 200,
      messageId: `wamid.sandbox.${Date.now()}`,
    };
  }

  const normalizedTo = normalizeWhatsAppNumber(to);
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

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!response.ok) {
      return {
        ok: false,
        simulated: false,
        status: response.status,
        messageId: '',
        error: data.error?.message ?? 'Meta Cloud API request failed',
      };
    }

    return {
      ok: true,
      simulated: false,
      status: response.status,
      messageId: data.messages?.[0]?.id ?? `wamid.live.${Date.now()}`,
    };
  } catch (error) {
    return {
      ok: false,
      simulated: false,
      status: 500,
      messageId: '',
      error: error instanceof Error ? error.message : 'Network error calling Graph API',
    };
  }
}
