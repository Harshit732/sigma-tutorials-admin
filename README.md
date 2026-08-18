# Sigma Tutorials — Admin

Internal admin console for [Sigma Tutorials](https://sigma-tutorials.vercel.app). Reads and
writes the same MongoDB `project101` database as the main site's `users` collection — this app
manages the student directory: approving registrations, editing/removing students, registering
students manually, and leaving feedback that shows up on the student's own dashboard.

This app is intentionally separate from the public marketing site's repo/deployment.

## Stack

- Next.js 14 (Pages Router), React 18
- MongoDB via Mongoose (shared database with the main site)
- Admin login via `ADMIN_USERNAME`/`ADMIN_PASSWORD` env vars + JWT cookie (`admin_token`)

## Local development

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in:
   - `MONGODB_URI` — **must point at the same `project101` database as the main site**
   - `JWT_SECRET` — a random string (can differ from the main site's)
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD` — the admin login credentials
3. `npm run dev`

## Pages

- `/login` — admin sign-in
- `/` — student directory: approve/unapprove, edit, delete, register a student manually, leave feedback

## Data model note

`models/User.js` mirrors the schema in the main `sigma-tutorials` repo. If you add a field on one
side (e.g. a new profile field), add it on the other side too so both apps stay in sync.
