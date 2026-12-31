# Pradhyumn OS

Private life and business operating system. One interface that runs as a private Claude page or as your own Next.js website with Postgres.

```bash
npm install
npm test               # rules
npm run artifact       # builds the Claude page into artifact/
cp .env.example .env.local   # then fill it in
npm run build && npm start   # website, needs DATABASE_URL and SETUP_CODE
```

- Start with `docs/00-PRODUCT-VISION.md`. Deployment steps are in `docs/20-DEPLOYMENT-GUIDE.md`.
- `extension/` is Night Lock for Chrome and Edge: open `chrome://extensions`, turn on Developer mode, choose Load unpacked, pick that folder.
- `npm run docs` refreshes the data tables in the documents after a schema change.
- Secrets never go in this folder. `.env*` is ignored by git.
