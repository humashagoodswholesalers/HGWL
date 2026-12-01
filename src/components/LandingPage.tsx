import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SiteConfig } from '../types/site';
import { QuoteModal } from './QuoteModal';
import '../styles/site.css';

interface LandingPageProps {
  config: SiteConfig;
  onNavigateAdmin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ config, onNavigateAdmin }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteProduct, setQuoteProduct] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    if (config.themeMode === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else if (config.themeMode === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
  }, [config.themeMode]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) return;

    const revealTargets = container.querySelectorAll<HTMLElement>(
      '.about > *, .stats .w > div, .tile, .pc, .vc, .fc, .cl-marquee, .pj .ph, .hd, .ctr, .cta, .why > .ph',
    );
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          io.unobserve(target);
          target.classList.add('in');
          window.setTimeout(() => {
            target.classList.remove('rv', 'in');
            target.style.transitionDelay = '';
          }, 1300);
        });
      },
      { threshold: 0.1 },
    );

    revealTargets.forEach((el) => {
      if (!el.parentNode) return;
      const idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = `${(idx % 4) * 80}ms`;
      el.classList.add('rv');
      io.observe(el);
    });

    const statNodes = container.querySelectorAll<HTMLElement>('.stats b[data-count]');
    const statObservers: IntersectionObserver[] = [];
    statNodes.forEach((node) => {
      const targetVal = Number(node.getAttribute('data-count') || '0');
      const suffix = node.getAttribute('data-suffix') || '';
      node.textContent = `0${suffix}`;
      const obs = new IntersectionObserver((entries) => {
        if (!entries[0]?.isIntersecting) return;
        obs.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / 1400);
          node.textContent = `${Math.round(targetVal * p)}${suffix}`;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      obs.observe(node);
      statObservers.push(obs);
    });

    return () => {
      io.disconnect();
      statObservers.forEach((o) => o.disconnect());
    };
  }, [config]);

  const cleanWa = config.contact.whatsappNumber.replace(/[^0-9]/g, '') || '971522646668';
  const waHref = `https://wa.me/${cleanWa}`;

  const openQuote = (productTitle = '') => {
    setQuoteProduct(productTitle);
    setQuoteOpen(true);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNewsletterStatus('error');
      setNewsletterMsg('Please enter a valid email address.');
      return;
    }
    setNewsletterStatus('sending');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'newsletter', email }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) throw new Error('Request failed');
      setNewsletterStatus('sent');
      setNewsletterMsg('Thank you! We will reach out shortly.');
      setNewsletterEmail('');
    } catch {
      try {
        const stored = JSON.parse(localStorage.getItem('hgw_offline_inquiries') || '[]');
        stored.unshift({
          id: String(Date.now()),
          type: 'newsletter',
          name: 'Newsletter Lead',
          company: '',
          email,
          phone: '',
          product: '',
          message: 'Requested callback from Stay in Touch form.',
          status: 'new',
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('hgw_offline_inquiries', JSON.stringify(stored));
        setNewsletterStatus('sent');
        setNewsletterMsg('Thank you! We will reach out shortly.');
        setNewsletterEmail('');
      } catch {
        setNewsletterStatus('error');
        setNewsletterMsg('Could not send right now.');
      }
    }
  };

  const safeHref = (url: string, fallback: string) => {
    const trimmed = (url || '').trim();
    if (!trimmed) return fallback;
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(trimmed)) return trimmed;
    return fallback;
  };

  const clients = config.clientsSection.clients;

  return (
    <div ref={rootRef} className={`hgw-site${scrolled ? ' sc' : ''}`}>
      <header className="site-header">
        <div className="w">
          <div className="header-inner">
            <a className="brand" href="#top" onClick={() => setMobileMenuOpen(false)}>
              <img
                src={config.brand.logoUrl || '/logo.jpg'}
                alt={`${config.brand.name} logo`}
                referrerPolicy="no-referrer"
              />
              <span className="bn">
                <b>{config.brand.name}</b>
                <em>{config.brand.subName}</em>
              </span>
            </a>

            <nav className="main-nav" aria-label="Primary Navigation">
              <a href="#top">Home</a>
              <a href="#about">About</a>
              <a href="#products">Products</a>
              <a href="#projects">Projects</a>
              <a href="#contact">Contact</a>
            </nav>

            <div className="header-actions">
              <div className="soc">
                <a
                  className="soc-fb"
                  href={safeHref(config.contact.facebookUrl, '#contact')}
                  target={config.contact.facebookUrl ? '_blank' : undefined}
                  rel={config.contact.facebookUrl ? 'noopener noreferrer' : undefined}
                  aria-label="Facebook"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5H16.8V5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.5v3h2.6v8h3.4Z" />
                  </svg>
                </a>
                <a
                  className="soc-li"
                  href={safeHref(config.contact.linkedinUrl, '#contact')}
                  target={config.contact.linkedinUrl ? '_blank' : undefined}
                  rel={config.contact.linkedinUrl ? 'noopener noreferrer' : undefined}
                  aria-label="LinkedIn"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.9 8.6a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8ZM5.3 19.5h3.2V9.9H5.3v9.6Zm5.2-9.6h3v1.3h.1c.4-.8 1.5-1.6 3-1.6 3.2 0 3.8 2.1 3.8 4.8v5.1h-3.2V15c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4v4.6h-3.2V9.9h-.2Z" />
                  </svg>
                </a>
                <a
                  className="soc-wa"
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.3l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8Z" />
                    <path d="M8.6 7.5c-.3 0-.7.2-.9.6-.3.5-.5 1.2-.1 2 .8 1.9 2.5 3.6 4.7 4.5.9.4 1.7.2 2.2-.3.3-.3.5-.7.4-.9l-1.6-.8c-.2-.1-.4 0-.5.1l-.5.6c-.1.1-.3.2-.5.1-.8-.3-1.7-1-2.2-1.9-.1-.2-.1-.4 0-.5l.4-.5c.1-.1.1-.3.1-.4l-.7-1.6c-.1-.2-.2-.3-.3-.3Z" />
                  </svg>
                </a>
              </div>

              <button
                type="button"
                className="menu-btn"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav className="mobile-drawer" aria-label="Mobile Navigation">
              <a className="m-link" href="#top" onClick={() => setMobileMenuOpen(false)}>
                Home
              </a>
              <a className="m-link" href="#about" onClick={() => setMobileMenuOpen(false)}>
                About
              </a>
              <a className="m-link" href="#products" onClick={() => setMobileMenuOpen(false)}>
                Products
              </a>
              <a className="m-link" href="#projects" onClick={() => setMobileMenuOpen(false)}>
                Projects
              </a>
              <a className="m-link" href="#contact" onClick={() => setMobileMenuOpen(false)}>
                Contact
              </a>
            </nav>
          )}
        </div>
      </header>

      <div className="hero" id="top">
        {config.hero.videoUrl && (
          <div className="hv-wrap">
            <video
              className="hv"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              src={config.hero.videoUrl}
            />
          </div>
        )}
        <div className="vo" />
        <div className="w">
          <h1>{config.hero.headline}</h1>
          <p>{config.hero.subtitle}</p>
          <div className="b">
            <button type="button" className="btn" onClick={() => openQuote('')}>
              {config.hero.primaryCtaText}
            </button>
            <a className="btn out" href="#products">
              {config.hero.secondaryCtaText}
            </a>
          </div>
        </div>
        <div className="float">
          <div>
            <b>{config.hero.highlights[0]?.title}</b>
            <small>{config.hero.highlights[0]?.description}</small>
          </div>
          <i />
          <div>
            <b>{config.hero.highlights[1]?.title}</b>
            <small>{config.hero.highlights[1]?.description}</small>
          </div>
        </div>
      </div>

      <section className="w about" id="about">
        <div className={`ph${config.about.imageUrl ? ' has-img' : ''}`}>
          {config.about.imageUrl ? (
            <img
              className="ph-img"
              src={config.about.imageUrl}
              alt="Warehouse or project site"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="ph-badge">{config.about.imagePlaceholder}</span>
          )}
          <div className="chk">
            {config.about.checklist.map((item, idx) => (
              <div key={idx}>{item}</div>
            ))}
          </div>
        </div>
        <div>
          <span className="tag">{config.about.tag}</span>
          <h2>{config.about.headline}</h2>
          {config.about.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          <br />
          <button type="button" className="btn" onClick={() => openQuote('')}>
            {config.about.ctaText}
          </button>
        </div>
      </section>

      <div className="stats">
        <div className="w">
          {config.stats.map((st) => (
            <div key={st.id}>
              <b data-count={st.value} data-suffix={st.suffix || ''}>
                {st.value}
                {st.suffix || ''}
              </b>
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      </div>

      <section className="alt">
        <div className="w">
          <div className="ctr">
            <span className="tag">{config.tilesSection.tag}</span>
            <h2 className="h2">{config.tilesSection.headline}</h2>
          </div>
          <div className="tiles">
            {config.tilesSection.tiles.map((tile) => (
              <a className="tile" key={tile.id} href={safeHref(tile.href, '#products')}>
                <h3>{tile.title}</h3>
                <i>↗</i>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="products">
        <div className="w">
          <div className="hd">
            <div>
              <span className="tag">{config.productsSection.tag}</span>
              <h2 className="h2" style={{ margin: 0 }}>
                {config.productsSection.headline}
              </h2>
            </div>
            <button type="button" className="btn" onClick={() => openQuote('')}>
              {config.productsSection.ctaText}
            </button>
          </div>
          <div className="grid" id="pg">
            {config.productsSection.products.map((prod) => (
              <div className="pc" key={prod.id}>
                <span className="ic" />
                <div className="im">
                  {prod.imageUrl ? (
                    <img
                      src={prod.imageUrl}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>Product photo</span>
                  )}
                </div>
                <h4>{prod.title}</h4>
                <p>{prod.description}</p>
                <button
                  type="button"
                  className="pc-link"
                  onClick={() => openQuote(prod.title)}
                >
                  {prod.ctaLabel || 'Learn More'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <div className="ctr">
            <span className="tag">{config.directionSection.tag}</span>
            <h2 className="h2">{config.directionSection.headline}</h2>
          </div>
          <div className="v3">
            {config.directionSection.items.map((item) => (
              <div className="vc" key={item.id}>
                <div
                  className="ring"
                  style={{ '--p': `${item.percentage}%` } as React.CSSProperties}
                >
                  <b>{item.letter}</b>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="why">
        <div className="w why">
          <div>
            <span className="tag">{config.whySection.tag}</span>
            <h2 className="h2">{config.whySection.headline}</h2>
            <p>{config.whySection.subtitle}</p>
            <div className="fg">
              {config.whySection.principles.map((pr) => (
                <div className="fc" key={pr.id}>
                  <i />
                  <h4>{pr.title}</h4>
                  <p>{pr.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div className={`ph${config.whySection.imageUrl ? ' has-img' : ''}`}>
            {config.whySection.imageUrl ? (
              <img
                className="ph-img"
                src={config.whySection.imageUrl}
                alt="Team or delivery"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="ph-badge">{config.whySection.imagePlaceholder}</span>
            )}
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <div className="hd">
            <div>
              <span className="tag">{config.clientsSection.tag}</span>
              <h2 className="h2" style={{ margin: 0 }}>
                {config.clientsSection.headline}
              </h2>
            </div>
          </div>
          <div className="cl-marquee">
            <div className="cl-track">
              {clients.map((cl) => (
                <div className="cl-card" key={`a-${cl.id}`}>
                  {cl.logoUrl ? (
                    <img src={cl.logoUrl} alt={cl.name} referrerPolicy="no-referrer" />
                  ) : (
                    <span>{cl.name}</span>
                  )}
                </div>
              ))}
              {clients.map((cl) => (
                <div className="cl-card" key={`b-${cl.id}`} aria-hidden="true">
                  {cl.logoUrl ? (
                    <img src={cl.logoUrl} alt="" referrerPolicy="no-referrer" />
                  ) : (
                    <span>{cl.name}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="projects">
        <div className="w">
          <div className="hd">
            <div>
              <span className="tag">{config.projectsSection.tag}</span>
              <h2 className="h2" style={{ margin: 0 }}>
                {config.projectsSection.headline}
              </h2>
            </div>
          </div>
          <div className="pj">
            {config.projectsSection.projects.map((proj) => (
              <div
                key={proj.id}
                className={`ph${proj.wide ? ' big' : ''}${proj.imageUrl ? ' has-img' : ''}`}
                style={
                  !proj.imageUrl && proj.gradient
                    ? { background: proj.gradient }
                    : undefined
                }
              >
                {proj.imageUrl && (
                  <img
                    className="ph-img"
                    src={proj.imageUrl}
                    alt={proj.title}
                    referrerPolicy="no-referrer"
                  />
                )}
                <strong>{proj.title}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" style={{ paddingBottom: 0 }}>
        <div className="w">
          <div className="cta">
            <div>
              <span className="tag">
                {config.ctaBanner.tag}
              </span>
              <h2>{config.ctaBanner.headline}</h2>
              <p>{config.ctaBanner.subtitle}</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <a
                className="btn"
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {config.ctaBanner.whatsappCtaText}
              </a>
              <button
                type="button"
                className="btn out-dark"
                onClick={() => openQuote('')}
              >
                {config.ctaBanner.quoteCtaText}
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="w">
          <div className="fgrid">
            <div>
              <img
                src={config.brand.logoUrl || '/logo.jpg'}
                alt={`${config.brand.name} logo`}
                referrerPolicy="no-referrer"
              />
              <p>{config.brand.footerSummary}</p>
            </div>
            <div>
              <h4>Contact Us</h4>
              <p>{config.contact.address}</p>
              <p>{config.contact.email}</p>
              <p>{config.contact.phone}</p>
            </div>
            <div>
              <h4>Quick Links</h4>
              <ul>
                <li>
                  <a href="#about">About</a>
                </li>
                <li>
                  <a href="#products">Products</a>
                </li>
                <li>
                  <a href="#projects">Projects</a>
                </li>
                <li>
                  <a href="#contact">Contact</a>
                </li>
                <li>
                  <a
                    href="/admin"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateAdmin();
                    }}
                  >
                    Admin Panel
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4>{config.footer.stayInTouchTitle}</h4>
              <p>{config.footer.stayInTouchText}</p>
              <form className="nl" onSubmit={handleNewsletterSubmit}>
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email"
                />
                <button className="btn" type="submit" disabled={newsletterStatus === 'sending'}>
                  {newsletterStatus === 'sending' ? '...' : 'Send'}
                </button>
              </form>
              {newsletterMsg && (
                <p
                  style={{
                    marginTop: '8px',
                    fontSize: '13px',
                    color: newsletterStatus === 'error' ? '#ffb4a2' : '#e6e0d8',
                  }}
                >
                  {newsletterMsg}
                </p>
              )}
            </div>
          </div>
          <div className="bot">
            <span>{config.footer.copyrightText}</span>
            <span>
              {config.footer.noticeText}{' '}
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateAdmin();
                }}
                style={{ textDecoration: 'underline', marginLeft: '6px' }}
              >
                Open Admin
              </a>
            </span>
          </div>
        </div>
      </footer>

      <a
        className="wa"
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.3l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8Z" />
          <path d="M8.6 7.5c-.3 0-.7.2-.9.6-.3.5-.5 1.2-.1 2 .8 1.9 2.5 3.6 4.7 4.5.9.4 1.7.2 2.2-.3.3-.3.5-.7.4-.9l-1.6-.8c-.2-.1-.4 0-.5.1l-.5.6c-.1.1-.3.2-.5.1-.8-.3-1.7-1-2.2-1.9-.1-.2-.1-.4 0-.5l.4-.5c.1-.1.1-.3.1-.4l-.7-1.6c-.1-.2-.2-.3-.3-.3Z" />
        </svg>
        <span>WhatsApp</span>
      </a>

      <QuoteModal
        isOpen={quoteOpen}
        initialProduct={quoteProduct}
        whatsappNumber={config.contact.whatsappNumber}
        onClose={() => setQuoteOpen(false)}
      />
    </div>
  );
};
