import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono({ strict: false }).basePath('/webhook-test-simulator');

// ─── In-Memory Storage ──────────────────────────────────────────
const storage = {
  events: new Map(),
  eventCounter: 0,
};

// ─── Payload Generators ─────────────────────────────────────────
const generateStripePayload = (eventType) => {
  const basePayloads = {
    'charge.succeeded': {
      id: `evt_${Math.random().toString(36).slice(2, 11)}`,
      object: 'event',
      api_version: '2023-10-16',
      created: Math.floor(Date.now() / 1000),
      type: 'charge.succeeded',
      data: {
        object: {
          id: `ch_${Math.random().toString(36).slice(2, 11)}`,
          object: 'charge',
          amount: 5000,
          amount_captured: 5000,
          amount_refunded: 0,
          currency: 'usd',
          customer: `cus_${Math.random().toString(36).slice(2, 11)}`,
          status: 'succeeded',
          created: Math.floor(Date.now() / 1000),
          payment_method: 'card',
          payment_method_details: {
            card: {
              brand: 'visa',
              last4: '4242',
              exp_month: 12,
              exp_year: 2025,
            },
            type: 'card',
          },
        },
      },
      livemode: false,
      pending_webhooks: 1,
      request: { id: null, idempotency_key: null },
    },
    'payment_intent.succeeded': {
      id: `evt_${Math.random().toString(36).slice(2, 11)}`,
      object: 'event',
      api_version: '2023-10-16',
      created: Math.floor(Date.now() / 1000),
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: `pi_${Math.random().toString(36).slice(2, 11)}`,
          object: 'payment_intent',
          amount: 5000,
          amount_capturable: 0,
          amount_details: { tip: 0 },
          amount_received: 5000,
          application: null,
          automatic_payment_methods: null,
          canceled_at: null,
          cancellation_reason: null,
          capture_method: 'automatic',
          charges: {
            object: 'list',
            data: [
              {
                id: `ch_${Math.random().toString(36).slice(2, 11)}`,
                object: 'charge',
                status: 'succeeded',
              },
            ],
            has_more: false,
            total_count: 1,
            url: '/v1/charges',
          },
          client_secret: `pi_${Math.random().toString(36).slice(2, 11)}_secret_${Math.random().toString(36).slice(2, 11)}`,
          confirmation_method: 'automatic',
          created: Math.floor(Date.now() / 1000),
          currency: 'usd',
          customer: `cus_${Math.random().toString(36).slice(2, 11)}`,
          description: 'Test payment',
          livemode: false,
          status: 'succeeded',
        },
      },
      pending_webhooks: 1,
      request: { id: null, idempotency_key: null },
    },
  };
  return basePayloads[eventType] || basePayloads['charge.succeeded'];
};

