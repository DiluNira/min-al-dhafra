import { WebhookEventRecord } from './types';

const MAX_EVENTS = 50;

const globalStore = globalThis as typeof globalThis & {
  __minAlDhafraWebhookEvents?: WebhookEventRecord[];
};

function getBuffer(): WebhookEventRecord[] {
  if (!globalStore.__minAlDhafraWebhookEvents) {
    globalStore.__minAlDhafraWebhookEvents = [];
  }
  return globalStore.__minAlDhafraWebhookEvents;
}

export function addWebhookEvent(event: WebhookEventRecord): void {
  const buffer = getBuffer();
  buffer.unshift(event);
  if (buffer.length > MAX_EVENTS) {
    buffer.length = MAX_EVENTS;
  }
}

export function getWebhookEvents(): WebhookEventRecord[] {
  return [...getBuffer()];
}
