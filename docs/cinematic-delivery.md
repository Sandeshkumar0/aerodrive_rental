# AeroDrive cinematic experience — delivery and verification

## Scope and review state

Implementation is on `feat/cinematic-road-experience`, based on `14927c9`. Production `main` has not been replaced by this redesign. Read [the pre-implementation audit](cinematic-audit.md) for the feature table and exact existing contracts. This is a reviewable implementation with explicit asset/API gaps and incomplete browser verification, not a production-readiness certification.

## Implemented features

- Void/Graphite/Bone/Amber design tokens, Space Grotesk, Inter Variable and JetBrains Mono hosted from the built app; OFL license texts in `frontend/public/licenses`.
- Original road environment, lane movement linked to scroll, wheel-node animation, fog, restrained Frost/Violet lighting and six scene chapters.
- A pre-authored camera arc approaches the open-top cabin from above. The path avoids the closed body by construction; this is not a general mesh collision system.
- Explicit CINEMATIC and EXPLORE modes. Scroll owns the cinematic camera; an independent manual camera with OrbitControls owns Explore Mode. Canvas stays mounted when modes change. Drag/pinch/zoom, reset/double-click reset, open-cabin view, two seat context buttons and three cosmetic paint colors are provided.
- Static preview choice, WebGL error fallback, DPR capped at 1 on mobile / 1.5 desktop, hidden-tab demand rendering and reduced-motion fixed camera.
- Existing API fleet, manufacturer/type filters, vehicle details and selected-vehicle booking link. Ferrari remains an identified design showcase, not an invented bookable inventory item.
- Guest booking preview with vehicle/date/distance draft in sessionStorage; sign-in returns to that draft. No fake authenticated guest account or biometric data in storage.
- Accessible sign-in/register forms, password visibility, validation and guest navigation.
- Six-digit OTP widget with paste, numeric input, progression/backspace/arrow keys. Countdown uses `booking_otp_expires_at` from the owned-booking GET when available; server still decides validity. No unsupported resend control or unconfirmed delivery claim.
- Consent-first camera enablement, permission/error feedback, positioning guide, lighting guidance, capture/retake and stream cleanup. Existing upload and verification endpoints/payloads are reused. Matching remains explicitly simulated.
- Reservation dashboard uses server state. Pending reservations continue the existing OTP/identity flow. Only `active` + `access_granted` records link to the driver console, which retains its own fresh eligibility fetch.

## Functionality preserved / one compatibility exception

Authentication endpoints/token keys, API payloads, daily-rate/distance pricing, reservations, OTP rules, document activation, ORM models/schema and driver-monitoring handlers are unchanged. No production migration was added.

A newly exercised existing route failed with:

```text
TypeError: Collection.find_one() takes 2 positional arguments but 3 were given
```

The separate `0d5865a` compatibility commit adds the optional projection argument already passed by `get_booking`. It does not change the query or business rules. Production backend diff otherwise consists only of tests.

## Tests actually executed

| Check | Result |
|---|---|
| `npm ci` | Passed |
| `npm run lint` | Passed after excluding vendored Draco and deferring the existing admin initial load |
| `npm test` | 15 isolated frontend tests passed |
| `npm run build` | Passed; a large lazy 3D chunk warning remains |
| `python manage.py test rental_core` | 9 Django tests passed using isolated SQLite and mocked providers |
| `git diff --check` | Passed |
| Browser desktop | Hero model and Explore panel rendered; inspected screenshots and navigation state |
| Remaining live browser tests | **Not completed**: browser transport disconnected during cabin testing and returned no connected browsers on recovery |

Frontend tests cover guest explore/fleet navigation, guest booking→sign-in→draft return, login restoration, authenticated booking payload and server total, invalid/expired OTP feedback, consent gating, simulated verification failure/success, dashboard eligibility links, duplicate pending submit recovery, OTP paste/keyboard behavior and safe return paths. Camera tests check reduced-motion fixed position and path-height/mobile-distance invariants. 3D is replaced by an explicit test placeholder in DOM tests; they do not validate GPU rendering.

Backend tests exercise real Django request handling on a test database: availability, creation/conflict, auth/ownership, OTP confirmation/expiry cancellation, failed identity matching and successful server activation. SMTP, SMS and matching are mocked; no real personal identity data is used.

Failures encountered and addressed:

- Baseline lint: 23 errors in vendored decoder and one admin effect error.
- Backend projection TypeError above, fixed in its own commit.
- A font optimization attempted `@fontsource-variable/inter/latin.css`; Vite could not resolve it. Restored the supported package entry point. Fonts remain locally hosted.
- Two test visibility assertions raced Framer Motion entry animations; assertions now wait for visibility. Latest run: 15/15 pass.
- During hot development, browser logs contained React/R3F synchronous-unmount and `removeChild` errors. Canvas remounting was removed, but a clean repeated-mode/cabin browser check remains required because the browser connection dropped. Do not treat that runtime concern as fully verified.

## Known asset and backend limitations

1. **Four-seat demonstration is not implemented.** The licensed Ferrari asset is a two-seat convertible. A detailed licensed four-seat model and verified rental seating data are needed. Rear seats or car-specific configurations are not invented. Door controls are omitted because meshes are not articulated.
2. Fleet API lacks seating/transmission/currency, pickup/return times and date-specific availability. Existing blanket reservation behavior remains.
3. No pre-booking price quote exists. Only the API daily rate is reviewed before submission; final total is server-returned after creation. No frontend total calculator or invented breakdown.
4. No booking-OTP resend/delivery-confirmation/attempt-limit contract is exposed. Expiry is available from the owned-booking record. SMTP/ImageKit require provider configuration.
5. No standalone rental-start operation exists; successful existing document verification activates the booking. A separate backend eligibility/start proposal is required before offering a new Start Rental operation.
6. Identity and monitoring remain simulations. No claims of production-grade identity assurance, government integration or driving-safety validity.
7. npm audit reports 16 pre-existing dependency vulnerabilities; broad dependency upgrades are outside this UI change.
8. Mobile, touch rotation, full cabin framing, fresh production-browser error check, actual email/storage integration and GPU-loss fallback remain unverified in the browser after disconnection.

