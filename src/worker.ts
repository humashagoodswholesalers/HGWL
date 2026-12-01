interface FetcherBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: FetcherBinding;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const encoder = new TextEncoder();
const decoder = new TextDecoder();

let ephemeralSigningSecret: string | null = null;

function getSigningSecret(env: WorkerEnv): string {
  const configured = env.SESSION_SECRET?.trim();
  if (configured) return configured;
  if (!ephemeralSigningSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    ephemeralSigningSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return ephemeralSigningSecret;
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const adminPassword = (env.ADMIN_PASSWORD || '').trim();
    const configured = adminPassword.length > 0;

    if (url.pathname === '/api/site-config' && request.method === 'GET') {
      const assetUrl = new URL('/site-config.json', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString()));
      if (!assetRes.ok) {
        return jsonResponse({ error: 'Site configuration not found.' }, 404);
      }
      return new Response(assetRes.body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    if (url.pathname === '/api/admin/status' && request.method === 'GET') {
      const token = extractBearerToken(request);
      const authenticated = Boolean(
        configured && token && (await verifySessionToken(token, getSigningSecret(env))),
      );
      return jsonResponse({
        configured,
        staticMode: true,
        envManaged: true,
        authenticated,
      });
    }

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
      const token = await signSessionToken(getSigningSecret(env));
      return jsonResponse({ token });
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Not available in Cloudflare static hosting mode.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