const generateGitHubPayload = (eventType) => {
  const basePayloads = {
    push: {
      ref: 'refs/heads/main',
      before: '6113728f27ae82c7b1a178a27af43c3cc30d708d',
      after: '0000000000000000000000000000000000000000',
      repository: {
        id: 123456789,
        name: 'webhook-test-simulator',
        full_name: 'username/webhook-test-simulator',
        private: false,
        owner: {
          login: 'username',
          id: 987654321,
          type: 'User',
        },
        html_url: 'https://github.com/username/webhook-test-simulator',
        created_at: 1609459200,
        pushed_at: Math.floor(Date.now() / 1000),
      },
      pusher: {
        name: 'username',
        email: 'user@example.com',
      },
      sender: {
        login: 'username',
        id: 987654321,
        type: 'User',
      },
      commits: [
        {
          id: 'abdcdef1234567890abcdef1234567890abcdef1',
          message: 'Update webhook simulator',
          timestamp: new Date().toISOString(),
          author: { name: 'username', email: 'user@example.com' },
          url: 'https://github.com/username/webhook-test-simulator/commit/abdcdef1234567890abcdef1234567890abcdef1',
        },
      ],
      head_commit: {
        id: 'abdcdef1234567890abcdef1234567890abcdef1',
        message: 'Update webhook simulator',
        timestamp: new Date().toISOString(),
        author: { name: 'username', email: 'user@example.com' },
        url: 'https://github.com/username/webhook-test-simulator/commit/abdcdef1234567890abcdef1234567890abcdef1',
      },
    },
    'pull_request': {
      action: 'opened',
      number: 42,
      pull_request: {
        id: 1,
        number: 42,
        state: 'open',
        title: 'Add webhook simulator feature',
        user: { login: 'username', id: 987654321, type: 'User' },
        body: 'This PR adds webhook event simulation capabilities',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        closed_at: null,
        merged_at: null,
        head: {
          ref: 'feature/webhook-simulator',
          sha: 'abdcdef1234567890abcdef1234567890abcdef1',
          repo: { name: 'webhook-test-simulator' },
        },
        base: {
          ref: 'main',
          sha: '6113728f27ae82c7b1a178a27af43c3cc30d708d',
          repo: { name: 'webhook-test-simulator' },
        },
        html_url: 'https://github.com/username/webhook-test-simulator/pull/42',
      },
      repository: {
        id: 123456789,
        name: 'webhook-test-simulator',
        full_name: 'username/webhook-test-simulator',
      },
      sender: { login: 'username', id: 987654321, type: 'User' },
    },
    issues: {
      action: 'opened',
      issue: {
        url: 'https://api.github.com/repos/username/webhook-test-simulator/issues/1',
        number: 1,
        title: 'Add webhook event replay feature',
        user: { login: 'username', id: 987654321 },
        state: 'open',
        body: 'We need the ability to replay recorded webhook events for testing',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        labels: [{ name: 'feature' }],
      },
      repository: { id: 123456789, name: 'webhook-test-simulator' },
      sender: { login: 'username', id: 987654321, type: 'User' },
    },
  };
  return basePayloads[eventType] || basePayloads.push;
};

const generateShopifyPayload = (eventType) => {
  const basePayloads = {
    'orders/create': {
      id: Math.floor(Math.random() * 1000000000000000),
      email: 'customer@example.com',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      test: true,
      orders_count: 1,
      total_spent: '99.99',
      currency: 'USD',
      accepts_marketing: true,
      tax_exempt: false,
      phone: '+1234567890',
      line_items: [
        {
          id: Math.floor(Math.random() * 1000000000000000),
          properties: [],
          quantity: 1,
          sku: 'WEBHOOK-TEST-001',
          title: 'Test Webhook Product',
          variant_id: 1,
          variant_title: null,
          vendor: 'webhook-simulator',
          product_id: 1,
          requires_shipping: true,
          taxable: true,
          gift_card: false,
          fulfillment_service: 'manual',
          fulfillment_status: null,
          price: '99.99',
          price_set: { shop_money: { amount: '99.99', currency_code: 'USD' } },
        },
      ],
      fulfillments: [],
      payment_details: {
        credit_card_bin: '424242',
        avs_result_code: 'Y',
        cvv_result_code: 'M',
        credit_card_number: '•••• •••• •••• 4242',
        credit_card_company: 'Visa',
      },
      shipping_address: {
        first_name: 'John',
        last_name: 'Doe',
        company: null,
        address1: '123 Main St',
        address2: null,
        city: 'San Francisco',
        province: 'CA',
        country: 'United States',
        zip: '94103',
        phone: '+1234567890',
        name: 'John Doe',
        province_code: 'CA',
        country_code: 'US',
        latitude: 37.7749,
        longitude: -122.4194,
      },
      billing_address: {
        first_name: 'John',
        last_name: 'Doe',
        company: null,
        address1: '123 Main St',
        address2: null,
        city: 'San Francisco',
        province: 'CA',
        country: 'United States',
        zip: '94103',
        phone: '+1234567890',
        name: 'John Doe',
        province_code: 'CA',
        country_code: 'US',
      },
      cancel_reason: null,
      cancelled_at: null,
      number: 1001,
      order_number: 1001,
      subtotal_price: '99.99',
      total_tax: '0.00',
      total_price: '99.99',
      total_weight: 0,
      financial_status: 'pending',
      fulfillment_status: null,
      gateway: 'bogus',
      landing_site: null,
      note: null,
      note_attributes: [],
      number_of_orders: 1,
      reference: null,
      referring_site: null,
      source_name: 'web',
      user_id: Math.floor(Math.random() * 1000000000000000),
      processed_at: new Date().toISOString(),
    },
    'orders/updated': {
      id: Math.floor(Math.random() * 1000000000000000),
      email: 'customer@example.com',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      updated_at: new Date().toISOString(),
      test: true,
      financial_status: 'paid',
      fulfillment_status: 'fulfilled',
      total_price: '99.99',
      line_items: [
        {
          id: Math.floor(Math.random() * 1000000000000000),
          quantity: 1,
          sku: 'WEBHOOK-TEST-001',
          title: 'Test Webhook Product',
          fulfillment_status: 'fulfilled',
        },
      ],
      fulfillments: [
        {
          id: Math.floor(Math.random() * 1000000000000000),
          status: 'success',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          tracking_info: {
            number: '1Z999AA10123456784',
            company: 'UPS',
            url: 'https://www.ups.com/track?tracknum=1Z999AA10123456784',
          },
        },
      ],
    },
  };
  return basePayloads[eventType] || basePayloads['orders/create'];
};