## Performance observations

The GLB remains ~1.7 MB, loaded separately. The lazy engine/model bundle is ~1.07 MB / ~289 KB gzip. Main bundle is ~479 KB / ~150 KB gzip. DPR limits and static/reduced-motion modes are implemented; **no FPS or GPU memory benchmark was performed**. Mobile smoothness is a target, not a measured result. Local font assets use browser unicode selection, and no remote font service is requested.

## Preview instructions

1. From `backend`, use the existing Python environment, `pip install -r requirements.txt`, `python manage.py migrate`, and `python manage.py runserver 8001`. Seed only a fresh disposable database: `python manage.py seed_cars` deletes the existing sample collections.
2. From `frontend`, `npm ci`; set untracked `.env.local` to `VITE_DEV_API_TARGET=http://127.0.0.1:8001`, then `npm run dev -- --port 5174`.
3. Open http://127.0.0.1:5174/. The current isolated local preview uses those ports. Production APIs are not used by this local preview.
4. Run `npm test`, `npm run lint`, `npm run build` and the Django tests before merging.

A new PR/main quality workflow runs frontend checks and backend contracts without production secrets. It supplements the existing Vercel Git integration; it does not change the deployment's business configuration. Browser verification and asset/API gaps should be reviewed before production merge.

## Files and commit history

See the appended generated file list and history for exact paths and completed commits. Only safe examples/docs are tracked; local env files, databases and generated dependencies remain ignored.

### Changed files

- `.github/workflows/cinematic-quality.yml`
- `backend/rental_core/document_store.py`
- `backend/rental_core/test_ui_contracts.py`
- `backend/rental_core/tests.py`
- `docs/cinematic-audit.md`
- `docs/cinematic-delivery.md`
- `frontend/eslint.config.js`
- `frontend/index.html`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/licenses/inter-OFL.txt`
- `frontend/public/licenses/jetbrains-mono-OFL.txt`
- `frontend/public/licenses/space-grotesk-OFL.txt`
- `frontend/src/App.jsx`
- `frontend/src/bookingDraft.js`
- `frontend/src/components/CarScene.jsx`
- `frontend/src/components/FerrariModel.jsx`
- `frontend/src/components/Footer.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/ProtectedRoute.jsx`
- `frontend/src/components/three/CameraDirector.jsx`
- `frontend/src/components/three/RoadEnvironment.jsx`
- `frontend/src/components/three/cameraPath.js`
- `frontend/src/components/verification/OTPInput.jsx`
- `frontend/src/hooks/useSceneQuality.js`
- `frontend/src/main.jsx`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/AuthPage.jsx`
- `frontend/src/pages/CarCatalog.jsx`
- `frontend/src/pages/Home.jsx`
- `frontend/src/pages/Journey.css`
- `frontend/src/pages/MyReservations.jsx`
- `frontend/src/pages/Verification.jsx`
- `frontend/src/site-theme.css`
- `frontend/src/styles/design-tokens.css`
- `frontend/test/camera.test.jsx`
- `frontend/test/journeys.test.jsx`
- `frontend/test/setup.js`
- `frontend/vite.config.js`
- `frontend/vitest.config.js`

### Completed commits before final documentation

```text
d8719d1 docs: audit AeroDrive contracts and cinematic asset limits
30a7ba3 style: introduce dark automotive design tokens and local fonts
5b3e61c feat: choreograph road scenes with explicit car exploration
fecf376 feat: preserve guest booking drafts and improve verification UI
0d5865a fix: accept existing projection argument in booking adapter
a257b40 perf: stabilize camera ownership and add static mobile fallback
3634fdb test: cover guest booking and verification contracts
```

## Additional live local API smoke

Executed against http://127.0.0.1:5174/api (Vite proxy → Django on 8001 → isolated local SQLite), using a generated `example.invalid` account and console email backend. Registration, catalog, reservation creation, owned-booking lookup and cancellation returned 200; a competing reservation returned 409. The server total matched the existing daily-rate + distance rule. No production database/provider or real personal data was used. The synthetic reservation was canceled. This supplements mocked DOM tests; it is not a replacement for the remaining browser end-to-end scenarios.

## Browser recovery follow-up

The reopened browser exposed a startup crash: the root ImageKit provider required an endpoint even when API images already contained complete URLs. Removed that unnecessary provider and rendered those URLs with native images; backend ImageKit uploads are unchanged. Also made the decorative fleet-image overlay ignore pointer input so it cannot intercept vehicle-detail buttons.

At desktop 1440×900, the Ferrari hero and overhead cabin rendered visibly. Explore, open-cabin, passenger selection and return-to-cinematic controls updated their states. At 390×844, the mobile menu expanded and navigated to the fleet, static preview loaded, and the Tesla guest booking form displayed and accepted date input. The sign-in button remained disabled despite visible date values, so live guest handoff is **not verified**; its automated draft/login contract passes. Repeated browser timeouts and delayed visual state prevented reliable animation/performance assertions. Real-device touch, FPS, camera, SMTP and biometric verification remain unverified before release.
