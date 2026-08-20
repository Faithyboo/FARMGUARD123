# FarmGuard Deployment Guide

## 1) Requirements

- Node.js 20+
- A GitHub repository
- A Render account (recommended)
- Gemini API key for crop diagnosis features

## 2) Production environment variables

Set these in your host environment:

- `NODE_ENV=production`
- `AUTH_SECRET=<long random secret>`
- `GEMINI_API_KEY=<your Gemini API key>`
- `APP_URL=<public URL of your deployed app>`
- `PORT=<host-provided port>`

## 3) Render deployment

### Option A: Use the included Render config

1. Push this project to GitHub.
2. Open Render.
3. Create a new Web Service.
4. Connect the repository.
5. Choose the root folder.
6. Render will use the included `render.yaml`.
7. Add `GEMINI_API_KEY` in the Render dashboard.
8. Deploy.

### Option B: Manual settings

- Build command: `npm install && npm run build`
- Start command: `npm run start`
- Node version: 20

## 4) Production run locally

```bash
NODE_ENV=production AUTH_SECRET=your_secret GEMINI_API_KEY=your_key APP_URL=http://localhost:3000 npm run start
```

## 5) Notes

- The app currently uses a local JSON store for demo/prototype use.
- For public-scale production, replace it with PostgreSQL or another managed database.
- Browser auth storage is still a demo-level setup; secure cookie sessions are recommended before public launch.
