# speculor-site

The website at https://speculor.pro, in English and Portuguese, and the code that runs the live demo server.
speculor itself lives at https://github.com/ThallesOwnsIt/Speculor.

| Path | What |
|---|---|
| `pages/` | Home and demo page bodies, `<name>.en.html` and `<name>.pt.html` |
| `docs/en`, `docs/pt` | Documentation, one Markdown file per language; the build fails if a page lacks its pair |
| `assets/` | Styles, scripts, icons |
| `build.mjs` | Builds `public/`. Fetches `ARCHITECTURE.md` and `ARCHITECTURE.pt-BR.md` from the speculor repository and shows the commit on the page; embeds a reading of the demo server, or example data (labelled) when it does not answer |
| `demo/` | The demo server: its API, the fixed attempts the page's buttons run, and how it is set up |

```sh
npm ci && node build.mjs && python3 -m http.server -d public 8000
```

Vercel runs `node build.mjs` and serves `public/` (`vercel.json`).
