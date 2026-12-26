// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import previewAsk from './scripts/ask-preview.mjs'

export default defineConfig({
  plugins: [react(), previewAsk()],
  base: '/', // Root base for aliyounes.dev and GitHub Pages
  server: {
    // The dev server is reached over Tailscale, as devbox1 or
    // devbox1.tail4a5f8f.ts.net, from a laptop and from T3 Code's preview.
    // Vite 7 refuses any Host it was not told about, so the preview showed
    // "Blocked request" while the bare IP worked.
    allowedHosts: ['devbox1', '.ts.net'],
  },
  build: {
    // Which stylesheets each chunk brings, for scripts/static-pages.mjs to
    // link in the blog's pages. It reads the file and removes it.
    manifest: true,
    rollupOptions: {
      output: {
        // The homepage's opening plays before any of the site's script is in
        // (src/front/reel.js), so what it shares with that is a file of its
        // own. Left to itself the bundler puts it in with things it is not
        // for, sixty kilobytes of them.
        manualChunks: (id) => (/\/src\/front\/(story|reel-frames)\.js$/.test(id) ? "opening" : undefined),
      },
    },
    // The 320px modal thumbnails land just under Vite's 4 KB inline limit, so
    // by default all 29 of them were base64'd into the entry chunk, about 107 KB
    // of images every visitor downloads before first paint, for a rail that
    // only exists inside a modal. Emit the encoded variants as real files;
    // everything else keeps Vite's default behaviour. A product loop is never
    // inlined either: it is fetched only when its page plays it.
    assetsInlineLimit: (filePath) =>
      /-(?:320|1024|1280|1600|1920)\.(?:avif|webp|jpg)$|\.(?:webm|mp4)$/.test(filePath) ? false : undefined,
  },
})
