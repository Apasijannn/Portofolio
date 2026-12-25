import { defineConfig } from 'vite';

// the public address of the site, ending in a slash: link previews need it
process.env.VITE_SITE ??= 'https://apasijannn.github.io/Portofolio/';

export default defineConfig({
  // relative base: dist/ works from any sub-path (GitHub Pages project sites, itch.io)
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1000,
    rollupOptions: { input: ['index.html', 'rooms.html', 'scroll.html'] },
  },
});
