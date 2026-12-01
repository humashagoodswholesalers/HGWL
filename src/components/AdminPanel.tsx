import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Building2,
  Check,
  Download,
  ExternalLink,
  FileJson,
  FolderKanban,
  Inbox,
  LayoutTemplate,
  Lock,
  LogOut,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { InquiryItem, SiteConfig, ThemeMode } from '../types/site';

interface AdminPanelProps {
  config: SiteConfig;
  onConfigSaved: (next: SiteConfig) => void;
  onBackToSite: () => void;
}

type AdminTab =
  | 'general'
  | 'hero'
  | 'products'
  | 'direction'
  | 'portfolio'
  | 'inquiries'
  | 'export';

interface MediaFieldProps {
  label: string;
  value: string;
  accept?: string;
  isVideo?: boolean;
  staticMode: boolean;
  token: string;
  onChange: (url: string) => void;
}

async function compressImageDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
  if (file.type === 'image/gif') return rawUrl;
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      resolve(canvas.toDataURL(outMime, 0.82));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

const MediaUploadField: React.FC<MediaFieldProps> = ({
  label,
  value,
  accept = 'image/png,image/jpeg,image/webp,image/gif',
  isVideo = false,
  staticMode,
  token,
  onChange,
}) => {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErr('File must be 10MB or smaller.');
      return;
    }
    setErr('');
    setUploading(true);
    try {
      if (staticMode) {
        if (isVideo) {
          throw new Error('On static hosting (Cloudflare), please paste a direct MP4 video URL above.');
        }
        const optimized = await compressImageDataUrl(file);
        onChange(optimized);
        return;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onChange(data.url);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          isVideo ? (
            <video
              src={value}
              muted
              className="h-14 w-24 rounded-lg border border-slate-200 bg-slate-900 object-cover dark:border-slate-700"
            />
          ) : (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="h-14 w-20 rounded-lg border border-slate-200 bg-slate-100 object-cover dark:border-slate-700 dark:bg-slate-800"
            />
          )
        ) : (
          <div className="grid h-14 w-20 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-slate-900">
            No file
          </div>
        )}

        <div className="min-w-[200px] flex-1 space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={isVideo ? 'https://...mp4 or upload' : '/uploads/... or https://...'}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : isVideo ? 'Upload MP4' : 'Upload Photo'}
              <input
                type="file"
                accept={accept}
                onChange={handleFile}
                disabled={uploading}
                className="hidden"
              />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      {err && <p className="text-xs text-red-600 dark:text-red-400">{err}</p>}
    </div>
  );
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  config,
  onConfigSaved,
  onBackToSite,
}) => {
  const [authLoading, setAuthLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envManaged, setEnvManaged] = useState(false);
  const [kvConnected, setKvConnected] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('general');
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'contacted'>('all');
  const [inquiryQuery, setInquiryQuery] = useState('');

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const checkAuthStatus = () => {
    setAuthLoading(true);
    return fetch('/api/admin/status')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) {
          throw new Error('static');
        }
        return r.json();
      })
      .then((data) => {
        setStaticMode(Boolean(data.staticMode));
        setConfigured(Boolean(data.configured));
        setEnvManaged(Boolean(data.envManaged));
        setKvConnected(Boolean(data.kvConnected));
      })
      .catch(() => {
        setStaticMode(true);
        setEnvManaged(false);
        setToken('static-mode');
      })
      .finally(() => {
        setAuthLoading(false);
      });
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const loadInquiries = async (authToken: string) => {
    setInquiriesLoading(true);
    try {
      if (staticMode || authToken === 'static-mode') {
        const stored = JSON.parse(localStorage.getItem('hgw_offline_inquiries') || '[]');
        setInquiries(Array.isArray(stored) ? stored : []);
        return;
      }
      const res = await fetch('/api/admin/inquiries', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const list = (await res.json()) as InquiryItem[];
        setInquiries(list);
      }
    } catch {
      // Ignore offline read errors
    } finally {
      setInquiriesLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadInquiries(token);
    }
  }, [token, staticMode]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Setup failed.');
      setToken(data.token);
      setConfigured(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sign in failed.');
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const updateDraft = (updater: (prev: SiteConfig) => SiteConfig) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
    setSaveMessage('');
    setSaveError('');
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      if (staticMode) {
        localStorage.setItem('hgw_static_site_config', JSON.stringify(draft));
        onConfigSaved(draft);
        setDirty(false);
        setSaveMessage(
          'Saved in browser preview. To publish globally on Cloudflare Pages, download site-config.json (in GitHub & ZIP Export) and upload it to public/site-config.json in GitHub.',
        );
        return;
      }
      const res = await fetch('/api/site-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setToken('');
        throw new Error('Session expired. Please sign in again.');
      }
      if (!res.ok) throw new Error(data.error || 'Failed to save changes.');
      onConfigSaved(data.config || draft);
      setDirty(false);
      setSaveMessage(
        kvConnected
          ? 'All changes saved live to Cloudflare! Everyone can see the updates immediately.'
          : 'All changes saved to server.',
      );
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setSaveError('');
    try {
      if (staticMode) {
        localStorage.removeItem('hgw_static_site_config');
        setDraft(DEFAULT_SITE_CONFIG);
        onConfigSaved(DEFAULT_SITE_CONFIG);
        setDirty(false);
        setConfirmReset(false);
        setSaveMessage('Restored default demo content.');
        return;
      }
      const res = await fetch('/api/site-config/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Reset failed.');
      setDraft(data.config);
      onConfigSaved(data.config);
      setDirty(false);
      setConfirmReset(false);
      setSaveMessage('Restored default demo content.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleInquiryStatus = async (id: string, status: 'new' | 'contacted') => {
    if (staticMode) {
      const next = inquiries.map((it) => (it.id === id ? { ...it, status } : it));
      setInquiries(next);
      localStorage.setItem('hgw_offline_inquiries', JSON.stringify(next));
      return;
    }
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (staticMode) {
      const next = inquiries.filter((it) => it.id !== id);
      setInquiries(next);
      localStorage.setItem('hgw_offline_inquiries', JSON.stringify(next));
      return;
    }
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((it) => it.id !== id));
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteConfig;
      if (!parsed.brand || !parsed.hero || !parsed.productsSection) {
        throw new Error('Invalid site-config.json format.');
      }
      setDraft(parsed);
      setDirty(true);
      setSaveMessage('Imported JSON into draft. Click Save Changes to publish.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not parse JSON file.');
    }
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-slate-600 dark:bg-[#12151c] dark:text-slate-300">
        <p className="text-sm font-medium">Checking admin session...</p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-[#12151c]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-[#1b2030]">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={config.brand.logoUrl || '/logo.jpg'}
                alt={config.brand.name}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg object-cover"
              />
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  {config.brand.name}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">Admin Panel</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C4B8E] hover:underline dark:text-[#94B6DC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Site
            </button>
          </div>

          <div className="mb-5 flex items-center gap-2.5 text-slate-900 dark:text-white">
            <Lock className="h-5 w-5 text-[#F0642D]" />
            <h2 className="text-xl font-bold">
              {configured
                ? 'Admin Sign In'
                : envManaged
                  ? 'Admin Password Required'
                  : 'Create Admin Password'}
            </h2>
          </div>

          {!configured && envManaged ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your Admin Panel is locked. Set your password secret in Cloudflare Dashboard so you can sign in:
              </p>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-200">
                <li>
                  Open <strong>Cloudflare Dashboard</strong> → <strong>Workers &amp; Pages</strong> → <strong>hgwl</strong>.
                </li>
                <li>
                  Go to <strong>Settings</strong> → <strong>Variables and Secrets</strong> → <strong>Add</strong>.
                </li>
                <li>
                  Select <strong>Secret</strong>, name it <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">ADMIN_PASSWORD</code>, enter your password, and click <strong>Deploy</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={checkAuthStatus}
                className="w-full rounded-xl bg-[#2C4B8E] py-2.5 text-sm font-semibold text-white transition hover:bg-[#4172BE]"
              >
                Check Again
              </button>
            </div>
          ) : (
            <>
              <p className="mb-5 text-sm text-slate-600 dark:text-slate-300">
                {configured
                  ? 'Enter your administrator password to open the Admin Panel.'
                  : 'First-time setup: choose a password to protect your Admin Panel.'}
              </p>

              {authError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {authError}
                </div>
              )}

              <form onSubmit={configured ? handleLogin : handleSetup} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={configured ? 'Enter admin password' : 'Minimum 6 characters'}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                {!configured && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full rounded-xl bg-[#2C4B8E] py-2.5 text-sm font-semibold text-white transition hover:bg-[#4172BE] disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Please wait...'
                    : configured
                      ? 'Sign In'
                      : 'Save Password & Open Admin'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'general', label: 'General & Contact', icon: <Building2 className="h-4 w-4" /> },
    { id: 'hero', label: 'Hero & About', icon: <LayoutTemplate className="h-4 w-4" /> },
    { id: 'products', label: 'Categories & Products', icon: <Package className="h-4 w-4" /> },
    { id: 'direction', label: 'Direction & Why Us', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'portfolio', label: 'Clients & Projects', icon: <FolderKanban className="h-4 w-4" /> },
    {
      id: 'inquiries',
      label: 'Inquiries & Leads',
      icon: <Inbox className="h-4 w-4" />,
      badge: inquiries.filter((i) => i.status === 'new').length,
    },
    { id: 'export', label: 'GitHub & ZIP Export', icon: <Download className="h-4 w-4" /> },
  ];

  const activeNav = navItems.find((n) => n.id === tab);

  const filteredInquiries = inquiries.filter((item) => {
    if (inquiryFilter !== 'all' && item.status !== inquiryFilter) return false;
    if (inquiryQuery.trim()) {
      const q = inquiryQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#12151c] dark:text-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-[#181c26]">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <img
            src={draft.brand.logoUrl || '/logo.jpg'}
            alt={draft.brand.name}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {draft.brand.name}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              Admin Workspace
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#2C4B8E] text-white'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`tabular-nums text-xs font-semibold ${
                      active ? 'text-white/90' : 'text-[#F0642D]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Live Website
          </button>
          {token !== 'static-mode' && (
            <button
              type="button"
              onClick={() => setToken('')}
              className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-[#181c26]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300"
              aria-label="View live site"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Admin Panel / {activeNav?.label}
              </div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                {activeNav?.label}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {kvConnected && !staticMode && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Live Cloud Storage
              </span>
            )}
            {staticMode && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cloudflare Static Mode
              </span>
            )}
            {dirty && (
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                Unsaved changes
              </span>
            )}
            {staticMode || kvConnected ? (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileJson className="h-3.5 w-3.5" />
                Backup JSON
              </button>
            ) : (
              <a
                href="/api/download-project-zip?v=8"
                download="humasha-goods-cloudflare-ready-v8.zip"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download ZIP
              </a>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F0642D] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition hover:bg-[#2C4B8E] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-[#181c26]">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#2C4B8E] text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Status banners */}
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6">
          {saveMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Check className="h-4 w-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}
          {saveError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {saveError}
            </div>
          )}
        </div>

        {/* Tab Body */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 sm:px-6">
          {tab === 'general' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Brand & Appearance</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Company Main Title
                    </label>
                    <input
                      type="text"
                      value={draft.brand.name}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, name: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Company Sub-Title
                    </label>
                    <input
                      type="text"
                      value={draft.brand.subName}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, subName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Theme Mode
                    </label>
                    <select
                      value={draft.themeMode}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          themeMode: e.target.value as ThemeMode,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="auto">Auto (Follow Visitor Device)</option>
                      <option value="light">Always Light</option>
                      <option value="dark">Always Dark</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Footer Summary
                    </label>
                    <input
                      type="text"
                      value={draft.brand.footerSummary}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, footerSummary: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <MediaUploadField
                      label="Company Logo"
                      value={draft.brand.logoUrl}
                      staticMode={staticMode}
                      token={token}
                      onChange={(logoUrl) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, logoUrl },
                        }))
                      }
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Contact & Social Links</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={draft.contact.email}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, email: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Display Phone
                    </label>
                    <input
                      type="text"
                      value={draft.contact.phone}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, phone: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      WhatsApp Digits (no + or spaces)
                    </label>
                    <input
                      type="text"
                      value={draft.contact.whatsappNumber}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, whatsappNumber: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Office Address
                    </label>
                    <input
                      type="text"
                      value={draft.contact.address}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, address: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Facebook Page URL (optional)
                    </label>
                    <input
                      type="url"
                      value={draft.contact.facebookUrl}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, facebookUrl: e.target.value },
                        }))
                      }
                      placeholder="https://facebook.com/..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      LinkedIn URL (optional)
                    </label>
                    <input
                      type="url"
                      value={draft.contact.linkedinUrl}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, linkedinUrl: e.target.value },
                        }))
                      }
                      placeholder="https://linkedin.com/company/..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Call-to-Action Banner & Footer</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      CTA Headline
                    </label>
                    <input
                      type="text"
                      value={draft.ctaBanner.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          ctaBanner: { ...p.ctaBanner, headline: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      CTA Subtitle
                    </label>
                    <input
                      type="text"
                      value={draft.ctaBanner.subtitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          ctaBanner: { ...p.ctaBanner, subtitle: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Footer Copyright
                    </label>
                    <input
                      type="text"
                      value={draft.footer.copyrightText}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          footer: { ...p.footer, copyrightText: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Footer Right Note
                    </label>
                    <input
                      type="text"
                      value={draft.footer.noticeText}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          footer: { ...p.footer, noticeText: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'hero' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Hero Section</h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Hero Headline
                    </label>
                    <input
                      type="text"
                      value={draft.hero.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, headline: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Hero Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={draft.hero.subtitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, subtitle: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Primary Button Label
                      </label>
                      <input
                        type="text"
                        value={draft.hero.primaryCtaText}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, primaryCtaText: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Secondary Button Label
                      </label>
                      <input
                        type="text"
                        value={draft.hero.secondaryCtaText}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, secondaryCtaText: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <MediaUploadField
                    label="Hero Background Video (MP4)"
                    value={draft.hero.videoUrl}
                    accept="video/mp4"
                    isVideo
                    staticMode={staticMode}
                    token={token}
                    onChange={(videoUrl) =>
                      updateDraft((p) => ({
                        ...p,
                        hero: { ...p.hero, videoUrl },
                      }))
                    }
                  />
                  <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
                    {draft.hero.highlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                      >
                        <div className="text-xs font-bold text-slate-500">
                          Floating Card Item {idx + 1}
                        </div>
                        <input
                          type="text"
                          value={hl.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.hero.highlights] as typeof p.hero.highlights;
                              next[idx] = { ...next[idx], title: e.target.value };
                              return { ...p, hero: { ...p.hero, highlights: next } };
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          value={hl.description}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.hero.highlights] as typeof p.hero.highlights;
                              next[idx] = { ...next[idx], description: e.target.value };
                              return { ...p, hero: { ...p.hero, highlights: next } };
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">About Company & Stats</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Section Tag
                      </label>
                      <input
                        type="text"
                        value={draft.about.tag}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, tag: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        About Headline
                      </label>
                      <input
                        type="text"
                        value={draft.about.headline}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            about: { ...p.about, headline: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>

                  <MediaUploadField
                    label="About Section Photo (warehouse or site)"
                    value={draft.about.imageUrl}
                    staticMode={staticMode}
                    token={token}
                    onChange={(imageUrl) =>
                      updateDraft((p) => ({
                        ...p,
                        about: { ...p.about, imageUrl },
                      }))
                    }
                  />

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      About Paragraphs
                    </label>
                    {draft.about.paragraphs.map((para, idx) => (
                      <div key={idx} className="flex gap-2">
                        <textarea
                          rows={2}
                          value={para}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const paragraphs = [...p.about.paragraphs];
                              paragraphs[idx] = e.target.value;
                              return { ...p, about: { ...p.about, paragraphs } };
                            })
                          }
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                        {draft.about.paragraphs.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                about: {
                                  ...p.about,
                                  paragraphs: p.about.paragraphs.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="self-start rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove paragraph"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          about: { ...p.about, paragraphs: [...p.about.paragraphs, ''] },
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C4B8E] hover:underline dark:text-[#94B6DC]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Paragraph
                    </button>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Checklist Overlay Items
                    </label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {draft.about.checklist.map((item, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={item}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const checklist = [...p.about.checklist];
                              checklist[idx] = e.target.value;
                              return { ...p, about: { ...p.about, checklist } };
                            })
                          }
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Statistics Counters (3 Columns)
                    </label>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {draft.stats.map((st, idx) => (
                        <div
                          key={st.id}
                          className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                        >
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={st.value}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const stats = [...p.stats];
                                  stats[idx] = { ...stats[idx], value: Number(e.target.value) || 0 };
                                  return { ...p, stats };
                                })
                              }
                              className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-900"
                            />
                            <input
                              type="text"
                              value={st.suffix || ''}
                              placeholder="+ or %"
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const stats = [...p.stats];
                                  stats[idx] = { ...stats[idx], suffix: e.target.value };
                                  return { ...p, stats };
                                })
                              }
                              className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <input
                            type="text"
                            value={st.label}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const stats = [...p.stats];
                                stats[idx] = { ...stats[idx], label: e.target.value };
                                return { ...p, stats };
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Supply Category Tiles (4 Cards)</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Tag
                    </label>
                    <input
                      type="text"
                      value={draft.tilesSection.tag}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          tilesSection: { ...p.tilesSection, tag: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={draft.tilesSection.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          tilesSection: { ...p.tilesSection, headline: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {draft.tilesSection.tiles.map((tile, idx) => (
                    <div
                      key={tile.id}
                      className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="text-[11px] font-semibold text-slate-400">
                        Tile {idx + 1}
                      </div>
                      <input
                        type="text"
                        value={tile.title}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const tiles = [...p.tilesSection.tiles];
                            tiles[idx] = { ...tiles[idx], title: e.target.value };
                            return { ...p, tilesSection: { ...p.tilesSection, tiles } };
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">
                      Products Catalog ({draft.productsSection.products.length})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Add, edit, reorder, or upload photos for each product family.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        productsSection: {
                          ...p.productsSection,
                          products: [
                            ...p.productsSection.products,
                            {
                              id: `prod-${Date.now()}`,
                              title: 'New Product Family',
                              description: 'Describe specifications and project use.',
                              imageUrl: '',
                              ctaLabel: 'Learn More',
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2C4B8E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4172BE]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Product
                  </button>
                </div>

                <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Tag
                    </label>
                    <input
                      type="text"
                      value={draft.productsSection.tag}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          productsSection: { ...p.productsSection, tag: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={draft.productsSection.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          productsSection: { ...p.productsSection, headline: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Header Button Label
                    </label>
                    <input
                      type="text"
                      value={draft.productsSection.ctaText}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          productsSection: { ...p.productsSection, ctaText: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {draft.productsSection.products.map((prod, idx) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500 tabular-nums">
                          #{idx + 1} · {prod.title || 'Untitled Product'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                productsSection: {
                                  ...p.productsSection,
                                  products: moveItem(p.productsSection.products, idx, -1),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.productsSection.products.length - 1}
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                productsSection: {
                                  ...p.productsSection,
                                  products: moveItem(p.productsSection.products, idx, 1),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                productsSection: {
                                  ...p.productsSection,
                                  products: p.productsSection.products.filter(
                                    (item) => item.id !== prod.id,
                                  ),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            aria-label="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-3">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                              Product Title
                            </label>
                            <input
                              type="text"
                              value={prod.title}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const products = [...p.productsSection.products];
                                  products[idx] = { ...products[idx], title: e.target.value };
                                  return {
                                    ...p,
                                    productsSection: { ...p.productsSection, products },
                                  };
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={prod.description}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const products = [...p.productsSection.products];
                                  products[idx] = { ...products[idx], description: e.target.value };
                                  return {
                                    ...p,
                                    productsSection: { ...p.productsSection, products },
                                  };
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                              Link Label
                            </label>
                            <input
                              type="text"
                              value={prod.ctaLabel}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const products = [...p.productsSection.products];
                                  products[idx] = { ...products[idx], ctaLabel: e.target.value };
                                  return {
                                    ...p,
                                    productsSection: { ...p.productsSection, products },
                                  };
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                        </div>

                        <MediaUploadField
                          label="Product Photo"
                          value={prod.imageUrl}
                          staticMode={staticMode}
                          token={token}
                          onChange={(imageUrl) =>
                            updateDraft((p) => {
                              const products = [...p.productsSection.products];
                              products[idx] = { ...products[idx], imageUrl };
                              return {
                                ...p,
                                productsSection: { ...p.productsSection, products },
                              };
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'direction' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Vision, Mission & Objectives</h2>
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Tag
                    </label>
                    <input
                      type="text"
                      value={draft.directionSection.tag}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          directionSection: { ...p.directionSection, tag: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={draft.directionSection.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          directionSection: { ...p.directionSection, headline: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {draft.directionSection.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={2}
                          value={item.letter}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const items = [...p.directionSection.items];
                              items[idx] = { ...items[idx], letter: e.target.value };
                              return {
                                ...p,
                                directionSection: { ...p.directionSection, items },
                              };
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2.5 py-1.5 text-center text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const items = [...p.directionSection.items];
                              items[idx] = { ...items[idx], title: e.target.value };
                              return {
                                ...p,
                                directionSection: { ...p.directionSection, items },
                              };
                            })
                          }
                          className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                      <textarea
                        rows={4}
                        value={item.description}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const items = [...p.directionSection.items];
                            items[idx] = { ...items[idx], description: e.target.value };
                            return {
                              ...p,
                              directionSection: { ...p.directionSection, items },
                            };
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="mb-4 text-base font-bold">Why Choose Us</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Section Headline
                      </label>
                      <input
                        type="text"
                        value={draft.whySection.headline}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            whySection: { ...p.whySection, headline: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Section Subtitle
                      </label>
                      <input
                        type="text"
                        value={draft.whySection.subtitle}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            whySection: { ...p.whySection, subtitle: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>

                  <MediaUploadField
                    label="Why Choose Us Photo (team or delivery)"
                    value={draft.whySection.imageUrl}
                    staticMode={staticMode}
                    token={token}
                    onChange={(imageUrl) =>
                      updateDraft((p) => ({
                        ...p,
                        whySection: { ...p.whySection, imageUrl },
                      }))
                    }
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {draft.whySection.principles.map((pr, idx) => (
                      <div
                        key={pr.id}
                        className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          value={pr.title}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const principles = [...p.whySection.principles];
                              principles[idx] = { ...principles[idx], title: e.target.value };
                              return { ...p, whySection: { ...p.whySection, principles } };
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          value={pr.description}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const principles = [...p.whySection.principles];
                              principles[idx] = { ...principles[idx], description: e.target.value };
                              return { ...p, whySection: { ...p.whySection, principles } };
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'portfolio' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">Clients Strip</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Upload client logos or edit placeholder names.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        clientsSection: {
                          ...p.clientsSection,
                          clients: [
                            ...p.clientsSection.clients,
                            { id: `cl-${Date.now()}`, name: 'Client Partner', logoUrl: '' },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2C4B8E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4172BE]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Client
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {draft.clientsSection.clients.map((cl, idx) => (
                    <div
                      key={cl.id}
                      className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <input
                          type="text"
                          value={cl.name}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const clients = [...p.clientsSection.clients];
                              clients[idx] = { ...clients[idx], name: e.target.value };
                              return {
                                ...p,
                                clientsSection: { ...p.clientsSection, clients },
                              };
                            })
                          }
                          className="mr-2 flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              clientsSection: {
                                ...p.clientsSection,
                                clients: p.clientsSection.clients.filter((c) => c.id !== cl.id),
                              },
                            }))
                          }
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove client"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <MediaUploadField
                        label="Client Logo"
                        value={cl.logoUrl}
                        staticMode={staticMode}
                        token={token}
                        onChange={(logoUrl) =>
                          updateDraft((p) => {
                            const clients = [...p.clientsSection.clients];
                            clients[idx] = { ...clients[idx], logoUrl };
                            return {
                              ...p,
                              clientsSection: { ...p.clientsSection, clients },
                            };
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">Featured Projects & Gallery</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Highlight landmark projects (wide 2-column cards) and site gallery photos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        projectsSection: {
                          ...p.projectsSection,
                          projects: [
                            ...p.projectsSection.projects,
                            {
                              id: `proj-${Date.now()}`,
                              title: 'New Project Photo',
                              imageUrl: '',
                              wide: false,
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2C4B8E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4172BE]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Project / Photo
                  </button>
                </div>

                <div className="space-y-4">
                  {draft.projectsSection.projects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-1 items-center gap-3">
                          <input
                            type="text"
                            value={proj.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const projects = [...p.projectsSection.projects];
                                projects[idx] = { ...projects[idx], title: e.target.value };
                                return {
                                  ...p,
                                  projectsSection: { ...p.projectsSection, projects },
                                };
                              })
                            }
                            className="max-w-sm flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                          />
                          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                            <input
                              type="checkbox"
                              checked={proj.wide}
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const projects = [...p.projectsSection.projects];
                                  projects[idx] = { ...projects[idx], wide: e.target.checked };
                                  return {
                                    ...p,
                                    projectsSection: { ...p.projectsSection, projects },
                                  };
                                })
                              }
                            />
                            Wide Card (2 Columns)
                          </label>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projectsSection: {
                                  ...p.projectsSection,
                                  projects: moveItem(p.projectsSection.projects, idx, -1),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.projectsSection.projects.length - 1}
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projectsSection: {
                                  ...p.projectsSection,
                                  projects: moveItem(p.projectsSection.projects, idx, 1),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                projectsSection: {
                                  ...p.projectsSection,
                                  projects: p.projectsSection.projects.filter(
                                    (item) => item.id !== proj.id,
                                  ),
                                },
                              }))
                            }
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete project"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <MediaUploadField
                        label="Project Photo"
                        value={proj.imageUrl}
                        staticMode={staticMode}
                        token={token}
                        onChange={(imageUrl) =>
                          updateDraft((p) => {
                            const projects = [...p.projectsSection.projects];
                            projects[idx] = { ...projects[idx], imageUrl };
                            return {
                              ...p,
                              projectsSection: { ...p.projectsSection, projects },
                            };
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'inquiries' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">Inquiries & Stay-in-Touch Leads</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Submissions from your Quote Request modal and footer email form.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={inquiryQuery}
                      onChange={(e) => setInquiryQuery(e.target.value)}
                      placeholder="Search leads..."
                      className="rounded-lg border border-slate-200 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    {(['all', 'new', 'contacted'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setInquiryFilter(status)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                          inquiryFilter === status
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {inquiriesLoading ? (
                <div className="py-10 text-center text-sm text-slate-500">Loading inquiries...</div>
              ) : filteredInquiries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-700">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    No inquiries found
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Quote requests and footer email leads will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Date</th>
                        <th className="py-2.5 pr-4 font-semibold">Contact</th>
                        <th className="py-2.5 pr-4 font-semibold">Product / Type</th>
                        <th className="py-2.5 pr-4 font-semibold">Message</th>
                        <th className="py-2.5 pr-4 font-semibold">Status</th>
                        <th className="py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredInquiries.map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {item.name}
                            </div>
                            {item.company && (
                              <div className="text-xs text-slate-500">{item.company}</div>
                            )}
                            <div className="text-xs text-[#2C4B8E] dark:text-[#94B6DC]">
                              {item.email}
                            </div>
                            {item.phone && (
                              <div className="text-xs text-slate-500 tabular-nums">{item.phone}</div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-700 dark:text-slate-300">
                            {item.product || (item.type === 'newsletter' ? 'Stay in Touch' : 'General Quote')}
                          </td>
                          <td className="max-w-xs py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                            {item.message}
                          </td>
                          <td className="py-3 pr-4 text-xs font-semibold">
                            <span
                              className={
                                item.status === 'contacted'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-[#F0642D]'
                              }
                            >
                              {item.status === 'contacted' ? 'Contacted' : 'New'}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                handleInquiryStatus(
                                  item.id,
                                  item.status === 'new' ? 'contacted' : 'new',
                                )
                              }
                              className="mr-2 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                              {item.status === 'new' ? 'Mark Contacted' : 'Reopen'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(item.id)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label="Delete inquiry"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'export' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="text-base font-bold">
                  {kvConnected
                    ? 'Live Cloud Sync & Backup'
                    : staticMode
                      ? 'Publish Changes to Cloudflare via GitHub'
                      : 'Download GitHub-Ready Project ZIP'}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {kvConnected
                    ? 'Your site is connected to Cloudflare KV live storage. Every time you click Save Changes, your edits and uploaded photos publish immediately for all visitors—no GitHub upload needed. You can optionally export a JSON backup below.'
                    : staticMode
                      ? 'You are editing in static fallback mode. Click Export site-config.json below and upload/replace public/site-config.json in your GitHub repository to publish your changes globally.'
                      : 'Download the complete source code package including the public website, Admin Panel, Express backend, uploaded photos, and your current saved configuration.'}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {!staticMode && !kvConnected && (
                    <a
                      href="/api/download-project-zip?v=8"
                      download="humasha-goods-cloudflare-ready-v8.zip"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2C4B8E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4172BE]"
                    >
                      <Download className="h-4 w-4" />
                      Download Project ZIP (GitHub &amp; Cloudflare Ready)
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                      staticMode || kvConnected
                        ? 'bg-[#2C4B8E] text-white hover:bg-[#4172BE]'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FileJson className="h-4 w-4" />
                    Export site-config.json
                  </button>
                </div>

                <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  <p className="font-bold text-slate-800 dark:text-white">
                    Cloudflare Pages + GitHub Settings:
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4">
                    <li>Extract the ZIP and upload the files to your GitHub repository.</li>
                    <li>
                      In Cloudflare Pages, set <strong>Build command</strong> to{' '}
                      <code>npm run build</code> and <strong>Build output directory</strong> to{' '}
                      <code>dist</code>.
                    </li>
                    <li>
                      Whenever you edit content or upload photos on Cloudflare Pages, export{' '}
                      <code>site-config.json</code> and commit it to{' '}
                      <code>public/site-config.json</code> in GitHub.
                    </li>
                  </ol>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#1b2030]">
                <h2 className="text-base font-bold">Configuration Backup & Reset</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Export or import your site settings as JSON, or restore the original demo content.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <FileJson className="h-4 w-4" />
                    Export site-config.json
                  </button>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                    <Upload className="h-4 w-4" />
                    Import site-config.json
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reset to Default Demo
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={saving}
                        className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