const platformPayloads = {
  stripe: generateStripePayload,
  github: generateGitHubPayload,
  shopify: generateShopifyPayload,
};

// ─── CORS Middleware ───────────────────────────────────────────
app.use('*', cors());

// ─── Root Endpoint ─────────────────────────────────────────────
app.get('/', (c) => {
  return c.json({
    name: 'Webhook Test Simulator API',
    version: '1.0.0',
    description: 'Generate realistic webhook payloads, record events, and replay them for integration testing',
    tools: ['webhook_event_recorder', 'payload_generator', 'replay_simulator'],
    endpoints: {
      health: 'GET /webhook-test-simulator/health',
      version: 'GET /webhook-test-simulator/version',
      mcp: 'POST /webhook-test-simulator/mcp',
      api_v1: {
        generate_payload: 'POST /webhook-test-simulator/api/v1/payload-generator',
        list_events: 'GET /webhook-test-simulator/api/v1/webhook-event-recorder',
        record_event: 'POST /webhook-test-simulator/api/v1/webhook-event-recorder',
        replay_event: 'POST /webhook-test-simulator/api/v1/replay-simulator',
      },
    },
    supported_platforms: ['stripe', 'github', 'shopify'],
    examples: {
      generate_stripe: { platform: 'stripe', event_type: 'charge.succeeded' },
      generate_github: { platform: 'github', event_type: 'push' },
      generate_shopify: { platform: 'shopify', event_type: 'orders/create' },
    },
  });
});

// ─── Health Endpoint ────────────────────────────────────────────
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'webhook-test-simulator',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── Version Endpoint ───────────────────────────────────────────
app.get('/version', (c) => {
  return c.json({
    service: 'webhook-test-simulator',
    version: '1.0.0',
    route: '/webhook-test-simulator',
    runtime: 'cloudflare-workers',
    schema: 'lazymac-standard-v1',
    endpoints_exposed: ['/', '/health', '/version', '/openapi.json', '/mcp', '/api/v1/*'],
    built_at: new Date().toISOString(),
  });
});

