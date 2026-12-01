# HUMASHA GOODS WHOLESALERS LLC

Official company website and integrated Admin Panel for **HUMASHA GOODS WHOLESALERS LLC** (Dubai, UAE).

## Deploying to Cloudflare Workers via GitHub (Recommended)

1. Extract the downloaded ZIP and push all files (including `wrangler.jsonc` and `src/worker.ts`) to the root of your GitHub repository.
2. In **Cloudflare Dashboard → Workers & Pages → your Worker (default name in `wrangler.jsonc`: `hgwl`) → Settings → Variables and Secrets**, click **Add**, choose **Secret**, name it `ADMIN_PASSWORD`, enter your desired password, and save/deploy.
3. `wrangler.jsonc` includes `"kv_namespaces": [{ "binding": "SITE_STORE" }]`, which automatically provisions a Cloudflare KV namespace on deploy so edits, uploaded photos, and visitor inquiries save **live directly from `/admin`** without any further GitHub uploads.
4. Optional: if your Cloudflare Worker name is different from `hgwl`, update `"name"` in `wrangler.jsonc` to match it.

## Full-Stack Mode (Node.js Hosting / Local Development)

1. **Install dependencies:** `npm install`
2. **Configure environment variables (optional):** Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` and `SESSION_SECRET`.
3. **Run locally:** `npm run dev` (website at `http://localhost:3000`, Admin Panel at `http://localhost:3000/admin`)
4. **Production Node start:** `npm run build && NODE_ENV=production npm start`
