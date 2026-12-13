export interface WhatsAppBookingPayload {
  customerName?: string;
  serviceNames?: string[];
  packageName?: string;
  date?: string;
  time?: string;
  contactNumber?: string;
  bookingRef?: string;
  notes?: string;
}

export function cleanWhatsAppDigits(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  return digits || '919800000000';
}

export function buildWhatsAppUrl(
  rawPhone: string,
  payload: WhatsAppBookingPayload
): string {
  const phone = cleanWhatsAppDigits(rawPhone);
  const lines: string[] = ['Hello Maison Aurelia Studio, I would like to enquire about an appointment.'];

  if (payload.bookingRef) lines.push(`Booking Reference: ${payload.bookingRef}`);
  if (payload.customerName) lines.push(`Name: ${payload.customerName}`);
  if (payload.packageName) lines.push(`Bridal Package: ${payload.packageName}`);
  if (payload.serviceNames && payload.serviceNames.length > 0) {
    lines.push(`Selected Service(s): ${payload.serviceNames.join(', ')}`);
  }
  if (payload.date) lines.push(`Preferred Date: ${payload.date}`);
  if (payload.time) lines.push(`Preferred Time: ${payload.time}`);
  if (payload.contactNumber) lines.push(`Contact Number: ${payload.contactNumber}`);
  if (payload.notes) lines.push(`Additional Requirements: ${payload.notes}`);

  const text = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${phone}?text=${text}`;
}
