# Deployment

`npm run build` writes a static site to `out/`. Any static host works.

* **Vercel**: import the repository; the Next.js preset detects the static export. Or run `npx vercel` in the project folder.
* **Netlify / Cloudflare Pages**: build command `npm run build`, output folder `out`.
* **Own server**: copy `out/` behind any web server. Routes use trailing slashes (`/lab/`).

The site is built for the root of a domain. To serve it under a sub-path, set `basePath` in `next.config.mjs`.

No environment variables are required. Saved work stays in each visitor's browser (IndexedDB and localStorage).
