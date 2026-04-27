# SquatBird

SquatBird is a move-to-play fitness game where your squats control a Flappy-style bird.

- Stack: TanStack Start + React + Tailwind + Canvas + MediaPipe Tasks Vision
- Privacy: 100% client-side, no backend, no video uploads
- Flow: Home -> Play -> Results report -> Form tips

## Quick Start

```bash
npm install
npm run dev
```

App runs at `http://localhost:3000`.

## Build

```bash
npm run build
```

## Current Implementation Status

Implemented in this first pass:

1. Project scaffold and dependency setup for TanStack Start.
2. New routes:
   - `/` Home page with game intro and privacy section.
   - `/play` camera flow, setup check, countdown, canvas game, live coach callouts, and post-game report.
   - `/tips` static squat cue reference page.
3. Live camera + MediaPipe Pose integration (in-browser).
4. Lenient squat detection (down -> up) with per-rep metric capture:
   - depth
   - tempo
   - symmetry
   - back lean
5. Flappy-style canvas loop where each detected squat triggers one flap.
6. Results summary with grade, averages, strengths, and improvement tips.

## Important Notes

1. Camera permission is required on `/play`.
2. Best tracking quality is achieved when full body (hips, knees, ankles) is visible.
3. Speech coach can be toggled on/off in the Play UI.

## Project Structure Highlights

- `src/routes/index.tsx` - Home screen
- `src/routes/play.tsx` - Main game + camera flow + results
- `src/routes/tips.tsx` - Form tips page
- `src/hooks/usePoseSquat.ts` - Pose tracking, squat detection, coach callouts
- `src/hooks/useFlappyGame.ts` - Canvas game physics and scoring
- `src/lib/poseMath.ts` - Angle and metric math helpers

## Next Build Slice

1. Add robust fallback UI for unsupported browsers or camera failures.
2. Tune thresholds for depth/tempo/lean with real-device testing.
3. Improve game visuals (bird/pipe art, hit effects, richer HUD animation).
4. Add lightweight tests for score/report calculations.
