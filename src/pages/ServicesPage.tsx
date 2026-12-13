import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialImage } from '../components/EditorialImage';
import { useStudio } from '../context/StudioContext';
import { SERVICE_CATEGORIES } from '../data/catalog';
import { formatDuration } from '../lib/availability';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type { BeautyService, ServiceCategory } from '../types/studio';

export function ServicesPage() {
  const { services, settings } = useStudio();
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedService, setSelectedService] = useState<BeautyService | null>(null);

  const activeServices = useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeServices.filter((s) => {
      const catMatch = activeCategory === 'All' || s.category === activeCategory;
      const textMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [activeServices, activeCategory, searchTerm]);

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      {/* Header */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pt-16 pb-10 border-b border-[#252321]/10">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Service Catalogue
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-[#252321]">
            Bespoke Beauty & Bridal Menu
          </h1>
          <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-2xl">
            Explore all eight beauty disciplines offered at our atelier. Pricing is configurable by the studio owner and shown as placeholders until finalized.
          </p>
        </div>

        {/* Search & Category Controls */}
        <div className="mt-10 space-y-5">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#786F66] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search services (e.g., airbrush, facial, gel nails)..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#252321]/15 text-sm text-[#252321] placeholder:text-[#9A9085] focus:outline-none focus:border-[#C6A56B]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className={`px-4 py-2 text-xs tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors border ${
                activeCategory === 'All'
                  ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                  : 'bg-white text-[#4A4540] border-[#252321]/12 hover:border-[#C6A56B]'
              }`}
            >
              All ({activeServices.length})
            </button>
            {SERVICE_CATEGORIES.map((cat) => {
              const count = activeServices.filter((s) => s.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 text-xs tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors border ${
                    activeCategory === cat
                      ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                      : 'bg-white text-[#4A4540] border-[#252321]/12 hover:border-[#C6A56B]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-14">
        {filtered.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <p className="font-serif text-2xl text-[#252321]">No matching services found</p>
            <p className="text-sm text-[#786F66]">Try clearing your search or choosing another category.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setActiveCategory('All');
              }}
              className="mt-2 px-5 py-2 text-xs border border-[#252321]/20 hover:border-[#C6A56B]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11">
            {filtered.map((service) => (
              <article
                key={service.id}
                className="group bg-white border border-[#252321]/8 flex flex-col transition-shadow hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setSelectedService(service)}
                  className="text-left block overflow-hidden"
                >
                  <EditorialImage
                    src={service.imageUrl}
                    alt={service.name}
                    aspectClass="aspect-[4/3]"
                    imgClassName="group-hover:scale-105"
                  />
                </button>

                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-[11px] tracking-[0.08em] text-[#786F66]">
                    {service.category} · <span className="tabular-nums">{formatDuration(service.durationMinutes)}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    className="text-left"
                  >
                    <h2 className="font-serif text-2xl text-[#252321] mt-1.5 font-normal hover:text-[#A6844C] transition-colors">
                      {service.name}
                    </h2>
                  </button>
                  <p className="text-sm text-[#4A4540] leading-relaxed mt-2 flex-1">
                    {service.description}
                  </p>

                  <div className="pt-4 mt-5 border-t border-[#252321]/10 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#252321] tabular-nums">
                      {service.priceAmount > 0
                        ? `₹${service.priceAmount.toLocaleString('en-IN')}`
                        : service.priceLabel}
                    </span>
                    <div className="flex items-center gap-3">
                      <a
                        href={buildWhatsAppUrl(settings.whatsappNumber, {
                          serviceNames: [service.name],
                        })}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Enquire about ${service.name} on WhatsApp`}
                        className="p-1.5 text-[#4A4540] hover:text-[#A6844C] transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                      </a>
                      <Link
                        to={`/book?service=${encodeURIComponent(service.id)}`}
                        className="px-4 py-2 text-[11px] tracking-[0.06em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors whitespace-nowrap"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Service Detail Modal */}
      <AnimatePresence>
        {selectedService && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedService(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF7F2] max-w-2xl w-full overflow-hidden shadow-2xl border border-[#252321]/10"
            >
              <div className="relative">
                <EditorialImage
                  src={selectedService.imageUrl}
                  alt={selectedService.name}
                  aspectClass="aspect-[16/9]"
                />
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="absolute top-3 right-3 p-2 bg-[#FAF7F2]/90 text-[#252321] hover:bg-white transition-colors"
                  aria-label="Close service details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-7 sm:p-8 space-y-5">
                <div className="space-y-2">
                  <p className="text-xs tracking-[0.1em] text-[#A6844C] font-medium">
                    {selectedService.category} · <span className="tabular-nums">{formatDuration(selectedService.durationMinutes)}</span>
                  </p>
                  <h3 className="font-serif text-3xl text-[#252321] font-normal">
                    {selectedService.name}
                  </h3>
                </div>
                <p className="text-[15px] text-[#4A4540] leading-relaxed">
                  {selectedService.description}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#252321]/10">
                  <div>
                    <p className="text-[11px] text-[#786F66] tracking-[0.06em]">Estimated Tariff</p>
                    <p className="text-base font-medium text-[#252321] tabular-nums">
                      {selectedService.priceAmount > 0
                        ? `₹${selectedService.priceAmount.toLocaleString('en-IN')}`
                        : selectedService.priceLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={buildWhatsAppUrl(settings.whatsappNumber, {
                        serviceNames: [selectedService.name],
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs tracking-[0.06em] border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    <Link
                      to={`/book?service=${encodeURIComponent(selectedService.id)}`}
                      className="px-6 py-2.5 text-xs tracking-[0.06em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
