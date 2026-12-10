interface PagesEnv {
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
}

interface PagesContext {
  env: PagesEnv;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const isLive = Boolean(
    context.env.WHATSAPP_TOKEN && context.env.WHATSAPP_PHONE_NUMBER_ID
  );

  return new Response(
    JSON.stringify({
      connected: true,
      runtime: 'cloudflare-pages-functions',
      mode: isLive ? 'live' : 'sandbox',
      events: [],
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