// ─── OpenAPI Endpoint ───────────────────────────────────────────
app.get('/openapi.json', (c) => {
  return c.json({
    openapi: '3.1.0',
    info: {
      title: 'Webhook Test Simulator API',
      version: '1.0.0',
      description: 'Generate realistic webhook payloads for Stripe, GitHub, and Shopify integration testing',
      contact: { name: 'lazymac', url: 'https://github.com/lazymac' },
      license: { name: 'MIT' },
    },
    servers: [{ url: 'https://api.lazy-mac.com/webhook-test-simulator' }],
    paths: {
      '/': { get: { summary: 'Service index', tags: ['Info'], responses: { 200: { description: 'API overview' } } } },
      '/health': { get: { summary: 'Health check', tags: ['Info'], responses: { 200: { description: 'Service status' } } } },
      '/version': { get: { summary: 'Version info', tags: ['Info'], responses: { 200: { description: 'Version details' } } } },
      '/api/v1/payload-generator': {
        post: {
          summary: 'Generate webhook payload',
          tags: ['Tools'],
          requestBody: {
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PayloadRequest' } } },
          },
          responses: { 200: { description: 'Generated payload' } },
        },
      },
      '/api/v1/webhook-event-recorder': {
        get: { summary: 'List recorded events', tags: ['Tools'], responses: { 200: { description: 'List of events' } } },
        post: {
          summary: 'Record webhook event',
          tags: ['Tools'],
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Event' } } } },
          responses: { 201: { description: 'Event recorded' } },
        },
      },
      '/api/v1/replay-simulator': {
        post: {
          summary: 'Replay recorded event',
          tags: ['Tools'],
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/ReplayRequest' } } } },
          responses: { 200: { description: 'Event replayed' } },
        },
      },
      '/mcp': {
        post: { summary: 'MCP JSON-RPC 2.0 endpoint', tags: ['MCP'], responses: { 200: { description: 'MCP response' } } },
      },
    },
    components: {
      schemas: {
        PayloadRequest: {
          type: 'object',
          required: ['platform', 'event_type'],
          properties: {
            platform: { type: 'string', enum: ['stripe', 'github', 'shopify'] },
            event_type: { type: 'string' },
            custom_data: { type: 'object' },
          },
        },
        Event: {
          type: 'object',
          required: ['platform', 'payload'],
          properties: {
            platform: { type: 'string' },
            payload: { type: 'object' },
            event_type: { type: 'string' },
            metadata: { type: 'object' },
          },
        },
        ReplayRequest: {
          type: 'object',
          required: ['event_id'],
          properties: {
            event_id: { type: 'string' },
            webhook_url: { type: 'string' },
            transform: { type: 'object' },
          },
        },
      },
    },
  });
});

