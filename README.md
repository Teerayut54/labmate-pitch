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

## Playback and keyboard controls

Each scene plays its finite cinematic sequence automatically, then holds at the
final composition. It never advances to the next scene by itself. Presenter
controls immediately cancel the active scene timer, so rapid navigation cannot
leave stale animation timers behind.

| Key | Action |
|-----|--------|
| → / Space / PageDown | Interrupt auto-play and advance one beat; from HOLD, enter the next scene |
| ← / PageUp | Previous beat (then previous scene, last beat) |
| ↓ | Jump to last beat of this scene |
| ↑ | Replay this scene automatically from beat 0 |
| 1–5 | Jump to that scene and start its sequence |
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

1. Scene 1 — Human problem: work → walk → wait → retry (cinematic ~11s)
2. Scene 2 — Asynchronous Secure Handoff + current prototype (~16s), then **LIVE SYSTEM DEMO HOLD**
3. Scene 3 — TESAIoT value: SENSE / SECURE / ASSIST / CONNECT (~22s)
4. Scene 4 — Reuse the pattern in a controlled facility expansion scenario (~10s)
5. Scene 5 — Logistics partner layer + product close (~24s)

Final memory: **Every Handoff Becomes Traceable.**

## Notes

- No backend, auth, database, or external runtime assets
- System fonts only
- Respects `prefers-reduced-motion`
- TESAIoT V3 semantic palette: cyan = active, steel blue = future, red = exception, gold = final vision only
- Clearly separates CURRENT PROTOTYPE / EXPANSION / FUTURE
- Current control authority remains Local App → D1 R32 → Locker; TESAIoT is Sensor/Event authority
- Does not claim physical lock confirmation, deployed encryption, voice verification, deployments, or invented metrics
