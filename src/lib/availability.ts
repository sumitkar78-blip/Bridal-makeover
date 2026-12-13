import type { PublicSlotRecord, StudioSettings } from '../types/studio';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDisplayTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${rem} min`;
}

export function todayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDateDisabled(dateStr: string, settings: StudioSettings): boolean {
  const today = todayDateStr();
  if (dateStr < today) return true;
  if (settings.holidays.includes(dateStr)) return true;
  if (settings.blockedDates.includes(dateStr)) return true;

  const [y, m, d] = dateStr.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  if (!settings.workingDays.includes(dayOfWeek)) return true;

  return false;
}

export interface ComputedTimeSlot {
  time: string;
  label: string;
  startMinutes: number;
  endMinutes: number;
  available: boolean;
  reason?: string;
}

export function computeAvailableSlots(
  dateStr: string,
  durationMinutes: number,
  settings: StudioSettings,
  existingSlots: PublicSlotRecord[]
): ComputedTimeSlot[] {
  if (isDateDisabled(dateStr, settings)) return [];

  const openMin = timeToMinutes(settings.openingTime);
  const closeMin = timeToMinutes(settings.closingTime);
  const interval = Math.max(15, settings.slotIntervalMinutes || 30);
  const duration = Math.max(15, durationMinutes || 60);

  const activeBookings = existingSlots.filter(
    (s) => s.date === dateStr && s.status !== 'cancelled'
  );

  // Daily capacity cap check
  const atDailyCapacity = activeBookings.length >= settings.dailyCapacity;

  const now = new Date();
  const isToday = dateStr === todayDateStr();
  const nowMinutes = now.getHours() * 60 + now.getMinutes() + 30; // 30m buffer

  const slots: ComputedTimeSlot[] = [];

  for (let start = openMin; start + duration <= closeMin; start += interval) {
    const end = start + duration;
    const hhmm = minutesToTime(start);

    if (isToday && start < nowMinutes) {
      continue;
    }

    const overlaps = activeBookings.some(
      (b) => start < b.endMinutes && end > b.startMinutes
    );

    slots.push({
      time: hhmm,
      label: formatDisplayTime(hhmm),
      startMinutes: start,
      endMinutes: end,
      available: !overlaps && !atDailyCapacity,
      reason: atDailyCapacity
        ? 'Daily limit reached'
        : overlaps
        ? 'Reserved'
        : undefined,
    });
  }

  return slots;
}

export function generateBookingRef(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MA-${y}${m}${d}-${rand}`;
}

export function makeSlotLockId(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/[^0-9]/g, '');
  const cleanTime = timeStr.replace(/[^0-9]/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SLOT-${cleanDate}-${cleanTime}-${rand}`;
}
