# GitHub + Render Deployment Checklist

## 1) Prepare repository

- [ ] Push the project to a GitHub repository
- [ ] Ensure `.env*` files are not committed to Git
- [ ] Keep `.env.example` and `.env.production.example` as template files only
- [ ] Confirm `node_modules/`, `dist/`, and logs are ignored via `.gitignore`
- [ ] Verify the project builds locally with `npm run build`

## 2) Configure production environment

- [ ] Set `NODE_ENV=production`
- [ ] Set `PORT` to the platform-provided port
- [ ] Set `AUTH_SECRET` to a strong secret of at least 32 characters
- [ ] Set `GEMINI_API_KEY` to a valid Gemini API secret
- [ ] Set `APP_URL` to the public deployment URL

## 3) Deploy to Render

- [ ] Create a Render account
- [ ] Create a new Web Service
- [ ] Connect the GitHub repository
- [ ] Use Node 20+
- [ ] Use build command: `npm install && npm run build`
- [ ] Use start command: `npm run start`
- [ ] Add environment variables in the Render dashboard
- [ ] Click Deploy
- [ ] Confirm the app starts successfully

## 4) Verify after deployment

- [ ] Open the deployed app URL
- [ ] Test user registration and login
- [ ] Test crop diagnosis flow with a sample image
- [ ] Check that AI routes and auth routes respond correctly
- [ ] Confirm the app is serving the production build, not the dev server

## 5) Production hardening before public launch

- [ ] Replace local JSON storage with PostgreSQL or managed DB
- [ ] Move auth to secure HTTP-only cookies
- [ ] Add CSRF protection and stronger validation
- [ ] Add monitoring, error logging, and admin audit trails
- [ ] Test the app with real farmer usage in target regions

## 6) Final release sign-off

- [ ] Business logic validated
- [ ] AI recommendations reviewed by agronomy expert
- [ ] Security review completed
- [ ] Data backup strategy in place
- [ ] Public launch checklist approved
