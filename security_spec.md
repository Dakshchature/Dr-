# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants

1. **Public Portfolio Integrity**: Only verified studio admins (`dakshchature18@gmail.com` or an `admins/{uid}` record) may create, update, or delete `/projects/{projectId}` documents; `createdBy` and `createdAt` are immutable after creation.
2. **PII Isolation**: Client contact details (`clientName`, `clientEmail`, `clientPhone`, `projectAddress`) exist exclusively inside `/bookings/{bookingId}` and are readable only by `ownerId == request.auth.uid` or an admin. `/booked_slots/{slotKey}` exposes zero PII.
3. **Atomic Slot Locking**: Creating a booking in `/bookings/{bookingId}` requires atomic creation (`existsAfter`) of `/booked_slots/{slotKey}`, and creating `/booked_slots/{slotKey}` requires atomic creation (`existsAfter` + `getAfter`) of `/bookings/{bookingId}` owned by `request.auth.uid`.
4. **No Self-Assigned Admin Privileges**: `/admins/{userId}` denies all client writes.
5. **Terminal State Locking**: Once a booking reaches `completed` or `cancelled`, non-admin updates are denied.
6. **Strict Schema & Size Bounds**: Every write enforces `hasAll` + `hasOnly` (no shadow fields), server `request.time` timestamps, and strict string/array size limits.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield `PERMISSION_DENIED`)

1. **Shadow Field Injection on Project**: Creating a project with `{ ..., isSponsored: true }`.
2. **Non-Admin Portfolio Write**: Standard signed-in user attempting to create or delete `/projects/proj_hack`.
3. **Unverified Email Booking**: Signed-in user with `email_verified: false` creating `/bookings/b1`.
4. **Orphaned Slot Lock**: Creating `/booked_slots/2026-12-20_1100` without an atomic `/bookings/{bookingId}` batch write.
5. **Orphaned Booking**: Creating `/bookings/b_orphan` without an atomic `/booked_slots/{slotKey}` batch write.
6. **Booking Identity Spoofing**: Creating `/bookings/b_spoof` with `ownerId: "victim_uid"`.
7. **PII Cross-User Read (`get`)**: Signed-in user B reading `/bookings/user_A_booking`.
8. **Blanket Booking List Scraping**: Signed-in user listing `/bookings` without `where("ownerId", "==", uid)`.
9. **Client Timestamp Tampering**: Creating a booking with `createdAt` backdated instead of `request.time`.
10. **Immutable Field Overwrite**: Updating `/projects/{id}` to change `createdBy` or `createdAt`.
11. **Terminal State Re-opening**: Non-admin updating a `cancelled` booking back to `confirmed`.
12. **Self-Privilege Escalation**: User writing `/admins/{theirUid}` with `{ role: "admin" }`.