// ─── API v1: Payload Generator ──────────────────────────────────
app.post('/api/v1/payload-generator', async (c) => {
  try {
    const body = await c.req.json();
    const { platform, event_type, custom_data } = body;

    if (!platform || !event_type) {
      return c.json(
        { error: 'Missing required fields: platform, event_type' },
        { status: 400 }
      );
    }

    const platformFunc = platformPayloads[platform];
    if (!platformFunc) {
      return c.json(
        { error: `Unsupported platform: ${platform}. Supported: stripe, github, shopify` },
        { status: 400 }
      );
    }

    let payload = platformFunc(event_type);
    if (custom_data) {
      payload = { ...payload, ...custom_data };
    }

    return c.json(
      {
        success: true,
        platform,
        event_type,
        payload,
        generated_at: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (err) {
    return c.json(
      { error: `Failed to generate payload: ${err.message}` },
      { status: 500 }
    );
  }
});

// ─── API v1: Webhook Event Recorder ─────────────────────────────
app.get('/api/v1/webhook-event-recorder', (c) => {
  const events = Array.from(storage.events.values());
  return c.json({
    success: true,
    total_events: events.length,
    events: events.map(e => ({
      id: e.id,
      platform: e.platform,
      event_type: e.event_type,
      recorded_at: e.recorded_at,
      metadata: e.metadata,
    })),
  });
});

app.post('/api/v1/webhook-event-recorder', async (c) => {
  try {
    const body = await c.req.json();
    const { platform, payload, event_type, metadata } = body;

    if (!platform || !payload) {
      return c.json(
        { error: 'Missing required fields: platform, payload' },
        { status: 400 }
      );
    }

    const eventId = `evt_${++storage.eventCounter}_${Date.now()}`;
    const event = {
      id: eventId,
      platform,
      event_type: event_type || 'unknown',
      payload,
      recorded_at: new Date().toISOString(),
      metadata: metadata || {},
    };

    storage.events.set(eventId, event);

    return c.json(
      {
        success: true,
        event_id: eventId,
        platform,
        event_type: event.event_type,
        recorded_at: event.recorded_at,
      },
      { status: 201 }
    );
  } catch (err) {
    return c.json(
      { error: `Failed to record event: ${err.message}` },
      { status: 500 }
    );
  }
});

// ─── API v1: Replay Simulator ───────────────────────────────────
app.post('/api/v1/replay-simulator', async (c) => {
  try {
    const body = await c.req.json();
    const { event_id, webhook_url, transform } = body;

    if (!event_id) {
      return c.json(
        { error: 'Missing required field: event_id' },
        { status: 400 }
      );
    }

    const event = storage.events.get(event_id);
    if (!event) {
      return c.json(
        { error: `Event not found: ${event_id}` },
        { status: 404 }
      );
    }

    let replayPayload = JSON.parse(JSON.stringify(event.payload));
    if (transform) {
      Object.keys(transform).forEach(key => {
        if (key.includes('.')) {
          const parts = key.split('.');
          let obj = replayPayload;
          for (let i = 0; i < parts.length - 1; i++) {
            obj[parts[i]] = obj[parts[i]] || {};
            obj = obj[parts[i]];
          }
          obj[parts[parts.length - 1]] = transform[key];
        } else {
          replayPayload[key] = transform[key];
        }
      });
    }

    if (webhook_url) {
      try {
        const response = await fetch(webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(replayPayload),
        });
        return c.json({
          success: true,
          event_id,
          replayed_at: new Date().toISOString(),
          webhook_url,
          webhook_status: response.status,
          payload: replayPayload,
        });
      } catch (fetchErr) {
        return c.json({
          success: false,
          event_id,
          error: `Webhook delivery failed: ${fetchErr.message}`,
          payload: replayPayload,
        }, { status: 207 });
      }
    }

    return c.json({
      success: true,
      event_id,
      replayed_at: new Date().toISOString(),
      payload: replayPayload,
    });
  } catch (err) {
    return c.json(
      { error: `Failed to replay event: ${err.message}` },
      { status: 500 }
    );
  }
});

// ─── MCP Endpoint (JSON-RPC 2.0) ────────────────────────────────
const MCP_SERVER_INFO = {
  name: 'webhook-test-simulator',
  version: '1.0.0',
};

const MCP_TOOLS = [
  {
    name: 'payload_generator',
    description: 'Generate realistic webhook payloads for Stripe, GitHub, or Shopify testing',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string', enum: ['stripe', 'github', 'shopify'], description: 'Platform to generate payload for' },
        event_type: { type: 'string', description: 'Type of event (e.g., charge.succeeded, push, orders/create)' },
        custom_data: { type: 'object', description: 'Optional custom data to merge into payload' },
      },
      required: ['platform', 'event_type'],
    },
  },
  {
    name: 'webhook_event_recorder',
    description: 'Record webhook events for later replay or analysis',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['record', 'list'], description: 'Action to perform' },
        platform: { type: 'string', description: 'Platform name (required for record action)' },
        payload: { type: 'object', description: 'Webhook payload to record (required for record action)' },
        event_type: { type: 'string', description: 'Type of event' },
        metadata: { type: 'object', description: 'Optional metadata' },
      },
      required: ['action'],
    },
  },
  {
    name: 'replay_simulator',
    description: 'Replay recorded webhook events with optional transformations',
    inputSchema: {
      type: 'object',
      properties: {
        event_id: { type: 'string', description: 'ID of recorded event to replay' },
        webhook_url: { type: 'string', description: 'Optional URL to deliver replayed event to' },
        transform: { type: 'object', description: 'Optional data transformations to apply' },
      },
      required: ['event_id'],
    },
  },
];

