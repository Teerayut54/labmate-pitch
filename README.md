# LabMate Pitch Presentation

Standalone competition pitch for **LabMate Secure Logistics Platform** (prototype: LabMate Secure Rover).

This project is **completely independent** from the LabMate Dashboard. No localhost APIs, no iframes, no live data.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

### Production preview (emergency offline fallback)

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this folder to a Git repository, **or** use Vercel CLI from this directory.
2. Import as a Vite project (build: `npm run build`, output: `dist`).
3. Deploy — no environment variables required.

CLI option:

```bash
npm i -g vercel
vercel
```

Share the resulting URL (e.g. `https://labmate-pitch.vercel.app`) for stage Tab 1.

## Optional presenter timer

Append `?timer=1` to the URL:

```
https://labmate-pitch.vercel.app/?timer=1
```

Timer starts when you leave Scene 1 → Scene 2, or when you press the small ▶ control.

## Keyboard controls

| Key | Action |
|-----|--------|
| → / Space / PageDown | Next scene |
| ← / PageUp | Previous scene |
| 1–5 | Jump to scene |
| Home / End | First / last scene |
| R | Restart |
| F | Request fullscreen |

Escape is not hijacked.

## Replace product image / logo

See `public/assets/README-ASSETS.txt`.

- Product image: `public/assets/labmate-placeholder.png`
- Logo: `public/assets/logo-placeholder.svg`

## Pitch flow (3 minutes)

1. Scene 1 — Problem (~25s)
2. Scene 2 — Product (~30s)
3. Scene 3 — Workflow (~25s) → **manual tab switch** to localhost Dashboard demo → return (stays on Scene 3)
4. Scene 4 — Applications (~30s)
5. Scene 5 — Vision + close (~25s)

## Notes

- No backend, auth, database, or external runtime assets
- System fonts only
- Respects `prefers-reduced-motion`
