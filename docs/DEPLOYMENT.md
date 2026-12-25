# Deployment

A push to `main` runs `.github/workflows/deploy.yml`: it builds the site and puts `dist/` on GitHub Pages at https://apasijannn.github.io/Portofolio/.

Needed once: repository *Settings → Pages → Build and deployment → Source: GitHub Actions*.

If the address changes, change `VITE_SITE` in `vite.config.ts` (keep the slash at the end) and the links in `README.md`. Link previews need the full address. Everything else uses relative paths, so `dist/` works on any static host.
