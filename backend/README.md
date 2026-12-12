# AeroDrive backend

See the [project README](../README.md) for setup and deployment. Django uses SQLite locally or PostgreSQL when `DATABASE_URL` is set. Production requires `DJANGO_DEBUG=false`, a unique `DJANGO_SECRET_KEY`, and `CORS_ALLOWED_ORIGINS`.

OTP email delivery requires SMTP settings; ImageKit uploads require `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, and `IMAGEKIT_URL_ENDPOINT`. Verification and driver monitoring are simulated.

## Upload contract

`POST /api/imagekit/upload/` requires a bearer token and JSON `image_b64` containing a JPEG or PNG base64 **data URL**. Raw base64, SVG, GIF, PDF, corrupt images, and mismatched MIME types are rejected. Maximum decoded image size is **5 MiB**, maximum dimensions **20 megapixels**. The server inspects image bytes before contacting ImageKit. Rejections return JSON `error` with 400 (bad/corrupt input), 415 (unsupported/mismatched type), or 413 (too large). Missing storage configuration returns 503; provider failures return 502. No placeholder upload URL is reported as success.

Uploads are stored in the configured ImageKit account under `/aerodrive/uploads` using a server-generated unique name; client folder/name requests are ignored. The response contains the hosted URL. There is currently no automatic expiry/deletion workflow, so configure account access/retention and avoid real identity documents in this prototype.

## Regression tests

From `backend`, run `python manage.py test rental_core`. Tests use Django's isolated test database and mock storage/SMS; they do not send real messages or store real files. The API lifecycle test signs up, checks fleet availability, creates a reservation, rejects a competing reservation and another account's confirmation, checks an invalid OTP, and confirms with the correct OTP. Upload tests cover JPEG/PNG acceptance and type, base64, corruption, and size rejection.

## Secrets

Copy `.env.example` to an untracked `.env`; use a unique random `DJANGO_SECRET_KEY`. Configure production variables in Vercel, not in Git. Existing history may contain old environment values: rotate any previously exposed provider credentials in the provider dashboard. Removing a tracked file does not erase Git history. No history rewrite or credential rotation is performed by this change.
