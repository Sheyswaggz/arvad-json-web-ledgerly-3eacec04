// Inbound webhooks, served at POST /inbound/<id> on the inbound listener in production (INBOUND_PORT and
// INBOUND_ORIGIN), each built with `defineWebhook` and a signature preset: a request is refused before its handler
// runs unless its signature, timestamp, size and body pass.
export const hooks = [] as const;