async function handleMcpToolCall(toolName, args) {
  switch (toolName) {
    case 'payload_generator': {
      const { platform, event_type, custom_data } = args;
      if (!platform || !event_type) {
        throw new Error('Missing required parameters: platform, event_type');
      }
      const platformFunc = platformPayloads[platform];
      if (!platformFunc) {
        throw new Error(`Unsupported platform: ${platform}`);
      }
      let payload = platformFunc(event_type);
      if (custom_data) {
        payload = { ...payload, ...custom_data };
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              platform,
              event_type,
              payload,
              generated_at: new Date().toISOString(),
            }, null, 2),
          },
        ],
      };
    }

    case 'webhook_event_recorder': {
      const { action, platform, payload, event_type, metadata } = args;
      if (action === 'list') {
        const events = Array.from(storage.events.values()).map(e => ({
          id: e.id,
          platform: e.platform,
          event_type: e.event_type,
          recorded_at: e.recorded_at,
        }));
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, total_events: events.length, events }, null, 2),
            },
          ],
        };
      } else if (action === 'record') {
        if (!platform || !payload) {
          throw new Error('Missing required parameters for record: platform, payload');
        }
        const eventId = `evt_${++storage.eventCounter}_${Date.now()}`;
        const event = {
          id: eventId,
          platform,
          event_type: event_type || 'unknown',
          payload,
          recorded_at: new Date().toISOString(),
          metadata: metadata || {},
        };
        storage.events.set(eventId, event);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                event_id: eventId,
                platform,
                recorded_at: event.recorded_at,
              }, null, 2),
            },
          ],
        };
      }
      throw new Error(`Unknown action: ${action}`);
    }

    case 'replay_simulator': {
      const { event_id, webhook_url, transform } = args;
      if (!event_id) {
        throw new Error('Missing required parameter: event_id');
      }
      const event = storage.events.get(event_id);
      if (!event) {
        throw new Error(`Event not found: ${event_id}`);
      }
      let replayPayload = JSON.parse(JSON.stringify(event.payload));
      if (transform) {
        Object.keys(transform).forEach(key => {
          replayPayload[key] = transform[key];
        });
      }
      if (webhook_url) {
        try {
          const response = await fetch(webhook_url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(replayPayload),
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  event_id,
                  webhook_status: response.status,
                  replayed_at: new Date().toISOString(),
                }, null, 2),
              },
            ],
          };
        } catch (fetchErr) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: false,
                  event_id,
                  error: fetchErr.message,
                }, null, 2),
              },
            ],
          };
        }
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              event_id,
              replayed_at: new Date().toISOString(),
            }, null, 2),
          },
        ],
      };
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}

app.post('/mcp', async (c) => {
  try {
    const body = await c.req.json();
    const { method, id, params } = body;

    if (!method) {
      return c.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32600, message: 'Invalid Request' },
      });
    }

    switch (method) {
      case 'initialize':
        return c.json({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: { listChanged: false } },
            serverInfo: MCP_SERVER_INFO,
          },
        });

      case 'tools/list':
        return c.json({
          jsonrpc: '2.0',
          id,
          result: { tools: MCP_TOOLS },
        });

      case 'tools/call': {
        try {
          const result = await handleMcpToolCall(params.name, params.arguments || {});
          return c.json({ jsonrpc: '2.0', id, result });
        } catch (err) {
          return c.json({
            jsonrpc: '2.0',
            id,
            error: { code: -32603, message: err.message },
          });
        }
      }

      default:
        return c.json({
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        });
    }
  } catch (err) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32700, message: 'Parse error' },
    }, { status: 400 });
  }
});

export default app;
