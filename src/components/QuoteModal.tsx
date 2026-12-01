import React, { useState } from 'react';
import { X, Send, CheckCircle2, MessageCircle } from 'lucide-react';

interface QuoteModalProps {
  isOpen: boolean;
  initialProduct?: string;
  whatsappNumber: string;
  onClose: () => void;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  isOpen,
  initialProduct = '',
  whatsappNumber,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [product, setProduct] = useState(initialProduct);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setProduct(initialProduct);
      setError('');
      setSubmitted(false);
    }
  }, [isOpen, initialProduct]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!name.trim() && !message.trim()) {
      setError('Please enter your name or material requirements.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'quote',
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          phone: phone.trim(),
          product: product.trim(),
          message: message.trim(),
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        const data = ct.includes('application/json') ? await res.json().catch(() => ({})) : {};
        throw new Error(data.error || 'Could not submit request.');
      }
      setSubmitted(true);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      // Fallback for static hosting without backend API
      try {
        const stored = JSON.parse(localStorage.getItem('hgw_offline_inquiries') || '[]');
        stored.unshift({
          id: String(Date.now()),
          type: 'quote',
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          phone: phone.trim(),
          product: product.trim(),
          message: message.trim(),
          status: 'new',
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('hgw_offline_inquiries', JSON.stringify(stored));
        setSubmitted(true);
      } catch {
        setError(err instanceof Error ? err.message : 'Submission failed. Please try WhatsApp.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWa = whatsappNumber.replace(/[^0-9]/g, '') || '971522646668';
  const waText = encodeURIComponent(
    product ? `Hello Humasha Goods Wholesalers, I would like a quote for: ${product}` : 'Hello Humasha Goods Wholesalers, I would like a quote.',
  );

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl md:p-8 dark:bg-[#1b2030] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quote form"
          className="absolute top-5 right-5 grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Quote Request Received
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Thank you. Our Dubai supply team will review your list and get back to you shortly.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#2C4B8E] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4172BE]"
              >
                Back to Site
              </button>
              <a
                href={`https://wa.me/${cleanWa}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <span className="inline-block border-l-4 border-[#F0642D] pl-3 text-xs font-bold tracking-wide text-[#2C4B8E] uppercase dark:text-[#94B6DC]">
                Request Pricing
              </span>
              <h3 id="quote-modal-title" className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                Get a Free Quote
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Tell us what materials or tools you need on site.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Company / Project
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+971 ..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Product / Category
                </label>
                <input
                  type="text"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder="e.g. Sandwich Panel, Fasteners, DWT Tools"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Material List or Details
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share quantities, specifications, or delivery location..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2C4B8E] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href={`https://wa.me/${cleanWa}?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2C4B8E] hover:underline dark:text-[#94B6DC]"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" />
                  Prefer WhatsApp?
                </a>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F0642D] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2C4B8E] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
