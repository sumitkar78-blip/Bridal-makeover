# Security Specification — Maison Aurelia Bridal Studio

## 1. Data Invariants
- `/appointments/{appointmentId}` contains customer PII (phone, WhatsApp, email). Read, list, update, and delete are strictly restricted to authenticated, email-verified studio administrators (`isAdmin()`).
- Public visitors can submit a new appointment (`create` only) strictly when `status == 'pending'`, `paymentStatus == 'unpaid'`, `createdAt == request.time`, `updatedAt == request.time`, and the corresponding non-PII lock document `/publicSlots/{slotLockId}` exists after the atomic write (`existsAfter`).
- `/publicSlots/{slotId}` exposes zero PII (only date, time, minute bounds, booking reference, and status) so the calendar can compute real-time slot availability.
- `/services`, `/packages`, and `/settings` are publicly readable for storefront visitors and strictly admin-writable.
- `/contactInquiries` allows validated public creation (`status == 'new'`, `createdAt == request.time`) and admin-only read/list/update/delete.
- Document IDs are hardened with `^[a-zA-Z0-9_\-]+$` (<= 128 chars).

## 2. The Dirty Dozen Malicious Payloads
1. Creating an appointment with `status: "confirmed"` directly from the public client -> DENIED.
2. Creating an appointment with `paymentStatus: "paid"` from the public client -> DENIED.
3. Creating an appointment with a shadow field `isVipAdmin: true` -> DENIED.
4. Creating an appointment without an accompanying `/publicSlots/{slotLockId}` atomic write -> DENIED.
5. Reading or listing `/appointments` as an unauthenticated visitor or non-admin user -> DENIED.
6. Reading or listing `/contactInquiries` as a non-admin user -> DENIED.
7. Modifying `/services` or `/packages` pricing as a non-admin user -> DENIED.
8. Injecting a 1.5KB string into a document ID path parameter -> DENIED.
9. Overwriting an existing `/publicSlots/{slotId}` document as a public user (double booking attack) -> DENIED.
10. Spoofing the admin email with `email_verified: false` -> DENIED.
11. Creating a booking with client-forged `createdAt` timestamp != `request.time` -> DENIED.
12. Passing a string > 1000 characters in `contactInquiries.message` -> DENIED.
