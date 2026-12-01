# HUMASHA GOODS WHOLESALERS LLC

Official company website and integrated Admin Panel for **HUMASHA GOODS WHOLESALERS LLC** (Dubai, UAE).

## Deploying to Cloudflare Pages via GitHub

1. Extract the downloaded ZIP and push all files to your GitHub repository.
2. In **Cloudflare Pages**, connect your GitHub repository with:
   - **Framework preset:** `Vite` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable (optional):** `NODE_VERSION` = `22`
3. Cloudflare Pages and Workers automatically serve `/admin` via native SPA fallback (no `_redirects` file required; do not add a `/* /index.html 200` rule, as Cloudflare Workers rejects it with error `100324`).
4. To publish edits made in `/admin` when hosted statically on Cloudflare Pages:
   - Click **Save Changes** in `/admin` (saves immediately in your browser for preview).
   - Click **Export site-config.json** in the **GitHub & ZIP Export** tab and replace `public/site-config.json` in your GitHub repository—Cloudflare Pages will automatically rebuild and publish globally.

## Full-Stack Mode (Node.js Hosting / Local Development)

1. **Install dependencies:** `npm install`
2. **Configure environment variables (optional):** Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` and `SESSION_SECRET`.
3. **Run locally:** `npm run dev` (website at `http://localhost:3000`, Admin Panel at `http://localhost:3000/admin`)
4. **Production Node start:** `npm run build && NODE_ENV=production npm start`
