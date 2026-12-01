import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import JSZip from 'jszip';

dotenv.config();

const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'uploads');
const CONFIG_FILE = path.resolve(PUBLIC_DIR, 'site-config.json');
const INQUIRIES_FILE = path.resolve(DATA_DIR, 'inquiries.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface StoredAuth {
  salt: string;
  hash: string;
  createdAt: string;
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

const DEFAULT_CONFIG = {
  themeMode: 'auto',
  brand: {
    name: 'HUMASHA GOODS',
    subName: 'WHOLESALERS LLC',
    logoUrl: '/logo.jpg',
    footerSummary: 'Industrial tools, construction materials and project supply from Dubai, UAE.',
  },
  contact: {
    emailLabel: 'Email support',
    email: 'humashagoodswholesalersllc@gmail.com',
    phoneLabel: 'Call or WhatsApp',
    phone: '+971 52 264 6668',
    whatsappNumber: '971522646668',
    address: 'P.O. BOX 96234, DUBAI, UAE',
    facebookUrl: '',
    linkedinUrl: '',
  },
  hero: {
    headline: 'Supplying the Materials Behind Every Project',
    subtitle: 'Dependable access to industrial tools, construction materials and project supply, from our base in Dubai.',
    primaryCtaText: 'Get a Free Quote',
    secondaryCtaText: 'View Products',
    videoUrl: 'https://videos.pexels.com/video-files/26893828/12028859_1920_1080_24fps.mp4',
    highlights: [
      { title: 'Building Materials', description: 'Panels, pipes, fasteners and more.' },
      { title: 'Industrial Tools', description: 'Equipment for demanding site work.' },
    ],
  },
  about: {
    tag: 'About Company',
    headline: 'Connecting Project Teams With Reliable Supply',
    paragraphs: [
      'HUMASHA GOODS WHOLESALERS LLC connects project teams with a focused range of industrial, construction and building materials.',
      'We keep sourcing clear and practical, so your team gets the right product, with quick answers along the way.',
    ],
    ctaText: 'More About Us',
    imageUrl: '',
    imagePlaceholder: 'Photo: warehouse or site (upload in admin)',
    checklist: ['Dependability', 'Responsiveness', 'Practical sourcing', 'Long-term relationships'],
  },
  stats: [
    { id: 'stat-1', value: 9, label: 'Product families' },
    { id: 'stat-2', value: 2, label: 'Landmark projects' },
    { id: 'stat-3', value: 1, label: 'Dependable partner in Dubai' },
  ],
  tilesSection: {
    tag: 'What we supply',
    headline: 'Whatever Your Project, We Are Your Supply Partner',
    tiles: [
      { id: 'tile-1', title: 'Construction Materials', href: '#products' },
      { id: 'tile-2', title: 'Industrial Tools', href: '#products' },
      { id: 'tile-3', title: 'Safety Equipment', href: '#products' },
      { id: 'tile-4', title: 'Pipes & Electrical', href: '#products' },
    ],
  },
  productsSection: {
    tag: 'Our Products',
    headline: 'Keeping Your Site Supplied With Confidence',
    ctaText: 'Ask for Pricing',
    products: [
      { id: 'prod-1', title: 'Building Materials', description: 'Core materials for building, maintenance and site operations.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-2', title: 'Sandwich Panel', description: 'Panel solutions for practical, efficient project applications.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-3', title: 'Fasteners', description: 'Essential fastening products for construction and industrial work.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-4', title: 'Fire Equipment', description: 'Safety-focused equipment for responsible project environments.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-5', title: 'Chemical Items', description: 'Selected chemical items for industrial and construction needs.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-6', title: 'DWT Tools', description: 'Tools and equipment for demanding work across the site.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-7', title: 'EPDM Rubber Items', description: 'Durable rubber products for construction and industry.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-8', title: 'HDPE Pipe & Fittings', description: 'Pipe and fitting solutions for reliable installation.', imageUrl: '', ctaLabel: 'Learn More' },
      { id: 'prod-9', title: 'Valves & Electrical', description: 'Practical components supporting systems and site work.', imageUrl: '', ctaLabel: 'Learn More' },
    ],
  },
  directionSection: {
    tag: 'Our Direction',
    headline: 'More Than Supply, A Long-Term Partnership',
    items: [
      { id: 'dir-1', letter: 'V', percentage: 100, title: 'Vision', description: 'To be a dependable supply partner for the teams building the places and infrastructure of tomorrow.' },
      { id: 'dir-2', letter: 'M', percentage: 100, title: 'Mission', description: 'To provide practical access to quality industrial and project-related products through responsive service and consistent communication.' },
      { id: 'dir-3', letter: 'O', percentage: 100, title: 'Objectives', description: 'Support project teams, build long-term relationships and keep sourcing aligned to project needs.' },
    ],
  },
  whySection: {
    tag: 'Why Choose Us',
    headline: 'Reliable Supply for Every Project',
    subtitle: 'Four principles guide the way we work with every customer.',
    imageUrl: '',
    imagePlaceholder: 'Photo: team or delivery (upload in admin)',
    principles: [
      { id: 'why-1', title: 'Dependability', description: 'Products and answers you can plan around.' },
      { id: 'why-2', title: 'Responsiveness', description: 'Quick replies, because site decisions cannot wait.' },
      { id: 'why-3', title: 'Practical sourcing', description: 'The right product for the job, clearly specified.' },
      { id: 'why-4', title: 'Long-term relationships', description: 'We want to be your supplier on the next project too.' },
    ],
  },
  clientsSection: {
    tag: 'Our Clients',
    headline: 'Trusted by Project Teams',
    clients: [
      { id: 'cl-1', name: 'Client logo', logoUrl: '' },
      { id: 'cl-2', name: 'Client logo', logoUrl: '' },
      { id: 'cl-3', name: 'Client logo', logoUrl: '' },
      { id: 'cl-4', name: 'Client logo', logoUrl: '' },
      { id: 'cl-5', name: 'Client logo', logoUrl: '' },
      { id: 'cl-6', name: 'Client logo', logoUrl: '' },
    ],
  },
  projectsSection: {
    tag: 'Featured Projects',
    headline: 'Proud to Be Part of Landmark Work',
    projects: [
      { id: 'proj-1', title: 'Rooppur Nuclear Power Plant', imageUrl: '', wide: true, gradient: '' },
      { id: 'proj-2', title: 'Padma Bridge', imageUrl: '', wide: true, gradient: 'linear-gradient(135deg,#94B6DC,#202E65)' },
      { id: 'proj-3', title: 'Gallery photo', imageUrl: '', wide: false },
      { id: 'proj-4', title: 'Gallery photo', imageUrl: '', wide: false },
      { id: 'proj-5', title: 'Gallery photo', imageUrl: '', wide: false },
      { id: 'proj-6', title: 'Gallery photo', imageUrl: '', wide: false },
    ],
  },
  ctaBanner: {
    tag: 'Get Started',
    headline: 'Tell Us What You Need on Site',
    subtitle: 'Send a list, a drawing or a rough idea. We will come back with sourcing options.',
    whatsappCtaText: 'Chat on WhatsApp',
    quoteCtaText: 'Send Quote Request',
  },
  footer: {
    stayInTouchTitle: 'Stay in Touch',
    stayInTouchText: 'Leave your email and we will reach out.',
    copyrightText: '© 2026 HUMASHA GOODS WHOLESALERS LLC. All rights reserved.',
    noticeText: 'Everything is editable in the admin panel.',
  },
};

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch {
    // Fallback to default config if file is unreadable
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf8');
  return DEFAULT_CONFIG;
}

function readInquiries(): InquiryRecord[] {
  try {
    if (fs.existsSync(INQUIRIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(INQUIRIES_FILE, 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Fallback
  }
  return [];
}

function writeInquiries(list: InquiryRecord[]) {
  fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function readStoredAuth(): StoredAuth | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const data = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as StoredAuth;
    if (data && typeof data.salt === 'string' && typeof data.hash === 'string') {
      return data;
    }
  } catch {
    // Ignore malformed file
  }
  return null;
}

function isAdminConfigured(): boolean {
  return Boolean(getEnvPassword() || readStoredAuth());
}

function verifyPassword(candidate: string): boolean {
  const envPass = getEnvPassword();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const stored = readStoredAuth();
  if (!stored) return false;
  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS, nonce: crypto.randomBytes(12).toString('hex') }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: number };
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token || !verifySessionToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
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

const SKIP_ZIP_DIRS = new Set(['node_modules', 'dist', '.git', '.next', 'coverage']);
const SKIP_ZIP_REL_PATHS = new Set([
  '.env',
  '.env.local',
  'data/admin-auth.json',
  'data/inquiries.json',
]);

function addDirectoryToZip(zip: JSZip, currentDir: string, baseDir: string) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
    if (SKIP_ZIP_DIRS.has(entry.name)) continue;
    if (SKIP_ZIP_REL_PATHS.has(relPath)) continue;
    if (relPath.startsWith('public/assets/aistudio')) continue;
    if (/^public\/humasha-goods-.*\.zip$/i.test(relPath)) continue;
    if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;

    if (entry.isDirectory()) {
      addDirectoryToZip(zip, fullPath, baseDir);
    } else if (entry.isFile()) {
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

export async function buildProjectZipBuffer(): Promise<Buffer> {
  const zip = new JSZip();
  addDirectoryToZip(zip, ROOT_DIR, ROOT_DIR);
  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use(express.static(PUBLIC_DIR));

  // Public site configuration
  app.get('/api/site-config', (_req, res) => {
    res.json(readConfig());
  });

  // Public inquiry / newsletter lead submission
  app.post('/api/inquiries', (req, res) => {
    const body = req.body || {};
    const type = body.type === 'newsletter' ? 'newsletter' : 'quote';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const company = typeof body.company === 'string' ? body.company.trim().slice(0, 140) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 60) : '';
    const product = typeof body.product === 'string' ? body.product.trim().slice(0, 140) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (type === 'quote' && !message && !name) {
      res.status(400).json({ error: 'Please provide your name or project details.' });
      return;
    }

    const record: InquiryRecord = {
      id: crypto.randomUUID(),
      type,
      name: name || (type === 'newsletter' ? 'Newsletter Lead' : 'Site Visitor'),
      company,
      email,
      phone,
      product,
      message: message || (type === 'newsletter' ? 'Requested callback from Stay in Touch form.' : ''),
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    const existing = readInquiries();
    existing.unshift(record);
    writeInquiries(existing);

    res.status(201).json({ ok: true, id: record.id });
  });

  // Admin status & auth
  app.get('/api/admin/status', (req, res) => {
    const token = extractBearerToken(req);
    const authenticated = Boolean(token && verifySessionToken(token));
    res.json({
      configured: isAdminConfigured(),
      envManaged: Boolean(getEnvPassword()),
      authenticated,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (isAdminConfigured()) {
      res.status(403).json({ error: 'Admin password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const authPayload: StoredAuth = {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    try {
      fs.writeFileSync(AUTH_FILE, JSON.stringify(authPayload, null, 2), { flag: 'wx' });
    } catch {
      res.status(409).json({ error: 'Admin password was already claimed.' });
      return;
    }
    res.json({ token: signSessionToken() });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Admin password has not been set up yet.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyPassword(password)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }
    res.json({ token: signSessionToken() });
  });

  // Protected admin endpoints
  app.put('/api/site-config', requireAdmin, (req, res) => {
    const sanitized = sanitizeSiteConfig(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid site configuration payload or unsafe URL.' });
      return;
    }
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(sanitized, null, 2), 'utf8');
    res.json({ ok: true, config: sanitized });
  });

  app.post('/api/site-config/reset', requireAdmin, (_req, res) => {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf8');
    res.json({ ok: true, config: DEFAULT_CONFIG });
  });

  app.post('/api/upload', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif)|video\/mp4);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, WEBP, GIF images or MP4 videos are supported.' });
      return;
    }
    const mime = match[1].toLowerCase();
    const extMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
    };
    const ext = extMap[mime];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported file type.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'File must be 10MB or smaller.' });
      return;
    }
    const fileName = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.json({ url: `/uploads/${fileName}` });
  });

  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    res.json(readInquiries());
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const status = req.body?.status === 'contacted' ? 'contacted' : 'new';
    const list = readInquiries();
    const target = list.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    target.status = status;
    writeInquiries(list);
    res.json({ ok: true, item: target });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const list = readInquiries();
    const next = list.filter((item) => item.id !== id);
    writeInquiries(next);
    res.json({ ok: true });
  });

  // Download complete GitHub-ready project ZIP
  app.get('/api/download-project-zip', async (_req, res) => {
    try {
      const zipBuffer = await buildProjectZipBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Content-Disposition', 'attachment; filename="humasha-goods-cloudflare-ready-v5.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (error) {
      console.error('ZIP export failed:', error);
      res.status(500).json({ error: 'Could not generate project archive.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const isEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isEntry) {
  startServer().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
