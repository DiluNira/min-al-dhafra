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
