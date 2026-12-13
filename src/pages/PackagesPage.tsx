import { Link } from 'react-router-dom';
import { Check, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useStudio } from '../context/StudioContext';
import { IndianOrnament } from '../components/IndianOrnament';
import { buildWhatsAppUrl } from '../lib/whatsapp';

export function PackagesPage() {
  const { packages, settings } = useStudio();
  const activePackages = packages.filter((p) => p.isActive);

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#252321]/10">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Bridal Collections
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-[#252321]">
            Curated Bridal Packages
          </h1>
          <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-2xl">
            Four thoughtfully structured tiers crafted for intimate Muhurtham ceremonies, Haldi and Sangeet celebrations, and multi-day destination palace weddings. All package inclusions and pricing are editable by the studio owner.
          </p>
          <IndianOrnament className="justify-start pt-2" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {activePackages.map((pkg, idx) => (
            <motion.article
              key={pkg.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: idx * 0.06 }}
              className={`p-8 sm:p-10 flex flex-col justify-between border ${
                idx === 2 || idx === 3
                  ? 'bg-[#252321] text-[#FAF7F2] border-[#C6A56B]/30'
                  : 'bg-white text-[#252321] border-[#252321]/10'
              }`}
            >
              <div className="space-y-6">
                <div className="space-y-2">
                  <p className="text-xs tracking-[0.1em] text-[#C6A56B] font-medium tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {pkg.sessionsCount} {pkg.sessionsCount > 1 ? 'Sessions' : 'Session'}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-normal">
                    {pkg.name}
                  </h2>
                  {pkg.tagline && (
                    <p className={`font-serif italic text-lg ${idx >= 2 ? 'text-[#D6CEC4]' : 'text-[#786F66]'}`}>
                      {pkg.tagline}
                    </p>
                  )}
                </div>

                <p className={`text-sm leading-relaxed ${idx >= 2 ? 'text-[#D6CEC4]' : 'text-[#4A4540]'}`}>
                  {pkg.description}
                </p>

                <div className={`pt-5 border-t space-y-3 ${idx >= 2 ? 'border-white/10' : 'border-[#252321]/10'}`}>
                  <p className="text-xs tracking-[0.08em] text-[#C6A56B]">Included Services</p>
                  <ul className="space-y-2.5">
                    {pkg.includedServices.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-[#C6A56B] shrink-0 mt-0.5" strokeWidth={1.75} />
                        <span className={idx >= 2 ? 'text-[#EDE6DD]' : 'text-[#252321]'}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {pkg.consultationDetails && (
                  <p className={`text-xs leading-relaxed pt-2 ${idx >= 2 ? 'text-[#A89F95]' : 'text-[#786F66]'}`}>
                    {pkg.consultationDetails}
                  </p>
                )}
              </div>

              <div className={`mt-8 pt-6 border-t flex flex-wrap items-center justify-between gap-4 ${idx >= 2 ? 'border-white/10' : 'border-[#252321]/10'}`}>
                <div>
                  <p className={`text-[11px] tracking-[0.06em] ${idx >= 2 ? 'text-[#A89F95]' : 'text-[#786F66]'}`}>
                    Package Investment
                  </p>
                  <p className="font-serif text-2xl tabular-nums">
                    {pkg.priceAmount > 0
                      ? `₹${pkg.priceAmount.toLocaleString('en-IN')}`
                      : pkg.priceLabel}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <a
                    href={buildWhatsAppUrl(settings.whatsappNumber, {
                      packageName: pkg.name,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs tracking-[0.06em] border transition-colors ${
                      idx >= 2
                        ? 'border-white/25 text-[#FAF7F2] hover:border-[#C6A56B]'
                        : 'border-[#252321]/20 text-[#252321] hover:border-[#C6A56B]'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <Link
                    to={`/book?package=${encodeURIComponent(pkg.id)}`}
                    className={`px-5 py-2.5 text-xs tracking-[0.06em] transition-colors ${
                      idx >= 2
                        ? 'bg-[#C6A56B] text-[#252321] hover:bg-[#D5B67E]'
                        : 'bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531]'
                    }`}
                  >
                    Book Consultation
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>
    </div>
  );
}
