import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { EditorialImage } from '../components/EditorialImage';
import { IndianOrnament } from '../components/IndianOrnament';
import { useStudio } from '../context/StudioContext';
import { CLIENT_TESTIMONIALS, GALLERY_ITEMS, STUDIO_IMAGES } from '../data/catalog';
import { formatDuration } from '../lib/availability';

const WEDDING_CEREMONIES = [
  {
    step: '01',
    title: 'Haldi & Mehendi',
    detail: 'Sunlit, featherlight dewy skin, soft rose tints, and effortless floral braids crafted for joyful daytime warmth.',
  },
  {
    step: '02',
    title: 'Sangeet & Cocktail',
    detail: 'Sculpted candlelit radiance, brushed waves, and long-wear shimmer harmonized for evening music and dance.',
  },
  {
    step: '03',
    title: 'Muhurtham & Pheras',
    detail: 'Timeless HD or airbrush artistry, kundan and maang tikka setting, mogra gajra juda, and Kanjeevaram or lehenga draping.',
  },
  {
    step: '04',
    title: 'Grand Reception',
    detail: 'Modern couture glamour with velvet complexion, soft smoked eyes, and refined evening elegance.',
  },
];

const WHY_CHOOSE_US = [
  {
    num: '01',
    title: 'Experienced Professionals',
    text: 'Senior bridal artists trained in high-definition, airbrush, and editorial skin-first techniques.',
  },
  {
    num: '02',
    title: 'Premium Beauty Formulations',
    text: 'Curated international luxury cosmetics and dermatologist-trusted pre-bridal skincare.',
  },
  {
    num: '03',
    title: 'Personalised Consultations',
    text: 'Every bridal look is tailored around your undertone, outfit weave, lighting, and personal poise.',
  },
  {
    num: '04',
    title: 'Hygienic Sanctuary',
    text: 'Hospital-grade tool sanitization, single-use applicators, and serene private vanity suites.',
  },
  {
    num: '05',
    title: 'Unrushed Professional Service',
    text: 'Dedicated time allocations ensuring a calm, punctual experience for you and your family.',
  },
  {
    num: '06',
    title: 'Quiet Attention to Detail',
    text: 'From lash placement and veil anchoring to final silk draping, nothing is overlooked.',
  },
];

