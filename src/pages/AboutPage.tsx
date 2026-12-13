import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { EditorialImage } from '../components/EditorialImage';
import { IndianOrnament } from '../components/IndianOrnament';
import { useStudio } from '../context/StudioContext';
import { STUDIO_IMAGES } from '../data/catalog';

export function AboutPage() {
  const { settings } = useStudio();

  return (
    <div className="bg-[#FAF7F2]">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#252321]/10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl space-y-5"
        >
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            About the Studio
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-[#252321] leading-[1.08]">
            A quiet sanctuary crafted for timeless bridal beauty.
          </h1>
          <p className="text-base text-[#4A4540] leading-relaxed max-w-2xl">
            {settings.studioName} brings together classical beauty craftsmanship, modern dermal preparation, and calm architectural warmth so every bride feels deeply cared for on her most memorable days.
          </p>
        </motion.div>
      </section>

      {/* Studio Story */}
      <section className="bg-white border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <EditorialImage
              src={STUDIO_IMAGES.atelier}
              alt="Private sunlit bridal suite"
              aspectClass="aspect-[4/3]"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">Our Story</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#252321]">
              Rooted in elegance, never rushed trends.
            </h2>
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              We founded the studio with a single conviction: Indian bridal beauty should celebrate the woman beneath the dupatta rather than mask her features. Over the years, we have curated private bridal suites illuminated by balanced natural daylight so undertones, kundan highlights, and silk weaves harmonize effortlessly from morning muhurtham vows through candlelit receptions.
            </p>
            <IndianOrnament className="justify-start pt-2" />
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              Every brush, sponge, skincare serum, and nail instrument follows strict hygiene protocols—giving clients complete peace of mind alongside luxury results.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-20 border-b border-[#252321]/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="pt-6 border-t border-[#C6A56B]/60 space-y-3">
            <p className="text-xs tracking-[0.12em] text-[#A6844C] font-medium">Mission</p>
            <h3 className="font-serif text-3xl font-normal text-[#252321]">
              Thoughtful artistry tailored to every individual.
            </h3>
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              To deliver serene, impeccably researched bridal makeover, hair, skincare, and nail experiences using authentic products and honest consultations.
            </p>
          </div>
          <div className="pt-6 border-t border-[#C6A56B]/60 space-y-3">
            <p className="text-xs tracking-[0.12em] text-[#A6844C] font-medium">Vision</p>
            <h3 className="font-serif text-3xl font-normal text-[#252321]">
              Setting the benchmark for calm luxury beauty.
            </h3>
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              To be the most trusted bridal atelier where modern editorial standards meet warm, attentive hospitality for brides and their families.
            </p>
          </div>
        </div>
      </section>

      {/* Lead Makeup Artist */}
      <section className="bg-white border-b border-[#252321]/10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
            <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
              Lead Artist & Creative Director
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#252321]">
              Crafted with editorial discipline and warmth.
            </h2>
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              Led by our principal bridal artist (editable in your studio profile), our team combines years of experience across traditional ceremonies, modern destination weddings, HD photography, and airbrush artistry.
            </p>
            <p className="text-[15px] text-[#4A4540] leading-relaxed">
              Every bridal booking begins with a detailed skin and style conversation so that on the wedding morning, everything unfolds smoothly and calmly.
            </p>
            <div className="pt-2">
              <Link
                to="/book"
                className="inline-flex px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
              >
                Book a Private Consultation
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2">
            <EditorialImage
              src={STUDIO_IMAGES.makeup}
              alt="Lead makeup artist applying bridal eyeshadow"
              aspectClass="aspect-[4/3]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
