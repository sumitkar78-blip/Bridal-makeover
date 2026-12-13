import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/whatsapp';

export function ContactPage() {
  const { settings } = useStudio();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (message.trim().length < 5) {
      setErrorMsg('Please share a brief note about your enquiry.');
      return;
    }

    setSubmitting(true);
    try {
      const inquiryId = `INQ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      await setDoc(doc(db, 'contactInquiries', inquiryId), {
        name: name.trim().slice(0, 100),
        phone: phone.trim().slice(0, 25),
        email: email.trim().slice(0, 120),
        message: message.trim().slice(0, 1000),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'contactInquiries');
      } catch {
        setErrorMsg('We could not save your enquiry right now. Please try WhatsApp or call the studio.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const waHref = buildWhatsAppUrl(settings.whatsappNumber, {
    customerName: name || undefined,
    contactNumber: phone || undefined,
    notes: message || undefined,
  });

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#252321]/10">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Get in Touch
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-[#252321]">
            Visit or Message the Atelier
          </h1>
          <p className="text-[15px] text-[#4A4540] leading-relaxed max-w-2xl">
            All studio contact details below are editable placeholders managed directly inside the Studio Admin dashboard.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Info Column */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <MapPin className="w-4 h-4 text-[#C6A56B] mt-1 shrink-0" />
              <div>
                <h2 className="text-xs tracking-[0.08em] text-[#786F66]">Studio Address</h2>
                <p className="text-sm text-[#252321] mt-1 leading-relaxed">{settings.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Phone className="w-4 h-4 text-[#C6A56B] mt-1 shrink-0" />
              <div>
                <h2 className="text-xs tracking-[0.08em] text-[#786F66]">Telephone</h2>
                <p className="text-sm text-[#252321] mt-1 tabular-nums">{settings.phone}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <MessageCircle className="w-4 h-4 text-[#C6A56B] mt-1 shrink-0" />
              <div>
                <h2 className="text-xs tracking-[0.08em] text-[#786F66]">WhatsApp Concierge</h2>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[#252321] underline decoration-[#C6A56B] underline-offset-4 hover:text-[#A6844C] mt-1 inline-block tabular-nums"
                >
                  +{settings.whatsappNumber.replace(/\D/g, '')}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Mail className="w-4 h-4 text-[#C6A56B] mt-1 shrink-0" />
              <div>
                <h2 className="text-xs tracking-[0.08em] text-[#786F66]">Email</h2>
                <p className="text-sm text-[#252321] mt-1">{settings.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Instagram className="w-4 h-4 text-[#C6A56B] mt-1 shrink-0" />
              <div>
                <h2 className="text-xs tracking-[0.08em] text-[#786F66]">Instagram</h2>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[#252321] hover:text-[#A6844C] mt-1 inline-block"
                >
                  @maisonaurelia.studio
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#252321]/10 space-y-2">
            <h2 className="text-xs tracking-[0.08em] text-[#786F66]">Opening Hours</h2>
            <p className="text-sm text-[#252321] tabular-nums">
              Tuesday – Sunday: {settings.openingTime} – {settings.closingTime}
            </p>
            <p className="text-xs text-[#786F66]">Closed Mondays (private bridal requests available)</p>
          </div>

          <div className="pt-2">
            <Link
              to="/book"
              className="inline-flex px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
            >
              Book Appointment
            </Link>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white border border-[#252321]/10 p-8 sm:p-10">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-8 h-8 text-[#A6844C] mx-auto" strokeWidth={1.5} />
              <h2 className="font-serif text-3xl text-[#252321]">Enquiry Received</h2>
              <p className="text-sm text-[#4A4540] max-w-md mx-auto leading-relaxed">
                Thank you for writing to {settings.studioName}. Our studio concierge will respond promptly via phone or WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 text-xs border border-[#252321]/20 hover:border-[#C6A56B]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="font-serif text-3xl text-[#252321]">Send an Enquiry</h2>
                <p className="text-sm text-[#786F66] mt-1">
                  Have a question about bridal dates, destination weddings, or skin prep? Write to us below.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 bg-[#FDF3F2] border border-[#D9A19B] text-xs text-[#7A2D26]">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs tracking-[0.04em] text-[#4A4540]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                    placeholder="Your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs tracking-[0.04em] text-[#4A4540]">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B] tabular-nums"
                    placeholder="+91 98000 00000"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs tracking-[0.04em] text-[#4A4540]">Email Address (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs tracking-[0.04em] text-[#4A4540]">Message *</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                  placeholder="Tell us about your event date, preferred services, or questions..."
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs tracking-[0.06em] border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Message on WhatsApp
                </a>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Google Maps Location */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pb-20">
        <div className="bg-white border border-[#252321]/10 overflow-hidden">
          <iframe
            title="Maison Aurelia Studio Location"
            src={settings.mapsEmbedUrl}
            className="w-full h-80 border-0 grayscale-[35%] contrast-[0.95]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
