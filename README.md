# 🖨️ InkMaster Studio Web

![Licence](https://img.shields.io/badge/licence-all%20rights%20reserved-lightgrey?style=flat-square) ![Live](https://img.shields.io/badge/live-inkmasterstudio.com-brightgreen?style=flat-square) ![Shadewater Labs](https://img.shields.io/badge/Shadewater%20Labs-%E2%9A%97%EF%B8%8F-6b4fa2?style=flat-square)

InkMaster Studio turns creator artwork into print-ready PNG files for Printify and other print-on-demand shops.

[Open the editor](https://inkmasterstudio.com/editor) · [Download sample PNG](docs/examples/night-shift.png?raw=1)

## One lighthouse, two files

![The Night Shift lighthouse artwork, a black T-shirt proof and the transparent print PNG shown against a checkerboard.](docs/examples/night-shift-workflow.webp)

1. Drop the 3,600 × 3,600 px sample PNG into the editor. Choose **Product**, then **Black** and **Standard front**.
2. Check the placement and resolution. Choose **Create print-ready PNG** → **Standard Tee** → **Create PNG**.
3. Use **Download PNG** for the printer. The 3,000 × 3,600 px file is tagged at 300 DPI. The space around the artwork is transparent.
4. Choose **Create mockup proof** → **Download mockup proof** to see how the design sits on the shirt. The shirt appears only in the proof.

Need the specs on paper? Choose **Handoff sheet** for a PDF with the print details.

The editor processes artwork in your browser. It saves projects in IndexedDB, so reopen them in the same browser profile. You can try the whole example without an account or an API key.

## ✨ What This App Does

- Canvas editor with image, text, and vector-trace layers, undo/redo history,
  and named variations of a design.
- Background removal, upscaling, cropping and transforms. Web Workers handle
  background removal, Looks, tracing and T-shirt export.
- Looks: deterministic preset treatments (Clean Photo, High Contrast,
  Monochrome, Duotone, Posterized, Graphic Halftone, Vintage Ink, Distressed
  Print) with a before/after compare board.
- T-shirt product placement against photographic mockups, with a printable
  region guide and drag/resize/rotate placement.
- Print-ready PNG export at Printify Full Front (4500x5400, 300 DPI), Standard
  Tee (3000x3600, 300 DPI), and Draft Proof (1500x1800, 150 DPI), plus SVG
  export for traced and text artwork.
- Readiness checks for target pixels, DPI metadata, transparency, and upscaling
  quality before download.
- Local project persistence in IndexedDB for reopening and duplicating designs.
- A PDF handoff sheet to go with the artwork and mockup.

## 🧱 Stack

- Vite 8, React 19, TypeScript 5.9
- Tailwind CSS 3.4
- Web Workers and canvas image processing
- Vercel hosting and a separate server-side image cleanup API
- Playwright for browser acceptance tests

## 💻 Local Development

Use Node.js 22.12 or newer. CI tests on Node 22 and 24. Start in the repository root.

```shell
npm ci
npm run dev
```

Use `npm ci` for a repeatable install. When changing dependencies, review the lockfile for platform-specific packages that Linux CI needs.

Build and preview the production version locally.

```shell
npm run build
npm run preview
```

## 🗺️ Project Map

```text
index.tsx                      Entry point
App.tsx                        Routes / to the landing page and /editor to the editor
components/LandingPage.tsx     Marketing landing page
components/StaticPages.tsx     Privacy, terms, contact, guides, noindex fallback
components/editor/             The editor: canvas, toolbar, layer panel, inspectors
editor/                        Editor logic: geometry, history, model, coordinators
editor/*Worker.ts              Look, trace, background-removal, and export workers
services/                      Image processing, export, and persistence helpers
workers/imageProcessing.worker.ts  Worker-backed image pipeline
specs/printify.ts              Printify service and product preset data
api/edit-image.ts              Server-side AI cleanup boundary
docs/archive/                  Superseded components, excluded from the build
public/mockups/                Product mockup assets
public/logo/                   Brand assets
```

## 📍 Repository Status

[index.tsx](index.tsx) handles the static pages first. [App.tsx](App.tsx) serves the landing page and opens the canvas editor at `/editor`. Switch from **Basic mode** to **Advanced mode** to see more controls in the same editor.

An older production suite still lives in `components/` and `services/`. The [reachability test](tests/reachability.test.mjs) tracks modules outside the shipped app, including the Gemini client. See [the archive](docs/archive/README.md) for retired components.

## Image cleanup and privacy

The editor has no Gemini cleanup control. The repo includes a separate [server endpoint](api/edit-image.ts) for edge cleanup. When configured and called, it sends the submitted image to Gemini. Keep `GEMINI_API_KEY` in the server environment. The editor and its tests need no provider key.

## 🧪 Testing

After `npm ci`, install Chromium once and run the local checks.

```shell
npx playwright install chromium
npm run verify
```

`npm run verify` runs these three stages in order.

| Command | What it checks |
| --- | --- |
| `npm test` | TypeScript, the production build, styles, routes, module reachability and unit tests |
| `npm run test:e2e` | Creator workflows against the development server |
| `npm run test:e2e:production` | A real PNG download from the built editor in Chromium. Run `npm run build` first when testing this stage on its own. |

The [production test](tests/e2e-production/print-export.spec.ts) rejects an unsupported SVG, recovers with the lighthouse PNG and checks the exported size, transparency, artwork placement and 300 DPI metadata. [CI](.github/workflows/ci.yml) repeats this export in WebKit on Ubuntu. With a current build, run `npx playwright install --with-deps webkit` once on Ubuntu, then `npm run test:e2e:production:webkit`. The Windows WebKit build lacks the worker canvas this export needs.

## 📚 Documentation

- `SECURITY.md` — read before touching API keys, uploads, or deployment config
- `CONTRIBUTING.md`
- `CHANGELOG.md`
- `docs/PROJECT-BRIEF.md` — product purpose and audience
- `docs/MAINTENANCE.md` — routine checks
- `docs/superpowers/` — design specs, implementation plans, and agent handoff notes

`PERFORMANCE_SEO_REPORT.md` is dated February 2026 and describes a bundle
layout that the canvas-first rewrite replaced. Treat its chunk analysis as
historical.

## 🔒 Security Note

Read [SECURITY.md](SECURITY.md) before deploying the API. Keep the fixed cleanup actions, upload limits, same-origin checks and quota controls in place. [Tests](tests/ai-cleanup.test.ts) check that the provider key stays out of client code.

## 🚧 Roadmap Boundaries

- AI enhancement beyond local upscaling is deferred until provider selection,
  retention policy, cost controls, privacy copy, and failure fallback are
  designed.
- Printful and Gelato preset files can share the same service-spec engine later;
  Printify is the current preset target.
- Cloud sync, online comments, and shareable approval links need accounts,
  storage, permissions, moderation, and audit controls first.
- Screen-print separations remain a distinct future production mode.
- Printer, RIP, and ICC synchronization remain outside the local-first scope.

## ✅ Review Checklist

- Run `npm run verify`, including the production export check.
- Run `npm audit --audit-level=high`.
- Test a creator flow: drop artwork, apply a Look, place it on a product,
  download a PNG, and inspect dimensions and DPI.
- If a module's reachability changed, update the allowlist in
  `tests/reachability.test.mjs` and say why in the pull request.
- Check that no real client assets or secrets are committed.

---

## 📄 Licence

All rights reserved. This repository is public so the work can be read and referenced, not relicensed. The code, copy, and creative assets remain © Brin Shadewater / Shadewater Labs. If you want to use something here, ask.
