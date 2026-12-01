interface FetcherBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface KVGetWithMetadataResult<Value, Metadata> {
  value: Value | null;
  metadata: Metadata | null;
}

interface KVNamespaceBinding {
  get(key: string, type: 'text'): Promise<string | null>;
  get(key: string, type: 'json'): Promise<unknown | null>;
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  getWithMetadata<M = unknown>(
    key: string,
    type: 'arrayBuffer',
  ): Promise<KVGetWithMetadataResult<ArrayBuffer, M>>;
  put(
    key: string,
    value: string | ArrayBuffer | ArrayBufferView,
    options?: { metadata?: Record<string, unknown> },
  ): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface WorkerEnv {
  ASSETS: FetcherBinding;
  SITE_STORE?: KVNamespaceBinding;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

interface InquiryRecord {
  id: string;
  type: 'quote' | 'newsletter';
  name: string;
  company: string;
  email: string;
  phone: string;
  product: string;
  message: string;
  status: 'new' | 'contacted';
  createdAt: string;
}

const SITE_CONFIG_KEY = 'site_config';
const INQUIRIES_KEY = 'inquiries';
const SESSION_SECRET_KEY = 'internal_session_secret';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let isolateFallbackSecret: string | null = null;

async function getSigningSecret(env: WorkerEnv): Promise<string> {
  const envSecret = env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (env.SITE_STORE) {
    try {
      const existing = await env.SITE_STORE.get(SESSION_SECRET_KEY, 'text');
      if (existing && existing.length >= 32) return existing;
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      const created = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      await env.SITE_STORE.put(SESSION_SECRET_KEY, created);
      return created;
    } catch {
      // Fallback to isolate secret if KV write temporarily fails
    }
  }

  if (!isolateFallbackSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    isolateFallbackSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return isolateFallbackSecret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function verifyPassword(candidate: string, expected: string): Promise<boolean> {
  const [candHash, expHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(candidate)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(candHash);
  const b = new Uint8Array(expHash);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function signSessionToken(secret: string): Promise<string> {
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS, nonce })),
  );
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sig);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(payload),
    );
    if (!valid) return false;
    const decoded = JSON.parse(decoder.decode(fromBase64Url(payload))) as { exp?: number };
    return typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(request: Request): string {
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

async function requireAdmin(request: Request, env: WorkerEnv): Promise<boolean> {
  const adminPassword = (env.ADMIN_PASSWORD || '').trim();
  if (!adminPassword) return false;
  const token = extractBearerToken(request);
  if (!token) return false;
  const secret = await getSigningSecret(env);
  return verifySessionToken(token, secret);
}

function isSafeMediaOrLink(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('#')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeSiteConfig(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cfg = raw as Record<string, any>;
  if (!cfg.brand || !cfg.contact || !cfg.hero || !cfg.about || !cfg.productsSection) {
    return null;
  }
  const urlFields = [
    cfg.brand.logoUrl,
    cfg.contact.facebookUrl,
    cfg.contact.linkedinUrl,
    cfg.hero.videoUrl,
    cfg.about.imageUrl,
    cfg.whySection?.imageUrl,
  ];
  for (const field of urlFields) {
    if (field !== undefined && !isSafeMediaOrLink(field)) return null;
  }
  if (Array.isArray(cfg.productsSection?.products)) {
    for (const prod of cfg.productsSection.products) {
      if (prod?.imageUrl && !isSafeMediaOrLink(prod.imageUrl)) return null;
    }
  }
  if (Array.isArray(cfg.clientsSection?.clients)) {
    for (const cl of cfg.clientsSection.clients) {
      if (cl?.logoUrl && !isSafeMediaOrLink(cl.logoUrl)) return null;
    }
  }
  if (Array.isArray(cfg.projectsSection?.projects)) {
    for (const pj of cfg.projectsSection.projects) {
      if (pj?.imageUrl && !isSafeMediaOrLink(pj.imageUrl)) return null;
    }
  }
  return cfg;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function getDefaultAssetConfig(requestUrl: string, env: WorkerEnv): Promise<unknown | null> {
  const assetUrl = new URL('/site-config.json', requestUrl);
  const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString()));
  if (!assetRes.ok) return null;
  try {
    return await assetRes.json();
  } catch {
    return null;
  }
}

async function readKvInquiries(store: KVNamespaceBinding): Promise<InquiryRecord[]> {
  try {
    const parsed = await store.get(INQUIRIES_KEY, 'json');
    return Array.isArray(parsed) ? (parsed as InquiryRecord[]) : [];
  } catch {
    return [];
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const adminPassword = (env.ADMIN_PASSWORD || '').trim();
    const configured = adminPassword.length > 0;
    const hasKv = Boolean(env.SITE_STORE);

    // Public site config: read live overrides from Cloudflare KV first, then fallback to bundled /site-config.json
    if (url.pathname === '/api/site-config' && request.method === 'GET') {
      if (env.SITE_STORE) {
        try {
          const kvCfg = await env.SITE_STORE.get(SITE_CONFIG_KEY, 'json');
          if (kvCfg && typeof kvCfg === 'object') {
            return jsonResponse(kvCfg, 200);
          }
        } catch {
          // Fall back to static asset config if KV read fails
        }
      }
      const fallbackCfg = await getDefaultAssetConfig(url.origin, env);
      if (!fallbackCfg) {
        return jsonResponse({ error: 'Site configuration not found.' }, 404);
      }
      return jsonResponse(fallbackCfg, 200);
    }

    // Serve uploaded media files stored in Cloudflare KV
    if (url.pathname.startsWith('/api/media/') && request.method === 'GET') {
      if (!env.SITE_STORE) {
        return new Response('Not found', { status: 404 });
      }
      const mediaId = url.pathname.slice('/api/media/'.length).trim();
      if (!/^[a-f0-9-]{36}$/i.test(mediaId)) {
        return new Response('Invalid media ID', { status: 400 });
      }
      const result = await env.SITE_STORE.getWithMetadata<{ contentType?: string }>(
        `media:${mediaId}`,
        'arrayBuffer',
      );
      if (!result.value) {
        return new Response('Media not found', { status: 404 });
      }
      return new Response(result.value, {
        status: 200,
        headers: {
          'Content-Type': result.metadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // Admin auth status
    if (url.pathname === '/api/admin/status' && request.method === 'GET') {
      const token = extractBearerToken(request);
      const authenticated = Boolean(
        configured && token && (await verifySessionToken(token, await getSigningSecret(env))),
      );
      return jsonResponse({
        configured,
        staticMode: !hasKv,
        envManaged: true,
        kvConnected: hasKv,
        authenticated,
      });
    }

    // Admin login
    if (url.pathname === '/api/admin/login' && request.method === 'POST') {
      if (!configured) {
        return jsonResponse(
          { error: 'ADMIN_PASSWORD secret is not configured in Cloudflare Worker Settings.' },
          403,
        );
      }
      let body: { password?: unknown } = {};
      try {
        body = (await request.json()) as { password?: unknown };
      } catch {
        return jsonResponse({ error: 'Invalid request body.' }, 400);
      }
      const candidate = typeof body.password === 'string' ? body.password : '';
      if (!candidate || !(await verifyPassword(candidate, adminPassword))) {
        return jsonResponse({ error: 'Incorrect password.' }, 401);
      }
      const token = await signSessionToken(await getSigningSecret(env));
      return jsonResponse({ token });
    }

    // Save live site config directly to Cloudflare KV
    if (url.pathname === '/api/site-config' && request.method === 'PUT') {
      if (!(await requireAdmin(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (!env.SITE_STORE) {
        return jsonResponse({ error: 'Cloudflare KV binding SITE_STORE is not connected.' }, 503);
      }
      let rawBody: unknown;
      try {
        rawBody = await request.json();
      } catch {
        return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
      }
      const sanitized = sanitizeSiteConfig(rawBody);
      if (!sanitized) {
        return jsonResponse({ error: 'Invalid site configuration payload or unsafe URL.' }, 400);
      }
      await env.SITE_STORE.put(SITE_CONFIG_KEY, JSON.stringify(sanitized));
      return jsonResponse({ ok: true, config: sanitized });
    }

    // Reset live site config back to default /site-config.json
    if (url.pathname === '/api/site-config/reset' && request.method === 'POST') {
      if (!(await requireAdmin(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (!env.SITE_STORE) {
        return jsonResponse({ error: 'Cloudflare KV binding SITE_STORE is not connected.' }, 503);
      }
      await env.SITE_STORE.delete(SITE_CONFIG_KEY);
      const defaultCfg = await getDefaultAssetConfig(url.origin, env);
      return jsonResponse({ ok: true, config: defaultCfg });
    }

    // Upload photos/videos directly to Cloudflare KV
    if (url.pathname === '/api/upload' && request.method === 'POST') {
      if (!(await requireAdmin(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (!env.SITE_STORE) {
        return jsonResponse({ error: 'Cloudflare KV binding SITE_STORE is not connected.' }, 503);
      }
      let body: { dataUrl?: unknown } = {};
      try {
        body = (await request.json()) as { dataUrl?: unknown };
      } catch {
        return jsonResponse({ error: 'Invalid upload payload.' }, 400);
      }
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const match = dataUrl.match(
        /^data:(image\/(?:png|jpeg|jpg|webp|gif)|video\/mp4);base64,([A-Za-z0-9+/=]+)$/i,
      );
      if (!match) {
        return jsonResponse(
          { error: 'Only PNG, JPG, WEBP, GIF images or MP4 videos are supported.' },
          400,
        );
      }
      const mime = match[1].toLowerCase();
      const base64 = match[2];
      const estimatedSize = Math.floor((base64.length * 3) / 4);
      if (estimatedSize > 10 * 1024 * 1024) {
        return jsonResponse({ error: 'File must be 10MB or smaller.' }, 400);
      }
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const mediaId = crypto.randomUUID();
      await env.SITE_STORE.put(`media:${mediaId}`, bytes.buffer, {
        metadata: { contentType: mime === 'image/jpg' ? 'image/jpeg' : mime },
      });
      return jsonResponse({ url: `/api/media/${mediaId}` });
    }

    // Public quote / newsletter submission saved to Cloudflare KV
    if (url.pathname === '/api/inquiries' && request.method === 'POST') {
      if (!env.SITE_STORE) {
        return jsonResponse({ error: 'Static mode' }, 404);
      }
      let body: Record<string, unknown> = {};
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid request body.' }, 400);
      }
      const type = body.type === 'newsletter' ? 'newsletter' : 'quote';
      const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const company = typeof body.company === 'string' ? body.company.trim().slice(0, 140) : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 60) : '';
      const product = typeof body.product === 'string' ? body.product.trim().slice(0, 140) : '';
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
      }
      if (type === 'quote' && !message && !name) {
        return jsonResponse({ error: 'Please provide your name or project details.' }, 400);
      }

      const record: InquiryRecord = {
        id: crypto.randomUUID(),
        type,
        name: name || (type === 'newsletter' ? 'Newsletter Lead' : 'Site Visitor'),
        company,
        email,
        phone,
        product,
        message:
          message || (type === 'newsletter' ? 'Requested callback from Stay in Touch form.' : ''),
        status: 'new',
        createdAt: new Date().toISOString(),
      };

      const existing = await readKvInquiries(env.SITE_STORE);
      existing.unshift(record);
      await env.SITE_STORE.put(INQUIRIES_KEY, JSON.stringify(existing.slice(0, 500)));
      return jsonResponse({ ok: true, id: record.id }, 201);
    }

    // Admin inquiries list
    if (url.pathname === '/api/admin/inquiries' && request.method === 'GET') {
      if (!(await requireAdmin(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (!env.SITE_STORE) {
        return jsonResponse([], 200);
      }
      const list = await readKvInquiries(env.SITE_STORE);
      return jsonResponse(list, 200);
    }

    // Admin update/delete single inquiry
    if (url.pathname.startsWith('/api/admin/inquiries/')) {
      if (!(await requireAdmin(request, env))) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      if (!env.SITE_STORE) {
        return jsonResponse({ error: 'KV store not connected.' }, 503);
      }
      const id = decodeURIComponent(url.pathname.slice('/api/admin/inquiries/'.length));
      if (!id) {
        return jsonResponse({ error: 'Missing inquiry ID.' }, 400);
      }
      const list = await readKvInquiries(env.SITE_STORE);

      if (request.method === 'PATCH') {
        let body: { status?: unknown } = {};
        try {
          body = (await request.json()) as { status?: unknown };
        } catch {
          return jsonResponse({ error: 'Invalid request body.' }, 400);
        }
        const target = list.find((item) => item.id === id);
        if (!target) {
          return jsonResponse({ error: 'Inquiry not found.' }, 404);
        }
        target.status = body.status === 'contacted' ? 'contacted' : 'new';
        await env.SITE_STORE.put(INQUIRIES_KEY, JSON.stringify(list));
        return jsonResponse({ ok: true, item: target });
      }

      if (request.method === 'DELETE') {
        const next = list.filter((item) => item.id !== id);
        await env.SITE_STORE.put(INQUIRIES_KEY, JSON.stringify(next));
        return jsonResponse({ ok: true });
      }
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Endpoint not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