export function HomePage() {
  const { services, settings } = useStudio();
  const featured = services.filter((s) => s.isActive && s.isFeatured).slice(0, 8);
  const galleryPreview = GALLERY_ITEMS.slice(0, 6);

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="relative bg-[#FAF7F2] border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col justify-center space-y-6"
          >
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              Bridal Makeover & Beauty Studio
            </p>
            <h1 className="font-serif text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.06] font-normal text-[#252321]">
              Where Beauty Meets Bridal Perfection.
            </h1>
            <p className="text-[15px] sm:text-base text-[#4A4540] leading-relaxed max-w-md">
              {settings.studioName} crafts luminous HD and airbrush bridal makeovers, couture hairstyling, restorative skincare, and delicate nail artistry in a tranquil private atelier.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/book"
                className="inline-flex items-center justify-center px-7 py-3.5 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors whitespace-nowrap"
              >
                Book Your Appointment
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-xs tracking-[0.08em] text-[#252321] border border-[#252321]/20 hover:border-[#C6A56B] transition-colors whitespace-nowrap"
              >
                Explore Our Services
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <EditorialImage
              src={STUDIO_IMAGES.hero}
              alt="Luxury bridal editorial makeover portrait at Maison Aurelia"
              aspectClass="aspect-[16/10] lg:h-full"
              className="w-full h-full"
              priority
            />
          </motion.div>
        </div>
      </section>

      {/* 2. About Preview */}
      <section className="py-20 lg:py-28 bg-white border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6"
          >
            <EditorialImage
              src={STUDIO_IMAGES.atelier}
              alt="Maison Aurelia luxury bridal makeup suite interior"
              aspectClass="aspect-[4/3]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              The Atelier Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal leading-tight text-[#252321]">
              Quiet luxury shaped around your natural radiance.
            </h2>
            <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-xl">
              Founded as a serene alternative to rushed salon mornings, our studio approaches every Indian wedding and celebration with editorial restraint. We focus on breathable skin preparation, Kundan and silk saree harmony, mogra gajra detailing, and long-wear precision that looks breathtaking from morning vows to candlelit receptions.
            </p>
            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-[#252321]/10">
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-[#252321] tabular-nums">8+</p>
                <p className="text-xs text-[#786F66] mt-1">Service Disciplines</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-[#252321] tabular-nums">1-on-1</p>
                <p className="text-xs text-[#786F66] mt-1">Bridal Consultations</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-[#252321] tabular-nums">100%</p>
                <p className="text-xs text-[#786F66] mt-1">Sanitized Tools</p>
              </div>
            </div>
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-xs tracking-[0.08em] text-[#252321] border-b border-[#C6A56B] pb-1 hover:text-[#A6844C] transition-colors"
              >
                Read Our Story
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Featured Services */}
      <section className="py-20 lg:py-28 bg-[#FAF7F2] border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
                Signature Offerings
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#252321]">
                Featured Beauty Services
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-xs tracking-[0.08em] text-[#252321] border-b border-[#252321]/30 pb-1 hover:border-[#C6A56B] transition-colors whitespace-nowrap"
            >
              View Complete Catalogue
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {featured.map((service, idx) => (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: Math.min(idx * 0.05, 0.25) }}
                className="group flex flex-col"
              >
                <EditorialImage
                  src={service.imageUrl}
                  alt={service.name}
                  aspectClass="aspect-[4/3]"
                  imgClassName="group-hover:scale-105"
                />
                <div className="pt-4 flex-1 flex flex-col">
                  <p className="text-[11px] tracking-[0.08em] text-[#786F66]">
                    {service.category} · <span className="tabular-nums">{formatDuration(service.durationMinutes)}</span>
                  </p>
                  <h3 className="font-serif text-xl text-[#252321] mt-1.5 font-medium">
                    {service.name}
                  </h3>
                  <p className="text-sm text-[#4A4540] leading-relaxed mt-2 line-clamp-2 flex-1">
                    {service.description}
                  </p>
                  <div className="pt-4 mt-4 border-t border-[#252321]/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-[#786F66] tabular-nums">{service.priceLabel}</span>
                    <Link
                      to={`/book?service=${encodeURIComponent(service.id)}`}
                      className="text-xs tracking-[0.06em] text-[#252321] hover:text-[#A6844C] transition-colors"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us */}
      <section className="py-20 lg:py-28 bg-white border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="max-w-xl mb-14 space-y-3">
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              The Studio Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#252321]">
              Why Discerning Brides Choose Us
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {WHY_CHOOSE_US.map((item) => (
              <div key={item.num} className="pt-5 border-t border-[#252321]/12 space-y-2.5">
                <p className="font-serif text-lg text-[#C6A56B] tabular-nums">{item.num}.</p>
                <h3 className="font-serif text-2xl text-[#252321] font-normal">{item.title}</h3>
                <p className="text-sm text-[#4A4540] leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4b. Indian Wedding Ceremonies We Style */}
      <section className="py-20 lg:py-24 bg-[#FAF7F2] border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-4">
            <IndianOrnament />
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              From First Ritual to Final Toast
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#252321]">
              Celebrations We Style
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {WEDDING_CEREMONIES.map((c) => (
              <div key={c.step} className="bg-white border border-[#252321]/8 p-7 space-y-3">
                <p className="font-serif text-base text-[#C6A56B] tabular-nums">{c.step}.</p>
                <h3 className="font-serif text-2xl font-normal text-[#252321]">{c.title}</h3>
                <p className="text-sm text-[#4A4540] leading-relaxed">{c.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Bridal Transformation Gallery Preview */}
      <section className="py-20 lg:py-28 bg-[#FAF7F2] border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
                Portfolio
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#252321]">
                Bridal Transformations
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 text-xs tracking-[0.08em] text-[#252321] border-b border-[#252321]/30 pb-1 hover:border-[#C6A56B] transition-colors whitespace-nowrap"
            >
              Open Full Gallery
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {galleryPreview.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group block overflow-hidden"
              >
                <EditorialImage
                  src={item.imageUrl}
                  alt={item.title}
                  aspectClass="aspect-[4/3]"
                  imgClassName="group-hover:scale-105"
                />
                <div className="pt-3 flex items-baseline justify-between gap-3">
                  <h3 className="font-serif text-lg text-[#252321]">{item.title}</h3>
                  <span className="text-[11px] tracking-[0.06em] text-[#786F66] whitespace-nowrap">
                    {item.category}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="py-20 lg:py-28 bg-white border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="max-w-xl mb-14 space-y-3">
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              Client Reflections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#252321]">
              Words From Our Brides
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {CLIENT_TESTIMONIALS.map((t) => (
              <blockquote key={t.id} className="pt-6 border-t border-[#C6A56B]/50 flex flex-col justify-between space-y-6">
                <p className="font-serif text-xl italic leading-relaxed text-[#252321]">
                  “{t.quote}”
                </p>
                <footer className="space-y-0.5">
                  <p className="text-sm font-medium text-[#252321]">{t.name}</p>
                  <p className="text-xs text-[#786F66]">
                    {t.role} · {t.service}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Final Appointment CTA */}
      <section className="py-24 bg-[#E8D8CC]/45">
        <div className="max-w-3xl mx-auto px-6 text-center space-y-6">
          <IndianOrnament />
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Reserve Your Auspicious Date
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#252321] leading-tight">
            Begin your bridal beauty journey with a private studio appointment.
          </h2>
          <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-xl mx-auto">
            Select your preferred services or bridal package, inspect live studio availability, and confirm your appointment slot in minutes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/book"
              className="px-8 py-3.5 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
            >
              Book Appointment
            </Link>
            <Link
              to="/packages"
              className="px-8 py-3.5 text-xs tracking-[0.08em] border border-[#252321]/25 text-[#252321] hover:border-[#C6A56B] transition-colors"
            >
              View Bridal Packages
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
