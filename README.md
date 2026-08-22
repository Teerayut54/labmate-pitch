# LabMate Pitch Presentation

Standalone competition pitch for **LabMate** — a system for creating **traceable physical handoffs**.

Prototype hardware node: **LabMate Secure Rover / Secure Locker**

This project is **completely independent** from the LabMate Dashboard. No localhost APIs, no iframes, no live data.

## Core message

**Every Handoff Becomes Traceable.**

The presentation starts with one Lab A → Lab B delivery, proves the current prototype, then zooms out to how the same handoff model can scale.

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

1. Push this folder to the Git remote linked to the Vercel project.
2. Framework: Vite — build `npm run build`, output `dist`.
3. No environment variables required.

CLI option:

```bash
npm i -g vercel
vercel
```

Production example: `https://labmate-pitch-web.vercel.app`

## Optional presenter timer

Append `?timer=1` to the URL:

```
https://labmate-pitch-web.vercel.app/?timer=1
```

Timer starts when you leave Scene 1 → Scene 2, or when you press the small ▶ control.

## Keyboard controls

| Key | Action |
|-----|--------|
| → / Space / PageDown | Next beat (then next scene) |
| ← / PageUp | Previous beat (then previous scene, last beat) |
| ↓ | Jump to last beat of this scene |
| ↑ | Replay this scene from beat 0 |
| 1–5 | Jump to that scene at beat 0 |
| Home | First scene, beat 0 |
| End | Last scene, last beat |
| R | Restart |
| F | Request fullscreen |

Escape is not hijacked.

## Replace product image / logo

See `public/assets/README-ASSETS.txt`.

- Product image: `public/assets/labmate-placeholder.png`
- Logo: `public/assets/logo-placeholder.svg`

## Pitch flow (~3 minutes)

1. Scene 1 — Start small: Lab A → Lab B (~25–30s)
2. Scene 2 — Current prototype handoff (~30–35s)
3. Scene 3 — One Mission proof (~20–25s) → **manual tab switch** to localhost Dashboard demo (~40–45s) → return (stays on Scene 3)
4. Scene 4 — Scale the handoff model (~30–35s)
5. Scene 5 — Platform vision + close (~25–30s)

Final memory: **Every Handoff Becomes Traceable.**

## Notes

- No backend, auth, database, or external runtime assets
- System fonts only
- Respects `prefers-reduced-motion`
- Clearly separates CURRENT PROTOTYPE / EXPANSION / FUTURE
- Does not claim physical lock confirmation, deployments, or invented metrics
