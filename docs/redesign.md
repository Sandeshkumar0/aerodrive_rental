# AeroDrive redesign

The public rental routes and engineering showcase share the carbon, ivory and lime tokens in `frontend/src/drive.css`. The design uses high-contrast typography, automotive imagery and compact controls on the booking path.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Cinematic road scene, date search, featured fleet and studio entry |
| `/fleet` | Search and filter fleet records, then select up to three cars |
| `/fleet/:slug` | Vehicle data, daily rate and reservation entry |
| `/compare` | Shareable side-by-side comparison |
| `/booking/:id` | Trip dates, mileage, review and authenticated confirmation |
| `/studio` | Six-chapter interactive Ferrari showroom |
| `/studio/road` | Original road experience |
| `/about`, `/contact` | Project information and pickup help |
| `/signup`, `/login`, `/profile` | Account access and server-backed profile |
| `/reservations`, `/verify/:bookingId`, `/console/:bookingId` | Existing pickup and rental workflow |
| `/admin` | Existing admin workflow |

Search dates and compare selections are stored in the URL. Booking retains date and mileage values across sign-in. The Django API validates availability and saves the reservation. The profile uses the current-user endpoint. Existing booking, OTP and authorization handlers remain in place.

## Model and specifications

The showroom GLB contains four named wheel assemblies and a named steering wheel. The studio animates the tire, rim and hub together and leaves the brake parts at their mounted positions. Selected parts use a lime ring. The viewer preserves the wheel transforms, applies the separation from the original positions every frame, and returns to the saved assembled transforms at zero separation.

The six chapters cover the complete car, front profile, cockpit, wheels and brakes, rear profile, and reassembly. Small or short screens use chapter buttons. Reduced-motion users get the chapter text and can opt in to 3D with instant camera and part changes. A local WebP render keeps the homepage car visible before WebGL loads and in reduced-motion mode. The public rental routes load without the studio scene. The site uses on-demand rendering for both 3D scenes and a capped device pixel ratio.

Fleet specifications come from the car records. Legacy seed photos carry an illustrative label and missing image URLs have a readable fallback. A commercial handoff needs approved photos for each rental record. Transmission and seat filters appear when those fields exist in the inventory. The Ferrari showcase uses the licensed asset described in [its attribution](../frontend/public/models/README.md). To add the full hood, door and boot sequence, source or prepare a licensed asset with separately addressable panels, a powertrain, suspension, chassis, and an interior. The present GLB groups those sections by material. The showroom Ferrari has no bookable fleet record or rental specifications.

## References

- KPIT’s domain structure informed the technical chapters. The section titles group the studio by what the viewer actually exposes. [KPIT](https://www.kpit.com/)
- The Mercedes-AMG experience informed the use of real model components and controlled reveals. [Mercedes-AMG case study](https://www.vendry.io/case-study/exploding-cars-3d-digital-experience-mercedes-amg)
- Vectary informed the use of direct manipulation alongside labeled controls. AETumi informed the paint and studio composition. [Vectary](https://www.vectary.com/) and [AETumi](https://aetumi.app/automotive/)
- Porsche informed the prominent vehicle photography and concise specs. [Porsche](https://www.porsche.com/)
- Lusion, Active Theory and Awwwards informed the use of sustained viewpoints and a dedicated space for the interactive work. [Lusion](https://lusion.co/about/), [Active Theory](https://activetheory.net/) and [Awwwards](https://www.awwwards.com/)

## Verification

Run `npm run build` in `frontend` and `python manage.py test rental_core` from the configured backend. Browser validation used Chromium at 1440 × 1000 and 390 × 844 with a disposable preview database. It covered fleet filtering and comparison, vehicle details, studio loading and controls, forward and reverse scroll, reduced motion, missing WebGL, and API error recovery. The reservation test checked invalid mileage, signup, saving the new account, carrying dates and mileage through sign-in, confirming the booking, reloading reservations, logging in again, and verifying the email pickup code from the local outbox.

The production build currently reports the size of the lazy Three.js chunk. Inventory availability is currently per vehicle, and the backend does not expose time slots, branches, deposits, verified location details, card payment or a support channel. The help page covers the working pickup flow. Email delivery to a real inbox requires an SMTP account configured on the backend. The local verification used the file mail backend.

