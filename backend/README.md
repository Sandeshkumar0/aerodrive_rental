# AeroDrive backend

See the [project README](../README.md) for setup and deployment. Django uses SQLite locally or PostgreSQL when `DATABASE_URL` is set. Production requires `DJANGO_DEBUG=false`, a unique `DJANGO_SECRET_KEY`, and `CORS_ALLOWED_ORIGINS`.

OTP email delivery requires SMTP settings; ImageKit uploads require `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, and `IMAGEKIT_URL_ENDPOINT`. Verification and driver monitoring are simulated.
