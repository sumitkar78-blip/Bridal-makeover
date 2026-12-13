import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarCheck,
  Check,
  Database,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  DEFAULT_STUDIO_SETTINGS,
  INITIAL_PACKAGES,
  INITIAL_SERVICES,
  SERVICE_CATEGORIES,
} from '../data/catalog';
import { formatDisplayTime, formatDuration, todayDateStr } from '../lib/availability';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type {
  AppointmentRecord,
  AppointmentStatus,
  BeautyService,
  BridalPackage,
  ContactInquiryRecord,
  ServiceCategory,
  StudioSettings,
} from '../types/studio';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'packages'
  | 'availability'
  | 'inquiries';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    signInAdmin,
    signOutAdmin,
    services,
    packages,
    settings,
    refreshCatalog,
    isUsingFallbackCatalog,
  } = useStudio();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Appointment filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [dateFilter, setDateFilter] = useState('');

  // Service editing state
  const [editingService, setEditingService] = useState<Partial<BeautyService> | null>(null);

  // Package editing state
  const [editingPackage, setEditingPackage] = useState<Partial<BridalPackage> | null>(null);
  const [pkgServicesText, setPkgServicesText] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<StudioSettings>(settings);
  const [newHolidayDate, setNewHolidayDate] = useState('');

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showMsg = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner(null), 5000);
  };

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [apptSnap, inqSnap] = await Promise.all([
        getDocs(query(collection(db, 'appointments'), orderBy('createdAt', 'desc'), limit(150))),
        getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(100))),
      ]);

      setAppointments(
        apptSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppointmentRecord, 'id'>),
        }))
      );
      setInquiries(
        inqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ContactInquiryRecord, 'id'>),
        }))
      );
    } catch (error) {
      showMsg('err', 'Unable to load appointments. Check Firestore rules and sign-in status.');
      try {
        handleFirestoreError(error, OperationType.LIST, 'appointments');
      } catch {
        // logged
      }
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isAdmin]);

  // Seed initial catalog into Firestore (explicit owner action only)
  const handleSeedCatalog = async () => {
    try {
      setLoadingAdminData(true);
      const batch = writeBatch(db);

      INITIAL_SERVICES.slice(0, 45).forEach((svc) => {
        batch.set(doc(db, 'services', svc.id), {
          name: svc.name,
          category: svc.category,
          description: svc.description,
          priceLabel: svc.priceLabel,
          priceAmount: svc.priceAmount,
          durationMinutes: svc.durationMinutes,
          imageUrl: svc.imageUrl || '',
          isActive: svc.isActive,
          isFeatured: Boolean(svc.isFeatured),
          sortOrder: svc.sortOrder || 10,
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();

      const batch2 = writeBatch(db);
      INITIAL_SERVICES.slice(45).forEach((svc) => {
        batch2.set(doc(db, 'services', svc.id), {
          name: svc.name,
          category: svc.category,
          description: svc.description,
          priceLabel: svc.priceLabel,
          priceAmount: svc.priceAmount,
          durationMinutes: svc.durationMinutes,
          imageUrl: svc.imageUrl || '',
          isActive: svc.isActive,
          isFeatured: Boolean(svc.isFeatured),
          sortOrder: svc.sortOrder || 10,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_PACKAGES.forEach((pkg) => {
        batch2.set(doc(db, 'packages', pkg.id), {
          name: pkg.name,
          tagline: pkg.tagline || '',
          description: pkg.description,
          includedServices: pkg.includedServices,
          sessionsCount: pkg.sessionsCount,
          consultationDetails: pkg.consultationDetails || '',
          priceLabel: pkg.priceLabel,
          priceAmount: pkg.priceAmount,
          isActive: pkg.isActive,
          sortOrder: pkg.sortOrder || 1,
          updatedAt: serverTimestamp(),
        });
      });

      batch2.set(doc(db, 'settings', 'studio'), {
        ...DEFAULT_STUDIO_SETTINGS,
        updatedAt: serverTimestamp(),
      });

      await batch2.commit();
      await refreshCatalog();
      showMsg('ok', 'Starter catalog, bridal packages, and studio settings synced to Firestore.');
    } catch (error) {
      showMsg('err', 'Failed to seed catalog. Verify admin permissions.');
      try {
        handleFirestoreError(error, OperationType.WRITE, 'services/packages/settings');
      } catch {
        // logged
      }
    } finally {
      setLoadingAdminData(false);
    }
  };

  // Update appointment status & sync publicSlot lock atomically
  const updateAppointmentStatus = async (appt: AppointmentRecord, nextStatus: AppointmentStatus) => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'appointments', appt.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      if (appt.slotLockId) {
        batch.update(doc(db, 'publicSlots', appt.slotLockId), {
          status: nextStatus,
        });
      }
      await batch.commit();
      setAppointments((prev) =>
        prev.map((a) => (a.id === appt.id ? { ...a, status: nextStatus } : a))
      );
      showMsg('ok', `Booking ${appt.bookingRef} marked as ${nextStatus}.`);
    } catch (error) {
      showMsg('err', 'Could not update appointment status.');
      try {
        handleFirestoreError(error, OperationType.UPDATE, `appointments/${appt.id}`);
      } catch {
        // logged
      }
    }
  };

  // Save Service
  const handleSaveService = async () => {
    if (!editingService?.name || !editingService?.category) {
      showMsg('err', 'Service name and category are required.');
      return;
    }
    const id =
      editingService.id ||
      `svc-${editingService.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32)}-${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'services', id), {
        name: editingService.name.trim().slice(0, 120),
        category: editingService.category,
        description: (editingService.description || 'Luxury studio service tailored to you.').trim().slice(0, 500),
        priceLabel: (editingService.priceLabel || 'Upon consultation').trim().slice(0, 60),
        priceAmount: Number(editingService.priceAmount) || 0,
        durationMinutes: Math.max(10, Number(editingService.durationMinutes) || 60),
        imageUrl: (editingService.imageUrl || '').trim().slice(0, 500),
        isActive: editingService.isActive !== false,
        isFeatured: Boolean(editingService.isFeatured),
        sortOrder: Number(editingService.sortOrder) || 50,
        updatedAt: serverTimestamp(),
      });
      setEditingService(null);
      await refreshCatalog();
      showMsg('ok', 'Service saved to Firestore.');
    } catch (error) {
      showMsg('err', 'Failed to save service.');
      try {
        handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
      } catch {
        // logged
      }
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'services', id));
      await refreshCatalog();
      showMsg('ok', 'Service removed.');
    } catch {
      showMsg('err', 'Could not delete service.');
    }
  };

  // Save Package
  const handleSavePackage = async () => {
    if (!editingPackage?.name || !editingPackage.id) {
      showMsg('err', 'Package name is required.');
      return;
    }
    const includedList = pkgServicesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 20);

    try {
      await setDoc(doc(db, 'packages', editingPackage.id), {
        name: editingPackage.name.trim().slice(0, 120),
        tagline: (editingPackage.tagline || '').trim().slice(0, 160),
        description: (editingPackage.description || '').trim().slice(0, 600),
        includedServices: includedList.length > 0 ? includedList : ['Custom bridal styling'],
        sessionsCount: Math.max(1, Number(editingPackage.sessionsCount) || 1),
        consultationDetails: (editingPackage.consultationDetails || '').trim().slice(0, 300),
        priceLabel: (editingPackage.priceLabel || 'Upon consultation').trim().slice(0, 60),
        priceAmount: Number(editingPackage.priceAmount) || 0,
        isActive: editingPackage.isActive !== false,
        sortOrder: Number(editingPackage.sortOrder) || 1,
        updatedAt: serverTimestamp(),
      });
      setEditingPackage(null);
      await refreshCatalog();
      showMsg('ok', 'Bridal package updated.');
    } catch (error) {
      showMsg('err', 'Failed to update bridal package.');
      try {
        handleFirestoreError(error, OperationType.WRITE, `packages/${editingPackage.id}`);
      } catch {
        // logged
      }
    }
  };

  // Save Settings
  const handleSaveSettings = async () => {
    try {
      await setDoc(doc(db, 'settings', 'studio'), {
        studioName: settingsForm.studioName.trim().slice(0, 100),
        address: settingsForm.address.trim().slice(0, 300),
        phone: settingsForm.phone.trim().slice(0, 40),
        whatsappNumber: settingsForm.whatsappNumber.trim().slice(0, 30),
        email: settingsForm.email.trim().slice(0, 120),
        instagramUrl: settingsForm.instagramUrl.trim().slice(0, 200),
        mapsEmbedUrl: settingsForm.mapsEmbedUrl.trim().slice(0, 500),
        openingTime: settingsForm.openingTime,
        closingTime: settingsForm.closingTime,
        workingDays: settingsForm.workingDays,
        slotIntervalMinutes: Math.max(15, Number(settingsForm.slotIntervalMinutes) || 30),
        dailyCapacity: Math.max(1, Number(settingsForm.dailyCapacity) || 8),
        depositPercent: Math.min(100, Math.max(0, Number(settingsForm.depositPercent) || 30)),
        holidays: settingsForm.holidays,
        blockedDates: settingsForm.blockedDates,
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
      showMsg('ok', 'Studio availability & contact settings saved.');
    } catch (error) {
      showMsg('err', 'Failed to save settings.');
      try {
        handleFirestoreError(error, OperationType.WRITE, 'settings/studio');
      } catch {
        // logged
      }
    }
  };

  const toggleWorkingDay = (dayIdx: number) => {
    setSettingsForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(dayIdx)
        ? prev.workingDays.filter((d) => d !== dayIdx)
        : [...prev.workingDays, dayIdx].sort(),
    }));
  };

  const addHoliday = () => {
    if (!newHolidayDate || settingsForm.holidays.includes(newHolidayDate)) return;
    setSettingsForm((prev) => ({
      ...prev,
      holidays: [...prev.holidays, newHolidayDate].sort(),
    }));
    setNewHolidayDate('');
  };

  const updateInquiryStatus = async (id: string, status: ContactInquiryRecord['status']) => {
    try {
      await updateDoc(doc(db, 'contactInquiries', id), { status });
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      showMsg('ok', `Inquiry marked ${status}.`);
    } catch {
      showMsg('err', 'Could not update inquiry status.');
    }
  };

  // KPI metrics
  const todayStr = todayDateStr();
  const monthPrefix = todayStr.slice(0, 7);
  const kpis = useMemo(() => {
    const total = appointments.length;
    const todayCount = appointments.filter((a) => a.date === todayStr).length;
    const pending = appointments.filter((a) => a.status === 'pending').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
    const monthly = appointments.filter((a) => a.date?.startsWith(monthPrefix)).length;
    return { total, todayCount, pending, confirmed, cancelled, monthly };
  }, [appointments, todayStr, monthPrefix]);

  const filteredAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((a) => {
      const sOk = statusFilter === 'all' || a.status === statusFilter;
      const dOk = !dateFilter || a.date === dateFilter;
      const qOk =
        !q ||
        a.customerName.toLowerCase().includes(q) ||
        a.bookingRef.toLowerCase().includes(q) ||
        a.mobile.includes(q);
      return sOk && dOk && qOk;
    });
  }, [appointments, statusFilter, dateFilter, searchTerm]);

  // Auth Gate
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FAF7F2]">
        <p className="text-sm text-[#786F66]">Checking studio session...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-[75vh] bg-[#FAF7F2] flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full bg-white border border-[#252321]/10 p-8 sm:p-10 text-center space-y-6">
          <ShieldCheck className="w-8 h-8 text-[#C6A56B] mx-auto" strokeWidth={1.5} />
          <div className="space-y-2">
            <h1 className="font-serif text-3xl text-[#252321] font-normal">
              Studio Admin Access
            </h1>
            <p className="text-sm text-[#4A4540] leading-relaxed">
              Sign in with the authorized studio owner Google account to manage appointments, services, pricing, bridal packages, and availability.
            </p>
          </div>
          {user && !isAdmin && (
            <div className="p-3 bg-[#FDF3F2] border border-[#D9A19B] text-xs text-[#7A2D26]">
              Signed in as {user.email}. This account is not registered as a studio administrator.
            </div>
          )}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={signInAdmin}
              className="w-full py-3 px-6 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531] transition-colors"
            >
              Sign in with Google
            </button>
            {user && (
              <button
                type="button"
                onClick={signOutAdmin}
                className="w-full py-2.5 px-6 text-xs border border-[#252321]/15 text-[#4A4540] hover:border-[#C6A56B]"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#252321]/10">
          <div>
            <p className="text-xs tracking-[0.12em] text-[#A6844C] font-medium">
              Owner Workspace · {user.email}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#252321] font-normal">
              {settings.studioName} Admin
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isUsingFallbackCatalog && (
              <button
                type="button"
                onClick={handleSeedCatalog}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-[#C6A56B] text-[#252321] hover:bg-[#D5B67E] transition-colors"
              >
                <Database className="w-3.5 h-3.5" />
                Initialize Firestore Catalog
              </button>
            )}
            <button
              type="button"
              onClick={loadAdminRecords}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#252321]/15 bg-white hover:border-[#C6A56B]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={signOutAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#252321]/15 bg-white hover:border-[#C6A56B]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {banner && (
          <div
            className={`p-3.5 text-xs border ${
              banner.type === 'ok'
                ? 'bg-[#F3F8F4] border-[#9EC5A8] text-[#244E30]'
                : 'bg-[#FDF3F2] border-[#D9A19B] text-[#7A2D26]'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#252321]/10">
          {(
            [
              ['overview', 'Overview'],
              ['appointments', `Appointments (${appointments.length})`],
              ['services', `Services (${services.length})`],
              ['packages', `Packages (${packages.length})`],
              ['availability', 'Availability & Settings'],
              ['inquiries', `Inquiries (${inquiries.length})`],
            ] as Array<[AdminTab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-xs tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors border ${
                tab === key
                  ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                  : 'bg-white text-[#4A4540] border-[#252321]/10 hover:border-[#C6A56B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                ['Total Bookings', kpis.total],
                ["Today's Bookings", kpis.todayCount],
                ['Pending', kpis.pending],
                ['Confirmed', kpis.confirmed],
                ['Cancelled', kpis.cancelled],
                ['This Month', kpis.monthly],
              ].map(([label, value]) => (
                <div key={String(label)} className="bg-white border border-[#252321]/10 p-5">
                  <p className="text-[11px] tracking-[0.06em] text-[#786F66]">{label}</p>
                  <p className="font-serif text-3xl text-[#252321] mt-1 tabular-nums">{value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#252321]/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#252321]">Recent Appointment Requests</h2>
                <button
                  type="button"
                  onClick={() => setTab('appointments')}
                  className="text-xs text-[#A6844C] hover:underline"
                >
                  View All
                </button>
              </div>
              {appointments.length === 0 ? (
                <p className="text-sm text-[#786F66] py-8 text-center">
                  No appointments recorded yet. New bookings submitted online will appear here immediately.
                </p>
              ) : (
                <div className="divide-y divide-[#252321]/10">
                  {appointments.slice(0, 5).map((a) => (
                    <div key={a.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-[#252321]">
                          {a.customerName}{' '}
                          <span className="font-mono text-xs text-[#786F66] ml-2">{a.bookingRef}</span>
                        </p>
                        <p className="text-xs text-[#786F66] tabular-nums">
                          {a.date} · {formatDisplayTime(a.time)} ·{' '}
                          {[a.packageName, ...(a.serviceNames || [])].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <span className="text-xs capitalize text-[#4A4540]">{a.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* APPOINTMENTS */}
        {tab === 'appointments' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#786F66] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, reference, or phone..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#252321]/15 text-sm focus:outline-none focus:border-[#C6A56B]"
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-2 bg-white border border-[#252321]/15 text-sm tabular-nums"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
                className="px-3 py-2 bg-white border border-[#252321]/15 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="bg-white border border-[#252321]/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#252321]/10 bg-[#FAF7F2] text-[#786F66]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Reference</th>
                    <th className="py-3 px-4 font-medium">Client</th>
                    <th className="py-3 px-4 font-medium">Date & Time</th>
                    <th className="py-3 px-4 font-medium">Services</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Payment</th>
                    <th className="py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252321]/8">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#786F66]">
                        No matching appointments found.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map((a) => (
                      <tr key={a.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-3.5 px-4 font-mono tabular-nums">{a.bookingRef}</td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#252321]">{a.customerName}</p>
                          <p className="text-[#786F66] tabular-nums">{a.mobile}</p>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <p className="text-[#252321]">{a.date}</p>
                          <p className="text-[#786F66]">{formatDisplayTime(a.time)} · {formatDuration(a.durationMinutes)}</p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[220px]">
                          {[a.packageName, ...(a.serviceNames || [])].filter(Boolean).join(', ')}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-medium text-[#252321]">{a.status}</td>
                        <td className="py-3.5 px-4 capitalize text-[#4A4540]">
                          {a.paymentStatus.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {a.status !== 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a, 'confirmed')}
                                title="Confirm Booking"
                                className="p-1.5 border border-[#252321]/15 hover:border-[#C6A56B] text-[#252321]"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {a.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a, 'completed')}
                                title="Mark Completed"
                                className="p-1.5 border border-[#252321]/15 hover:border-[#C6A56B] text-[#4A4540]"
                              >
                                <CalendarCheck className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {a.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(a, 'cancelled')}
                                title="Cancel & Release Slot"
                                className="p-1.5 border border-[#252321]/15 hover:border-[#B45E54] text-[#7A2D26]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <a
                              href={buildWhatsAppUrl(a.whatsapp || a.mobile, {
                                bookingRef: a.bookingRef,
                                customerName: a.customerName,
                                date: a.date,
                                time: formatDisplayTime(a.time),
                              })}
                              target="_blank"
                              rel="noreferrer"
                              title="Message Client on WhatsApp"
                              className="p-1.5 border border-[#252321]/15 hover:border-[#C6A56B] text-[#4A4540]"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SERVICES */}
        {tab === 'services' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#4A4540]">
                Update prices, durations, descriptions, or add new beauty services.
              </p>
              <button
                type="button"
                onClick={() =>
                  setEditingService({
                    name: '',
                    category: 'Bridal Makeup',
                    description: '',
                    priceLabel: 'Upon consultation',
                    priceAmount: 0,
                    durationMinutes: 60,
                    isActive: true,
                    isFeatured: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Service
              </button>
            </div>

            {editingService && (
              <div className="bg-white border border-[#C6A56B] p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#252321]">
                  {editingService.id ? 'Edit Service' : 'New Service'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <input
                    placeholder="Service Name"
                    value={editingService.name || ''}
                    onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                    className="px-3 py-2 border border-[#252321]/15"
                  />
                  <select
                    value={editingService.category || 'Bridal Makeup'}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        category: e.target.value as ServiceCategory,
                      })
                    }
                    className="px-3 py-2 border border-[#252321]/15"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Duration (minutes)"
                    value={editingService.durationMinutes || 60}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        durationMinutes: Number(e.target.value),
                      })
                    }
                    className="px-3 py-2 border border-[#252321]/15 tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Price Amount (INR, 0 = placeholder)"
                    value={editingService.priceAmount ?? 0}
                    onChange={(e) =>
                      setEditingService({ ...editingService, priceAmount: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-[#252321]/15 tabular-nums"
                  />
                  <input
                    placeholder="Price Label (e.g. Upon consultation)"
                    value={editingService.priceLabel || ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, priceLabel: e.target.value })
                    }
                    className="px-3 py-2 border border-[#252321]/15"
                  />
                  <input
                    placeholder="Image URL"
                    value={editingService.imageUrl || ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, imageUrl: e.target.value })
                    }
                    className="px-3 py-2 border border-[#252321]/15"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Short service description"
                  value={editingService.description || ''}
                  onChange={(e) =>
                    setEditingService({ ...editingService, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#252321]/15 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-5 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editingService.isActive !== false}
                        onChange={(e) =>
                          setEditingService({ ...editingService, isActive: e.target.checked })
                        }
                      />
                      Active
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingService.isFeatured)}
                        onChange={(e) =>
                          setEditingService({ ...editingService, isFeatured: e.target.checked })
                        }
                      />
                      Featured on Home
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="px-4 py-2 text-xs border border-[#252321]/15"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveService}
                      className="px-5 py-2 text-xs bg-[#252321] text-[#FAF7F2]"
                    >
                      Save Service
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white border border-[#252321]/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#252321]/10 text-[#786F66]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Service</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Duration</th>
                    <th className="py-3 px-4 font-medium">Price</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252321]/8">
                  {services.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-medium text-[#252321]">{s.name}</td>
                      <td className="py-3 px-4 text-[#4A4540]">{s.category}</td>
                      <td className="py-3 px-4 tabular-nums">{formatDuration(s.durationMinutes)}</td>
                      <td className="py-3 px-4 tabular-nums">
                        {s.priceAmount > 0 ? `₹${s.priceAmount.toLocaleString('en-IN')}` : s.priceLabel}
                      </td>
                      <td className="py-3 px-4">{s.isActive ? 'Active' : 'Hidden'}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setEditingService(s)}
                            className="text-[#A6844C] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(s.id)}
                            className="text-[#7A2D26] hover:text-red-700"
                            aria-label="Delete service"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PACKAGES */}
        {tab === 'packages' && (
          <div className="space-y-5">
            {editingPackage && (
              <div className="bg-white border border-[#C6A56B] p-6 space-y-4 text-xs">
                <h3 className="font-serif text-2xl text-[#252321]">Edit Bridal Package</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={editingPackage.name || ''}
                    onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })}
                    placeholder="Package Name"
                    className="px-3 py-2 border border-[#252321]/15"
                  />
                  <input
                    value={editingPackage.tagline || ''}
                    onChange={(e) => setEditingPackage({ ...editingPackage, tagline: e.target.value })}
                    placeholder="Tagline"
                    className="px-3 py-2 border border-[#252321]/15"
                  />
                  <input
                    type="number"
                    value={editingPackage.sessionsCount || 1}
                    onChange={(e) =>
                      setEditingPackage({ ...editingPackage, sessionsCount: Number(e.target.value) })
                    }
                    placeholder="Sessions Count"
                    className="px-3 py-2 border border-[#252321]/15 tabular-nums"
                  />
                  <input
                    type="number"
                    value={editingPackage.priceAmount ?? 0}
                    onChange={(e) =>
                      setEditingPackage({ ...editingPackage, priceAmount: Number(e.target.value) })
                    }
                    placeholder="Price Amount (INR)"
                    className="px-3 py-2 border border-[#252321]/15 tabular-nums"
                  />
                </div>
                <textarea
                  rows={2}
                  value={editingPackage.description || ''}
                  onChange={(e) =>
                    setEditingPackage({ ...editingPackage, description: e.target.value })
                  }
                  placeholder="Package description"
                  className="w-full px-3 py-2 border border-[#252321]/15"
                />
                <textarea
                  rows={4}
                  value={pkgServicesText}
                  onChange={(e) => setPkgServicesText(e.target.value)}
                  placeholder="Included services (one per line)"
                  className="w-full px-3 py-2 border border-[#252321]/15"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPackage(null)}
                    className="px-4 py-2 border border-[#252321]/15"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePackage}
                    className="px-5 py-2 bg-[#252321] text-[#FAF7F2]"
                  >
                    Save Package
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {packages.map((pkg) => (
                <div key={pkg.id} className="bg-white border border-[#252321]/10 p-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] text-[#A6844C] tabular-nums">{pkg.sessionsCount} sessions</p>
                      <h3 className="font-serif text-2xl text-[#252321]">{pkg.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPackage(pkg);
                        setPkgServicesText(pkg.includedServices.join('\n'));
                      }}
                      className="text-xs text-[#A6844C] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-xs text-[#4A4540]">{pkg.description}</p>
                  <p className="text-xs font-medium text-[#252321] tabular-nums">
                    {pkg.priceAmount > 0 ? `₹${pkg.priceAmount.toLocaleString('en-IN')}` : pkg.priceLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AVAILABILITY & SETTINGS */}
        {tab === 'availability' && (
          <div className="bg-white border border-[#252321]/10 p-6 sm:p-8 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Studio Name</label>
                <input
                  value={settingsForm.studioName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, studioName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">WhatsApp Number (digits with country code)</label>
                <input
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Phone Number</label>
                <input
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Email</label>
                <input
                  value={settingsForm.email}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[#4A4540]">Studio Address</label>
                <input
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-[#252321]/10 grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Opening Time</label>
                <input
                  type="time"
                  value={settingsForm.openingTime}
                  onChange={(e) => setSettingsForm({ ...settingsForm, openingTime: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Closing Time</label>
                <input
                  type="time"
                  value={settingsForm.closingTime}
                  onChange={(e) => setSettingsForm({ ...settingsForm, closingTime: e.target.value })}
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Slot Interval (min)</label>
                <input
                  type="number"
                  value={settingsForm.slotIntervalMinutes}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      slotIntervalMinutes: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Daily Capacity</label>
                <input
                  type="number"
                  value={settingsForm.dailyCapacity}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, dailyCapacity: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#4A4540]">Advance Deposit (%)</label>
                <input
                  type="number"
                  value={settingsForm.depositPercent}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, depositPercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-[#4A4540]">Working Days</p>
              <div className="flex flex-wrap gap-2">
                {DAY_NAMES.map((day, idx) => {
                  const active = settingsForm.workingDays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWorkingDay(idx)}
                      className={`px-3.5 py-2 border transition-colors ${
                        active
                          ? 'bg-[#252321] text-[#FAF7F2] border-[#252321]'
                          : 'bg-[#FAF7F2] text-[#786F66] border-[#252321]/15'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#4A4540]">Studio Holidays & Blocked Dates</p>
              <div className="flex items-center gap-2 max-w-sm">
                <input
                  type="date"
                  value={newHolidayDate}
                  onChange={(e) => setNewHolidayDate(e.target.value)}
                  className="flex-1 px-3 py-2 border border-[#252321]/15 tabular-nums"
                />
                <button
                  type="button"
                  onClick={addHoliday}
                  className="px-4 py-2 bg-[#252321] text-[#FAF7F2]"
                >
                  Add Date
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {settingsForm.holidays.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        holidays: prev.holidays.filter((x) => x !== d),
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF7F2] border border-[#252321]/15 tabular-nums"
                  >
                    {d} <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveSettings}
              className="px-7 py-3 text-xs tracking-[0.08em] bg-[#252321] text-[#FAF7F2] hover:bg-[#3A3531]"
            >
              Save Studio Settings
            </button>
          </div>
        )}

        {/* INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="bg-white border border-[#252321]/10 divide-y divide-[#252321]/8">
            {inquiries.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#786F66]">No contact inquiries yet.</p>
            ) : (
              inquiries.map((inq) => (
                <div key={inq.id} className="p-5 flex flex-wrap items-start justify-between gap-4 text-xs">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-sm font-medium text-[#252321]">
                      {inq.name} · <span className="text-[#786F66] tabular-nums">{inq.phone}</span>
                    </p>
                    {inq.email && <p className="text-[#786F66]">{inq.email}</p>}
                    <p className="text-[#4A4540] pt-1 leading-relaxed">{inq.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={inq.status}
                      onChange={(e) =>
                        updateInquiryStatus(inq.id, e.target.value as ContactInquiryRecord['status'])
                      }
                      className="px-2.5 py-1.5 border border-[#252321]/15"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
