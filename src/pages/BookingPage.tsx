import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStudio } from '../context/StudioContext';
import { SERVICE_CATEGORIES } from '../data/catalog';
import {
  computeAvailableSlots,
  formatDisplayTime,
  formatDuration,
  generateBookingRef,
  isDateDisabled,
  makeSlotLockId,
  todayDateStr,
} from '../lib/availability';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type { PaymentMode, PublicSlotRecord } from '../types/studio';

const STEP_LABELS = ['Service', 'Date', 'Time', 'Details', 'Confirm'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function buildCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ dateStr: string; day: number } | null> = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateStr: `${year}-${pad(month + 1)}-${pad(d)}`,
      day: d,
    });
  }
  return cells;
}

export function BookingPage() {
  const { services, packages, settings } = useStudio();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [serviceTab, setServiceTab] = useState<'services' | 'packages'>('services');
  const [catFilter, setCatFilter] = useState<string>('All');

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState('');

  // Live slot state
  const [dateSlots, setDateSlots] = useState<PublicSlotRecord[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [slotError, setSlotError] = useState('');

  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('pay_later');

  // Payment config
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  // Submission & Confirmation
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [paymentNote, setPaymentNote] = useState<string>('');

  // Pre-select from URL query parameters
  useEffect(() => {
    const svc = searchParams.get('service');
    const pkg = searchParams.get('package');
    if (svc && services.some((s) => s.id === svc)) {
      setSelectedServiceIds([svc]);
      setServiceTab('services');
    } else if (pkg && packages.some((p) => p.id === pkg)) {
      setSelectedPackageId(pkg);
      setServiceTab('packages');
    }
  }, [searchParams, services, packages]);

  // Check server Razorpay readiness
  useEffect(() => {
    fetch('/api/config/payment')
      .then((r) => r.json())
      .then((d) => setRazorpayConfigured(Boolean(d?.configured)))
      .catch(() => setRazorpayConfigured(false));
  }, []);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) || null,
    [packages, selectedPackageId]
  );

  const totalDuration = useMemo(() => {
    const pkgDur = selectedPackage ? Math.min(240, selectedPackage.sessionsCount * 120) : 0;
    const svcDur = selectedServices.reduce((acc, s) => acc + s.durationMinutes, 0);
    return Math.max(30, pkgDur + svcDur || 60);
  }, [selectedPackage, selectedServices]);

  const totalPrice = useMemo(() => {
    const pkgPrice = selectedPackage ? selectedPackage.priceAmount : 0;
    const svcPrice = selectedServices.reduce((acc, s) => acc + s.priceAmount, 0);
    return pkgPrice + svcPrice;
  }, [selectedPackage, selectedServices]);

  const priceLabel = useMemo(() => {
    if (totalPrice > 0) return `₹${totalPrice.toLocaleString('en-IN')}`;
    return 'Upon consultation';
  }, [totalPrice]);

  const depositAmount = useMemo(() => {
    if (totalPrice <= 0) return 0;
    return Math.round((totalPrice * (settings.depositPercent || 30)) / 100);
  }, [totalPrice, settings.depositPercent]);

  const payableAmount =
    paymentMode === 'full' ? totalPrice : paymentMode === 'deposit' ? depositAmount : 0;

  // Load real booked slots from Firestore whenever selectedDate changes
  const fetchSlotsForDate = async (dateStr: string): Promise<PublicSlotRecord[]> => {
    if (!dateStr) return [];
    setLoadingSlots(true);
    setSlotError('');
    try {
      const q = query(
        collection(db, 'publicSlots'),
        where('date', '==', dateStr),
        limit(100)
      );
      const snap = await getDocs(q);
      const records = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PublicSlotRecord, 'id'>),
      }));
      setDateSlots(records);
      return records;
    } catch (error) {
      setSlotError('Unable to load live slot availability right now. Please try again.');
      try {
        handleFirestoreError(error, OperationType.LIST, 'publicSlots');
      } catch {
        // surfaced via slotError banner
      }
      return [];
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (selectedDate) {
      setSelectedTime('');
      fetchSlotsForDate(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const computedSlots = useMemo(() => {
    if (!selectedDate) return [];
    return computeAvailableSlots(selectedDate, totalDuration, settings, dateSlots);
  }, [selectedDate, totalDuration, settings, dateSlots]);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const monthTitle = new Date(calYear, calMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const calendarCells = useMemo(
    () => buildCalendarDays(calYear, calMonth),
    [calYear, calMonth]
  );

  const goPrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const canGoStep2 = selectedServiceIds.length > 0 || Boolean(selectedPackageId);
  const canGoStep3 = Boolean(selectedDate) && !isDateDisabled(selectedDate, settings);
  const canGoStep4 = Boolean(selectedTime);
  const effectiveWhatsapp = sameAsMobile ? mobile : whatsapp;
  const canGoStep5 =
    customerName.trim().length >= 2 &&
    mobile.trim().length >= 7 &&
    effectiveWhatsapp.trim().length >= 7;

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setSubmitError('');
    setPaymentNote('');

    try {
      // Re-validate availability from Firestore right before confirming to prevent double booking
      const freshSlots = await fetchSlotsForDate(selectedDate);
      const freshComputed = computeAvailableSlots(
        selectedDate,
        totalDuration,
        settings,
        freshSlots
      );
      const chosen = freshComputed.find((s) => s.time === selectedTime);

      if (!chosen || !chosen.available) {
        setSubmitError(
          'This time slot was just reserved by another guest. Please select a different available time.'
        );
        setSelectedTime('');
        setStep(3);
        setSubmitting(false);
        return;
      }

      const bookingRef = generateBookingRef();
      const appointmentId = bookingRef;
      const slotLockId = makeSlotLockId(selectedDate, selectedTime);

      const batch = writeBatch(db);

      // 1. Non-PII public slot lock
      batch.set(doc(db, 'publicSlots', slotLockId), {
        date: selectedDate,
        time: selectedTime,
        startMinutes: chosen.startMinutes,
        endMinutes: chosen.endMinutes,
        bookingRef,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // 2. PII-protected appointment record (linked atomically via existsAfter)
      batch.set(doc(db, 'appointments', appointmentId), {
        bookingRef,
        customerName: customerName.trim().slice(0, 100),
        mobile: mobile.trim().slice(0, 25),
        whatsapp: effectiveWhatsapp.trim().slice(0, 25),
        email: email.trim().slice(0, 120),
        serviceIds: selectedServiceIds,
        serviceNames: selectedServices.map((s) => s.name),
        packageId: selectedPackage?.id || '',
        packageName: selectedPackage?.name || '',
        date: selectedDate,
        time: selectedTime,
        startMinutes: chosen.startMinutes,
        endMinutes: chosen.endMinutes,
        durationMinutes: totalDuration,
        totalPrice,
        priceLabel,
        notes: notes.trim().slice(0, 600),
        status: 'pending',
        paymentStatus: 'unpaid',
        paymentAmount: payableAmount,
        paymentMode,
        paymentRef: '',
        slotLockId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setConfirmedRef(bookingRef);

      if (paymentMode !== 'pay_later' && totalPrice > 0) {
        if (!razorpayConfigured) {
          setPaymentNote(
            'Your booking request is saved as Pending. Online Razorpay payment is awaiting server credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).'
          );
        } else {
          const orderRes = await fetch('/api/payments/razorpay/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: payableAmount, bookingRef }),
          });
          const orderData = await orderRes.json();
          if (orderRes.ok && orderData.orderId) {
            setPaymentNote(
              `Razorpay Order ${orderData.orderId} initialized securely for ₹${payableAmount.toLocaleString('en-IN')}. Complete payment via Razorpay checkout or pay at the studio.`
            );
          } else {
            setPaymentNote(
              orderData?.error || 'Booking saved as Pending. Please complete payment at the studio.'
            );
          }
        }
      }
    } catch (error) {
      setSubmitError(
        'Could not complete your booking right now. Please try again or reach out on WhatsApp.'
      );
      try {
        handleFirestoreError(error, OperationType.WRITE, 'appointments/publicSlots');
      } catch {
        // Error logged structurally and displayed cleanly
      }
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummaryUrl = buildWhatsAppUrl(settings.whatsappNumber, {
    bookingRef: confirmedRef || undefined,
    customerName,
    packageName: selectedPackage?.name,
    serviceNames: selectedServices.map((s) => s.name),
    date: selectedDate,
    time: selectedTime ? formatDisplayTime(selectedTime) : undefined,
    contactNumber: mobile,
    notes,
  });

  const activeServices = services.filter((s) => s.isActive);
  const filteredServices =
    catFilter === 'All'
      ? activeServices
      : activeServices.filter((s) => s.category === catFilter);

  return (
    <div className="bg-[#FAF7F2] min-h-screen py-12 lg:py-16">
      <div className="max-w-5xl mx-auto px-5 sm:px-8">
        {/* Header */}
        <div className="space-y-3 mb-10">
          <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
            Private Studio Reservation
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#252321]">
            Book Your Appointment
          </h1>
          <p className="text-sm text-[#4A4540] max-w-xl">
            Live availability is checked directly against our studio schedule to prevent double bookings.
          </p>
        </div>

        {/* Step Indicator */}
        {!confirmedRef && (
          <div className="flex items-center justify-between border-b border-[#252321]/10 pb-5 mb-8 overflow-x-auto gap-4">
            {STEP_LABELS.map((label, idx) => {
              const stepNum = idx + 1;
              const isActive = step === stepNum;
              const isDone = step > stepNum;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (stepNum < step) setStep(stepNum);
                  }}
                  disabled={stepNum > step}
                  className={`flex items-center gap-2 text-xs tracking-[0.06em] whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#252321] font-medium'
                      : isDone
                      ? 'text-[#A6844C]'
                      : 'text-[#9A9085]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 flex items-center justify-center border text-[11px] tabular-nums ${
                      isActive
                        ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                        : isDone
                        ? 'bg-[#C6A56B]/15 text-[#A6844C] border-[#C6A56B]'
                        : 'border-[#252321]/15'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : stepNum}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Confirmed Success Screen */}
        {confirmedRef ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#252321]/10 p-8 sm:p-12 space-y-8"
          >
            <div className="text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#C6A56B] mx-auto" strokeWidth={1.5} />
              <p className="text-xs tracking-[0.14em] text-[#A6844C] font-medium">
                Status: Pending Studio Confirmation
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#252321]">
                Your Appointment Is Reserved
              </h2>
              <p className="text-sm text-[#4A4540] max-w-lg mx-auto">
                Your preferred time slot has been locked in our schedule. Reference number:
              </p>
              <p className="font-mono text-lg tracking-wider text-[#252321] bg-[#FAF7F2] inline-block px-5 py-2 border border-[#252321]/12 tabular-nums">
                {confirmedRef}
              </p>
            </div>

            {paymentNote && (
              <div className="p-4 bg-[#FAF7F2] border border-[#C6A56B]/40 text-xs text-[#4A4540] leading-relaxed">
                {paymentNote}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-y border-[#252321]/10 text-sm">
              <div className="space-y-1.5">
                <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Client</p>
                <p className="font-medium text-[#252321]">{customerName}</p>
                <p className="text-[#4A4540] tabular-nums">{mobile}</p>
                {email && <p className="text-[#4A4540]">{email}</p>}
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Date & Time</p>
                <p className="font-medium text-[#252321] tabular-nums">
                  {selectedDate} · {formatDisplayTime(selectedTime)}
                </p>
                <p className="text-[#4A4540] tabular-nums">
                  Estimated Duration: {formatDuration(totalDuration)}
                </p>
                <p className="text-[#4A4540] tabular-nums">Estimated Tariff: {priceLabel}</p>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Selected Services</p>
                <p className="text-[#252321]">
                  {[selectedPackage?.name, ...selectedServices.map((s) => s.name)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href={whatsappSummaryUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3.5 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#C6A56B]" />
                Send Enquiry on WhatsApp
              </a>
              <Link
                to="/"
                className="px-7 py-3.5 text-xs tracking-[0.08em] border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B] transition-colors"
              >
                Return Home
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="bg-white border border-[#252321]/10 p-6 sm:p-10">
            <AnimatePresence mode="wait">
              {/* STEP 1: Select Service / Package */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-serif text-3xl text-[#252321] font-normal">
                      Select Service(s) or Bridal Package
                    </h2>
                    <div className="flex border border-[#252321]/15">
                      <button
                        type="button"
                        onClick={() => setServiceTab('services')}
                        className={`px-4 py-2 text-xs tracking-[0.04em] transition-colors ${
                          serviceTab === 'services'
                            ? 'bg-[#252321] text-[#FAF7F2]'
                            : 'text-[#4A4540] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        Services ({selectedServiceIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceTab('packages')}
                        className={`px-4 py-2 text-xs tracking-[0.04em] transition-colors ${
                          serviceTab === 'packages'
                            ? 'bg-[#252321] text-[#FAF7F2]'
                            : 'text-[#4A4540] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        Bridal Packages {selectedPackageId ? '(1)' : ''}
                      </button>
                    </div>
                  </div>

                  {serviceTab === 'services' ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setCatFilter('All')}
                          className={`px-3 py-1.5 text-[11px] border whitespace-nowrap shrink-0 ${
                            catFilter === 'All'
                              ? 'bg-[#252321] text-white border-[#252321]'
                              : 'border-[#252321]/15 text-[#4A4540]'
                          }`}
                        >
                          All
                        </button>
                        {SERVICE_CATEGORIES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCatFilter(c)}
                            className={`px-3 py-1.5 text-[11px] border whitespace-nowrap shrink-0 ${
                              catFilter === c
                                ? 'bg-[#252321] text-white border-[#252321]'
                                : 'border-[#252321]/15 text-[#4A4540]'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                        {filteredServices.map((svc) => {
                          const picked = selectedServiceIds.includes(svc.id);
                          return (
                            <button
                              key={svc.id}
                              type="button"
                              onClick={() => toggleService(svc.id)}
                              className={`text-left p-4 border transition-colors flex items-start justify-between gap-3 ${
                                picked
                                  ? 'border-[#C6A56B] bg-[#FAF7F2]'
                                  : 'border-[#252321]/10 hover:border-[#C6A56B]/60'
                              }`}
                            >
                              <div className="space-y-1">
                                <p className="text-[11px] text-[#786F66]">
                                  {svc.category} · <span className="tabular-nums">{formatDuration(svc.durationMinutes)}</span>
                                </p>
                                <p className="font-serif text-lg text-[#252321] leading-snug">
                                  {svc.name}
                                </p>
                                <p className="text-xs text-[#4A4540] tabular-nums">
                                  {svc.priceAmount > 0
                                    ? `₹${svc.priceAmount.toLocaleString('en-IN')}`
                                    : svc.priceLabel}
                                </p>
                              </div>
                              <span
                                className={`w-5 h-5 border flex items-center justify-center shrink-0 mt-1 ${
                                  picked
                                    ? 'bg-[#252321] border-[#252321] text-white'
                                    : 'border-[#252321]/25'
                                }`}
                              >
                                {picked && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {packages
                        .filter((p) => p.isActive)
                        .map((pkg) => {
                          const picked = selectedPackageId === pkg.id;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() =>
                                setSelectedPackageId((prev) => (prev === pkg.id ? '' : pkg.id))
                              }
                              className={`text-left p-5 border transition-colors space-y-2 ${
                                picked
                                  ? 'border-[#C6A56B] bg-[#FAF7F2]'
                                  : 'border-[#252321]/12 hover:border-[#C6A56B]/60'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[11px] tracking-[0.06em] text-[#A6844C] tabular-nums">
                                  {pkg.sessionsCount} {pkg.sessionsCount > 1 ? 'Sessions' : 'Session'}
                                </p>
                                {picked && <Check className="w-4 h-4 text-[#C6A56B]" />}
                              </div>
                              <p className="font-serif text-2xl text-[#252321]">{pkg.name}</p>
                              <p className="text-xs text-[#4A4540] leading-relaxed">
                                {pkg.description}
                              </p>
                              <p className="text-xs font-medium text-[#252321] pt-2 tabular-nums">
                                {pkg.priceAmount > 0
                                  ? `₹${pkg.priceAmount.toLocaleString('en-IN')}`
                                  : pkg.priceLabel}
                              </p>
                            </button>
                          );
                        })}
                    </div>
                  )}

                  {/* Summary Strip */}
                  <div className="pt-6 border-t border-[#252321]/10 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-[#4A4540] space-y-0.5 tabular-nums">
                      <p>
                        Duration: <strong className="text-[#252321]">{formatDuration(totalDuration)}</strong>
                      </p>
                      <p>
                        Estimated Total: <strong className="text-[#252321]">{priceLabel}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canGoStep2}
                      onClick={() => setStep(2)}
                      className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] disabled:opacity-40 hover:bg-[#3A3531] transition-colors"
                    >
                      Continue to Date
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: Select Date */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-3xl text-[#252321] font-normal">
                      Choose Your Preferred Date
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goPrevMonth}
                        className="p-2 border border-[#252321]/15 hover:border-[#C6A56B]"
                        aria-label="Previous month"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-medium min-w-[130px] text-center">
                        {monthTitle}
                      </span>
                      <button
                        type="button"
                        onClick={goNextMonth}
                        className="p-2 border border-[#252321]/15 hover:border-[#C6A56B]"
                        aria-label="Next month"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-[#786F66] pb-2 border-b border-[#252321]/10">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((cell, i) => {
                      if (!cell) return <div key={`empty-${i}`} />;
                      const disabled = isDateDisabled(cell.dateStr, settings);
                      const isSelected = selectedDate === cell.dateStr;
                      const isToday = cell.dateStr === todayDateStr();
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedDate(cell.dateStr)}
                          className={`h-11 sm:h-12 text-sm tabular-nums border transition-colors ${
                            isSelected
                              ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                              : disabled
                              ? 'bg-[#F5F1EB] text-[#B8AEA2] border-transparent cursor-not-allowed line-through'
                              : isToday
                              ? 'border-[#C6A56B] text-[#252321] hover:bg-[#FAF7F2]'
                              : 'border-[#252321]/10 text-[#252321] hover:border-[#C6A56B]'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs text-[#786F66] flex items-center gap-2">
                    <CalendarDays className="w-3.5 h-3.5 text-[#C6A56B]" />
                    Past dates, studio holidays, and closed days are automatically disabled.
                  </p>

                  <div className="pt-6 border-t border-[#252321]/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-5 py-2.5 text-xs border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!canGoStep3}
                      onClick={() => setStep(3)}
                      className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] disabled:opacity-40 hover:bg-[#3A3531] transition-colors"
                    >
                      Continue to Time
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: Select Time Slot */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="space-y-1">
                    <h2 className="font-serif text-3xl text-[#252321] font-normal">
                      Available Time Slots
                    </h2>
                    <p className="text-xs text-[#786F66] tabular-nums">
                      Date: {selectedDate} · Required duration: {formatDuration(totalDuration)}
                    </p>
                  </div>

                  {slotError && (
                    <div className="p-3.5 bg-[#FDF3F2] border border-[#D9A19B] text-xs text-[#7A2D26]">
                      {slotError}
                    </div>
                  )}

                  {submitError && (
                    <div className="p-3.5 bg-[#FDF3F2] border border-[#D9A19B] text-xs text-[#7A2D26]">
                      {submitError}
                    </div>
                  )}

                  {loadingSlots ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#786F66]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#C6A56B]" />
                      Checking live studio schedule...
                    </div>
                  ) : computedSlots.length === 0 ? (
                    <div className="py-12 text-center space-y-2 border border-[#252321]/10 bg-[#FAF7F2]">
                      <Clock className="w-5 h-5 mx-auto text-[#C6A56B]" />
                      <p className="font-serif text-xl text-[#252321]">No slots remaining on this date</p>
                      <p className="text-xs text-[#786F66]">Please choose another date or shorter service duration.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {computedSlots.map((slot) => {
                        const picked = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`py-3 px-3 text-center border transition-colors tabular-nums ${
                              picked
                                ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                                : slot.available
                                ? 'border-[#252321]/15 text-[#252321] hover:border-[#C6A56B]'
                                : 'bg-[#F5F1EB] text-[#B8AEA2] border-transparent cursor-not-allowed'
                            }`}
                          >
                            <span className="block text-sm">{slot.label}</span>
                            {!slot.available && (
                              <span className="block text-[10px] mt-0.5">{slot.reason || 'Booked'}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-6 border-t border-[#252321]/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-5 py-2.5 text-xs border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!canGoStep4}
                      onClick={() => setStep(4)}
                      className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] disabled:opacity-40 hover:bg-[#3A3531] transition-colors"
                    >
                      Continue to Details
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 4: Customer Info & Payment Option */}
              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <h2 className="font-serif text-3xl text-[#252321] font-normal">
                    Your Contact Details
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs tracking-[0.04em] text-[#4A4540]">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                        placeholder="Enter your full name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs tracking-[0.04em] text-[#4A4540]">Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B] tabular-nums"
                        placeholder="+91 98000 00000"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#4A4540] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                        className="accent-[#252321]"
                      />
                      WhatsApp number is the same as my mobile number
                    </label>
                    {!sameAsMobile && (
                      <div className="space-y-1.5 max-w-sm">
                        <label className="text-xs tracking-[0.04em] text-[#4A4540]">WhatsApp Number *</label>
                        <input
                          type="tel"
                          required
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B] tabular-nums"
                          placeholder="+91 98000 00000"
                        />
                      </div>
                    )}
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
                    <label className="text-xs tracking-[0.04em] text-[#4A4540]">Additional Requirements</label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                      placeholder="Outfit color, skin sensitivity notes, jewellery draping, or family bookings..."
                    />
                  </div>

                  {/* Payment Preference */}
                  <div className="pt-4 border-t border-[#252321]/10 space-y-3">
                    <div className="flex items-center gap-2 text-xs tracking-[0.06em] text-[#4A4540]">
                      <CreditCard className="w-3.5 h-3.5 text-[#C6A56B]" />
                      Payment Preference
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMode('pay_later')}
                        className={`p-3.5 text-left border text-xs transition-colors ${
                          paymentMode === 'pay_later'
                            ? 'border-[#C6A56B] bg-[#FAF7F2]'
                            : 'border-[#252321]/12'
                        }`}
                      >
                        <p className="font-medium text-[#252321]">Reserve & Pay at Studio</p>
                        <p className="text-[#786F66] mt-0.5">No online payment required now</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMode('deposit')}
                        disabled={totalPrice <= 0}
                        className={`p-3.5 text-left border text-xs transition-colors disabled:opacity-45 ${
                          paymentMode === 'deposit'
                            ? 'border-[#C6A56B] bg-[#FAF7F2]'
                            : 'border-[#252321]/12'
                        }`}
                      >
                        <p className="font-medium text-[#252321]">
                          Advance Deposit ({settings.depositPercent}%)
                        </p>
                        <p className="text-[#786F66] mt-0.5 tabular-nums">
                          {totalPrice > 0
                            ? `₹${depositAmount.toLocaleString('en-IN')} via Razorpay`
                            : 'Available once pricing is set'}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMode('full')}
                        disabled={totalPrice <= 0}
                        className={`p-3.5 text-left border text-xs transition-colors disabled:opacity-45 ${
                          paymentMode === 'full'
                            ? 'border-[#C6A56B] bg-[#FAF7F2]'
                            : 'border-[#252321]/12'
                        }`}
                      >
                        <p className="font-medium text-[#252321]">Full Online Payment</p>
                        <p className="text-[#786F66] mt-0.5 tabular-nums">
                          {totalPrice > 0
                            ? `₹${totalPrice.toLocaleString('en-IN')} via Razorpay`
                            : 'Available once pricing is set'}
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#252321]/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-5 py-2.5 text-xs border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!canGoStep5}
                      onClick={() => setStep(5)}
                      className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] disabled:opacity-40 hover:bg-[#3A3531] transition-colors"
                    >
                      Review Booking
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 5: Review & Confirm */}
              {step === 5 && (
                <motion.div
                  key="step5"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C6A56B]" />
                    <h2 className="font-serif text-3xl text-[#252321] font-normal">
                      Review Your Reservation
                    </h2>
                  </div>

                  {submitError && (
                    <div className="p-3.5 bg-[#FDF3F2] border border-[#D9A19B] text-xs text-[#7A2D26]">
                      {submitError}
                    </div>
                  )}

                  <div className="bg-[#FAF7F2] border border-[#252321]/10 p-6 space-y-5 text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Client Name</p>
                        <p className="text-[#252321] font-medium mt-0.5">{customerName}</p>
                      </div>
                      <div>
                        <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Mobile / WhatsApp</p>
                        <p className="text-[#252321] mt-0.5 tabular-nums">
                          {mobile} / {effectiveWhatsapp}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Date & Time</p>
                        <p className="text-[#252321] font-medium mt-0.5 tabular-nums">
                          {selectedDate} · {formatDisplayTime(selectedTime)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Duration & Tariff</p>
                        <p className="text-[#252321] mt-0.5 tabular-nums">
                          {formatDuration(totalDuration)} · {priceLabel}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#252321]/10">
                      <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Selected Services</p>
                      <p className="text-[#252321] mt-1">
                        {[selectedPackage?.name, ...selectedServices.map((s) => s.name)]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>

                    {notes && (
                      <div className="pt-4 border-t border-[#252321]/10">
                        <p className="text-[11px] tracking-[0.08em] text-[#786F66]">Notes</p>
                        <p className="text-[#4A4540] mt-1">{notes}</p>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-[#786F66] leading-relaxed">
                    Confirming your booking locks this slot immediately in our database and creates a unique reference. Sending a WhatsApp message alone does not reserve a slot.
                  </p>

                  <div className="pt-4 border-t border-[#252321]/10 flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="px-5 py-2.5 text-xs border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B]"
                    >
                      Back
                    </button>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={whatsappSummaryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 text-xs tracking-[0.06em] border border-[#252321]/20 text-[#252321] hover:border-[#C6A56B] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Send Enquiry on WhatsApp
                      </a>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmBooking}
                        className="inline-flex items-center gap-2 px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] disabled:opacity-50 hover:bg-[#3A3531] transition-colors"
                      >
                        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {submitting ? 'Confirming...' : 'Confirm Booking'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
