import { useEffect, useState } from 'react';
import { DEFAULT_SITE_CONFIG } from './data/defaultSiteConfig';
import { SiteConfig } from './types/site';
import { LandingPage } from './components/LandingPage';
import { AdminPanel } from './components/AdminPanel';

function isAdminPath(): boolean {
  return window.location.pathname.startsWith('/admin') || window.location.hash === '#/admin';
}

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [routeAdmin, setRouteAdmin] = useState<boolean>(isAdminPath);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const apiCfg = await fetchJsonSafe<SiteConfig>('/api/site-config');
      if (mounted && apiCfg?.brand && apiCfg?.hero) {
        setConfig(apiCfg);
        return;
      }
      // Static hosting mode (e.g. Cloudflare Pages)
      try {
        const localSaved = localStorage.getItem('hgw_static_site_config');
        if (localSaved) {
          const parsed = JSON.parse(localSaved) as SiteConfig;
          if (mounted && parsed?.brand && parsed?.hero) {
            setConfig(parsed);
            return;
          }
        }
      } catch {
        // Ignore malformed local draft
      }
      const staticCfg = await fetchJsonSafe<SiteConfig>('/site-config.json');
      if (mounted && staticCfg?.brand && staticCfg?.hero) {
        setConfig(staticCfg);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (config.themeMode === 'dark') {
        root.setAttribute('data-theme', 'dark');
        root.classList.add('dark');
      } else if (config.themeMode === 'light') {
        root.setAttribute('data-theme', 'light');
        root.classList.remove('dark');
      } else {
        root.removeAttribute('data-theme');
        root.classList.toggle('dark', prefersDark);
      }
    };
    applyTheme();
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    mql.addEventListener('change', applyTheme);
    return () => mql.removeEventListener('change', applyTheme);
  }, [config.themeMode]);

  useEffect(() => {
    const onPopState = () => {
      setRouteAdmin(isAdminPath());
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const navigateTo = (admin: boolean) => {
    const targetPath = admin ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRouteAdmin(admin);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (routeAdmin) {
    return (
      <AdminPanel
        config={config}
        onConfigSaved={(next) => setConfig(next)}
        onBackToSite={() => navigateTo(false)}
      />
    );
  }

  return (
    <LandingPage
      config={config}
      onNavigateAdmin={() => navigateTo(true)}
    />
  );
}
