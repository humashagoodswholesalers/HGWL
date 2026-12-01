# HUMASHA GOODS WHOLESALERS LLC

Official company website and integrated Admin Panel for **HUMASHA GOODS WHOLESALERS LLC** (Dubai, UAE).

## Deploying to Cloudflare Workers via GitHub (Recommended)

1. Extract the downloaded ZIP and push all files (including `wrangler.jsonc` and `src/worker.ts`) to the root of your GitHub repository.
2. In **Cloudflare Dashboard → Workers & Pages → your Worker (default name in `wrangler.jsonc`: `hgwl`) → Settings → Variables and Secrets**, click **Add**, choose **Secret**, name it `ADMIN_PASSWORD`, enter your desired password, and save/deploy.
3. Optional: if your Cloudflare Worker name is different from `hgwl`, update `"name"` in `wrangler.jsonc` to match it.
4. To publish edits made in `/admin`:
   - Click **Save Changes** in `/admin` (saves immediately in your browser for preview).
   - Click **Export site-config.json** in the **GitHub & ZIP Export** tab and replace `public/site-config.json` in your GitHub repository—Cloudflare will automatically rebuild and publish globally.

## Full-Stack Mode (Node.js Hosting / Local Development)

1. **Install dependencies:** `npm install`
2. **Configure environment variables (optional):** Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` and `SESSION_SECRET`.
3. **Run locally:** `npm run dev` (website at `http://localhost:3000`, Admin Panel at `http://localhost:3000/admin`)
4. **Production Node start:** `npm run build && NODE_ENV=production npm start`
