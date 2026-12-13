# AeroDrive cinematic redesign audit

Baseline: branch `feat/cinematic-road-experience` from `14927c9` (merged issue fixes). Scope: frontend and tests/docs only. Backend endpoints, schema, calculations and verification remain unchanged.

| Feature | Existing code | Status and evidence | Proposed UI change |
|---|---|---|---|
| Authentication | `frontend/src/auth.js`, `pages/AuthPage.jsx`; `backend/rental_core/views.py:register_user/login_user` | JWT access/refresh persisted in localStorage; six baseline backend tests include registration. No token refresh adapter currently. | Accessible forms, password visibility, guest link, safe return URL and draft preservation |
| Catalog | `pages/CarCatalog.jsx`, `views.py:get_cars` | API returns nine sample cars; image/type/range/HP/day rate/availability. No seating, transmission, pickup time or currency field. | Manufacturer filters, real-data details, no invented specifications |
| Booking | `views.py:book_car`, `document_store.py` | POST requires JWT; server computes daily rate × days + estimated miles ×10; reserves entire car. Six-test baseline includes conflict rejection. Not date-aware availability. | Existing payload unchanged; server total only after submission; guest draft preview |
| OTP | `views.py:verify_otp`, `_booking_otp_is_valid`, `_send_booking_otp` | Hashed OTP, five-minute expiry, stored booking precedes OTP. Booking-creation response does not include expiry timestamp or delivery confirmation; the owned-booking GET includes `booking_otp_expires_at`, which the redesigned UI can use for a clock-estimated countdown. No booking-OTP resend endpoint or attempt-limit field. `send_otp` is a mock SMS helper, not booking resend. | Six-digit input; server error feedback; no invented countdown/resend/delivery guarantee |
| Face verification | `views.py:verify_documents`; `utils/cnn_verify.py`; `pages/Verification.jsx` | License regex and random high/low face score are MOCKS. Optional browser models missing. API verifies OTP again before activating booking. | Consent-first capture and retake; truthful simulation labeling; preserve order |
| Rental start | `views.py:verify_documents/get_booking`; `pages/MyReservations.jsx` | Document verification response activates booking. No independent start endpoint or backend start-date eligibility field. Existing UI guesses eligibility from date. | Pending booking links to verification; console access only when fresh API confirms active/access_granted; no local status mutation |
| Driver monitoring | `utils/ear_detector.py`, `phone_detector.py`; `pages/DriverConsole.jsx` | Random simulated alerts with real webcam capture in existing console. | Restyle and label demo; preserve existing processing |
| Storage/database | `aerodrive/settings.py`, `models.py`, `document_store.py`, `utils/imagekit_service.py` | SQLite local / Neon PostgreSQL deployed; JSON rental rows in ORM. Authenticated validated ImageKit upload; configured credentials required. | No changes |
| Assets | `public/models/ferrari.glb`, `MODEL_LICENSE.md` | Licensed Ferrari 458 model, exterior and two-seat cabin, wheel nodes, no separate door meshes. | Accurate two-seat showcase; use named wheel nodes; hide unavailable controls |

## Baseline actually executed

- `npm ci`: succeeds; audit reports 16 existing vulnerabilities (1 low, 6 moderate, 8 high, 1 critical). No bulk dependency upgrades included in this UI scope.
- `npm run build`: passes; lazy 3D engine chunk ~1.05 MB / 285 KB gzip, plus ~1.7 MB GLB.
- `npm run lint`: fails with 24 pre-existing errors: 23 in vendored Draco decoder; one `react-hooks/set-state-in-effect` in `AdminDashboard.jsx:55`.
- `python manage.py test rental_core`: six tests pass on an isolated SQLite test database. Image storage and SMS are mocked. This does not validate live SMTP/ImageKit or real identity verification.

## Exact limits / separate requirements

1. A licensed, detailed four-seat vehicle asset plus verified per-vehicle seating metadata is required to meet the four-seat request. The existing Ferrari is two-seat and cannot honestly stand in for every rental vehicle. Retain a clearly identified two-seat showcase until such an asset is supplied/licensed; never invent a four-seat layout.
2. The API lacks pickup/return times, seating/transmission/currency, date availability, pre-booking quote, booking resend, delivery confirmation, and independent rental-start operation. These require a separate backend proposal; this change will not add them.
3. Camera path uses clear exterior arcs and an overhead open-cabin approach (no closed-body penetration). No geometric collision engine or articulated doors are claimed.
4. Price review can show the returned daily rate; final total is only authoritative when returned by booking creation. No front-end total calculator.
5. Existing simulated identity and monitoring are not production-grade security or safety. Existing authorization gaps outside tested routes are not silently changed by this redesign.

## Newly exposed compatibility defect

The expanded verification test initially failed with `TypeError: Collection.find_one() takes 2 positional arguments but 3 were given` in `views.py:get_booking`. The route passes an existing projection argument to the ORM document adapter. A separate one-line adapter compatibility fix accepts the optional argument, consistent with `Collection.find`; stored JSON data already has no Mongo `_id`. No business rules, API payloads or database schema change. This is the only production backend change in this branch.
