# FarmGuard Cameroon

FarmGuard is a bilingual farmer marketplace and crop-support MVP for Cameroon. It supports produce listings, buyer inquiries, order tracking, farm financial records, crop screening, and locally contextualised guidance.

## Run locally

Prerequisites: Node.js 20+.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set a strong `AUTH_SECRET` (required in production) and, optionally, `GEMINI_API_KEY` for AI screening.
4. Run `npm run dev`.
5. Use `npm run lint` and `npm run build` before deployment.

Demo sign-in accounts are seeded for local development: `+237 677 89 45 12` / `farmer123` and `+237 675 33 22 11` / `buyer123`. They are blocked when `NODE_ENV=production`; remove the seeded records from the production data file before deployment.

## Security and data model

- Passwords are stored with Node.js scrypt hashes; old demo credentials upgrade at the next successful sign-in.
- API tokens are HMAC-signed and expire after seven days. The client sends them as Bearer tokens. For a public deployment, move these to secure, HTTP-only cookie sessions.
- AI, diagnosis, and expert-consultation mutations require an authenticated account and have per-user request limits.
- Financial records, diagnoses, marketplace mutations, inquiries, and orders are scoped to the authenticated user on the server.
- Data persists in `data/farmguard.db.json`, which is created from seed data on first run. Back up this file and use a managed database for multi-instance production deployments.
- Crop screening is deliberately marked unavailable rather than returning a made-up diagnosis when Gemini cannot analyse an image.

## Recommended delivery order

1. Replace the local JSON store with a managed database and transactional migrations.
2. Move browser-held access tokens to secure, HTTP-only cookie sessions; add rate limiting, CSRF protection, password reset, account verification, and audit logs.
3. Add schema validation and automated API/UI tests for all protected roles and ownership rules.
4. Wire the remaining plant-knowledge, farm-management, and assistant screens into product navigation, then complete accessibility and low-bandwidth testing.
5. Have Cameroon agricultural experts review treatment content, registrations, dosage language, and AI safety copy before field use.
