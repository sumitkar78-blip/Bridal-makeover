import { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialImage } from '../components/EditorialImage';
import { GALLERY_ITEMS } from '../data/catalog';
import type { GalleryItem } from '../types/studio';

const GALLERY_FILTERS: Array<'All' | GalleryItem['category']> = [
  'All',
  'Bridal',
  'HD Makeup',
  'Airbrush',
  'Engagement',
  'Party Makeup',
  'Hairstyling',
  'Nail Art',
  'Skincare',
];

export function GalleryPage() {
  const [filter, setFilter] = useState<'All' | GalleryItem['category']>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visible =
    filter === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === filter);

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pt-16 pb-10 border-b border-[#252321]/10">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Portfolio & Editorial Archive
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-[#252321]">
            Bridal Transformation Gallery
          </h1>
          <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-2xl">
            Curated studies in luminous skin, classic hairstyling, couture nail finishes, and quiet studio hospitality.
          </p>
        </div>

        <div className="mt-10 flex items-center gap-2 overflow-x-auto pb-2">
          {GALLERY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 text-xs tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors border ${
                filter === cat
                  ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                  : 'bg-white text-[#4A4540] border-[#252321]/12 hover:border-[#C6A56B]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {visible.map((item) => (
            <motion.button
              layout
              key={item.id}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="group text-left block"
            >
              <EditorialImage
                src={item.imageUrl}
                alt={item.title}
                aspectClass="aspect-[4/3]"
                imgClassName="group-hover:scale-105"
              />
              <div className="pt-3 flex items-baseline justify-between gap-4">
                <h2 className="font-serif text-xl text-[#252321] group-hover:text-[#A6844C] transition-colors">
                  {item.title}
                </h2>
                <span className="text-[11px] tracking-[0.06em] text-[#786F66] whitespace-nowrap">
                  {item.category}
                </span>
              </div>
              <p className="text-xs text-[#786F66] mt-1 line-clamp-2">{item.caption}</p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full bg-[#252321] text-[#FAF7F2] overflow-hidden shadow-2xl"
            >
              <div className="relative">
                <img
                  src={lightboxItem.imageUrl}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[70vh] object-cover"
                />
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  className="absolute top-3 right-3 p-2.5 bg-[#252321]/85 text-[#FAF7F2] hover:bg-[#252321] transition-colors"
                  aria-label="Close lightbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] tracking-[0.1em] text-[#C6A56B]">{lightboxItem.category}</p>
                  <h3 className="font-serif text-2xl font-normal mt-0.5">{lightboxItem.title}</h3>
                  <p className="text-sm text-[#D6CEC4] mt-1">{lightboxItem.caption}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
