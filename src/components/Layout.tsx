import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStudio } from '../context/StudioContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';

const NAV_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Packages', to: '/packages' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
];

export function Layout({ children }: { children: ReactNode }) {
  const { settings } = useStudio();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const waHref = buildWhatsAppUrl(settings.whatsappNumber, {});

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#252321]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <Link
            to="/"
            className="font-serif text-xl sm:text-2xl font-medium tracking-[0.04em] text-[#252321] whitespace-nowrap shrink-0"
          >
            {settings.studioName}
          </Link>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 lg:gap-8 text-[13px] tracking-[0.02em] text-[#4A4540]">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#252321] ${
                    active ? 'text-[#252321] font-medium' : ''
                  }`}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#C6A56B]"
                      transition={{ duration: 0.25 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/book"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-[12px] tracking-[0.06em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors whitespace-nowrap shrink-0"
            >
              Book Appointment
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 text-[#252321] hover:text-[#C6A56B] transition-colors"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Elegant mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="md:hidden overflow-hidden bg-[#FAF7F2] border-t border-[#252321]/10"
            >
              <nav className="px-6 py-6 flex flex-col gap-4">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="text-base font-serif text-[#252321] py-1"
                >
                  Home
                </Link>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={`text-base font-serif py-1 ${
                      location.pathname === link.to ? 'text-[#A6844C]' : 'text-[#252321]'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/book"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 inline-flex items-center justify-center px-5 py-3 text-xs tracking-[0.06em] bg-[#252321] text-[#FAF7F2]"
                >
                  Book Appointment
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Luxury Footer */}
      {!isAdminRoute && (
        <footer className="bg-[#252321] text-[#FAF7F2] pt-16 pb-10">
          <div className="max-w-7xl mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
              <div className="md:col-span-4 space-y-4">
                <Link to="/" className="font-serif text-3xl font-normal tracking-[0.03em]">
                  {settings.studioName}
                </Link>
                <p className="text-sm text-[#D6CEC4] leading-relaxed max-w-sm">
                  A serene bridal makeover and beauty atelier devoted to radiant skin, effortless artistry, and timeless celebration looks.
                </p>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs tracking-[0.06em] text-[#C6A56B] hover:text-[#FAF7F2] transition-colors"
                >
                  Follow on Instagram
                </a>
              </div>

              <div className="md:col-span-2 space-y-3">
                <h3 className="font-sans text-xs tracking-[0.08em] text-[#C6A56B] font-medium">
                  Explore
                </h3>
                <ul className="space-y-2.5 text-sm text-[#D6CEC4]">
                  <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
                  <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
                  <li><Link to="/services" className="hover:text-white transition-colors">Services</Link></li>
                  <li><Link to="/packages" className="hover:text-white transition-colors">Bridal Packages</Link></li>
                  <li><Link to="/gallery" className="hover:text-white transition-colors">Gallery</Link></li>
                </ul>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h3 className="font-sans text-xs tracking-[0.08em] text-[#C6A56B] font-medium">
                  Atelier Hours
                </h3>
                <p className="text-sm text-[#D6CEC4] leading-relaxed tabular-nums">
                  Tuesday – Sunday<br />
                  {settings.openingTime} – {settings.closingTime}<br />
                  <span className="text-[#A89F95]">Monday by private bridal request</span>
                </p>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h3 className="font-sans text-xs tracking-[0.08em] text-[#C6A56B] font-medium">
                  Contact
                </h3>
                <div className="space-y-2 text-sm text-[#D6CEC4]">
                  <p>{settings.address}</p>
                  <p className="tabular-nums">{settings.phone}</p>
                  <p>{settings.email}</p>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block pt-1 text-xs tracking-[0.06em] text-[#C6A56B] hover:text-white transition-colors"
                  >
                    Enquire on WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A89F95]">
              <p>© {new Date().getFullYear()} {settings.studioName}. All rights reserved.</p>
              <div className="flex items-center gap-6">
                <Link to="/contact" className="hover:text-[#FAF7F2] transition-colors">
                  Contact
                </Link>
                <Link to="/book" className="hover:text-[#FAF7F2] transition-colors">
                  Book Appointment
                </Link>
                <Link to="/admin" className="hover:text-[#FAF7F2] transition-colors">
                  Studio Admin
                </Link>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Floating WhatsApp Button (compact, non-intrusive) */}
      {!isAdminRoute && (
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Enquire on WhatsApp"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 bg-[#252321] text-[#FAF7F2] shadow-lg hover:bg-[#3A3531] transition-all duration-200 border border-[#C6A56B]/40"
        >
          <MessageCircle className="w-4 h-4 text-[#C6A56B]" strokeWidth={1.75} />
          <span className="text-xs tracking-[0.04em] hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
