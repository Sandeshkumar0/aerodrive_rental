# AeroDrive

A car-rental prototype with a React frontend and Django API. Its fleet is sample data; identity verification and driver monitoring are simulated. Do not use real identity documents or rely on the demo for driving safety. OTP email and ImageKit uploads require separate configuration.

[Open the live demo on Vercel](https://aerodrive-app.vercel.app/)

![AeroDrive fleet and reservation landing page](docs/images/readme-preview.jpg)

[Redesign routes, model scope and verification](docs/redesign.md)

## Local development

Prerequisites: Python with `venv`, Node.js 22.12+ and npm.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_cars
python manage.py runserver 8000
```

The seed command **deletes existing fleet and mock identity records** before inserting sample records. Run it only against a disposable database. Local development defaults to SQLite. Copy the environment settings from `.env.example` as needed, using `EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend` for local OTP output. Avoid real personal data.

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. The Vite development server proxies `/api` to Django on port 8000. Production builds use the deployed API by default; set `VITE_API_BASE_URL` at build time to use another API.

## Deployment

The Vercel frontend and Django API are separate projects. The API uses a PostgreSQL `DATABASE_URL` (the live demo uses Neon), with `DJANGO_DEBUG=false`, a unique `DJANGO_SECRET_KEY`, and `CORS_ALLOWED_ORIGINS` set to the frontend origin. Run Django migrations and populate sample data on a new database before serving traffic. `backend/.vercelignore` excludes local environment and database files.

Django account data and document-shaped rental records now use the configured relational database; existing MongoDB data is **not** automatically migrated. The application remains a prototype and needs further authorization, security, and end-to-end testing before real-world use. See `.env.example` and `backend/README.md` for optional integrations.
