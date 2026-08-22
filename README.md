# LabMate Pitch Presentation

Standalone competition pitch for **LabMate** — a system for creating **traceable physical handoffs**.

Prototype hardware node: **LabMate Secure Rover / Secure Locker**

This project is **completely independent** from the LabMate Dashboard. No localhost APIs, no iframes, no live data.

## Core message

**Every Handoff Becomes Traceable.**

The deck is built as a product advertisement, not a technical slide deck: people,
objects, icons and movement carry the story, and text only lands the one message
each scene is about. It starts with a single delivery, proves the current
prototype, shows what the TESAIoT hardware adds, then zooms out to logistics scale.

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

Scenes 1–3 play their cinematic sequence automatically and then hold. Scenes
4–5 contain several speaking points, so the presenter advances those scenes
one frame at a time. At the last frame, the next press enters the next scene.
Every navigation action cancels the running timer first, so rapid key presses
cannot leave stale animations behind.

| Key | Action |
|-----|--------|
| → / Space / PageDown | Next scene in Scenes 1–3; next frame in Scenes 4–5 |
| ← / PageUp | Previous frame in Scenes 4–5; otherwise previous scene at HOLD |
| ↓ | Skip the animation and jump to this scene's hold frame |
| ↑ | Replay Scenes 1–3; reset Scenes 4–5 to their first frame |
| 1–5 | Jump to that scene |
| Home / End | First scene / last scene |
| R | Restart from Scene 1 |
| F | Request fullscreen |

Escape is not hijacked.

## Replace product image / board photo / logo

See `public/assets/README-ASSETS.txt`. Drop the files in and they appear
automatically — if a file is missing, the deck falls back to a built-in SVG
illustration, so it never shows a broken image.

- Prototype photo (Scene 3): `public/assets/labmate-prototype.png`
- TESAIoT hardware photo (Scene 4): `public/assets/tesaiot-board.png`
- Logo: `public/assets/logo-placeholder.svg`

## Pitch flow (5 scenes, ~45s of animation total)

1. Scene 1 — The problem: the item travels, the middle of the route goes dark, four questions appear (~7.5s)
2. Scene 2 — LabMate Secure Delivery: verify → locker → TESAIoT event → protected route → verify (~6.5s)
3. Scene 3 — Current prototype + current flow + ownership labels, then **LIVE SYSTEM DEMO HOLD** (~4.5s)
4. Scene 4 — Why TESAIoT: impact, environment, nearby movement, device security, voice, future ports (~9.5s)
5. Scene 5 — Zoom out from one handoff to logistics scale, LabMate as a layer between existing systems and the physical world, then the product close (~10.5s)

Final memory: **Every Handoff Becomes Traceable.**

## Notes

- No backend, auth, database, or external runtime assets
- System fonts only
- Respects `prefers-reduced-motion`
- TESAIoT semantic palette: cyan = active flow / data, white = primary message, red = exception / security, muted blue = future
- Claim labels used consistently: `ต้นแบบปัจจุบัน`, `NEXT`, `FUTURE`, `NEEDS VERIFICATION`, `Security Integration`
- Current control authority remains Local App (Mission) → D1 R32 (Locker Control); TESAIoT is a Sensor / Event node
- Radar shows presence and movement only — identity stays with QR authentication
- OPTIGA Trust M is shown as device identity for the TESAIoT ↔ LabMate link, not as the physical locker key
- Voice is workflow assistance, never authentication
- Does not claim physical lock confirmation, completed encryption, deployments, or invented metrics
