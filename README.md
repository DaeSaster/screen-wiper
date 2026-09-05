# Frosted Screen Wiper

A browser-based interactive window that you clean with your webcam-tracked hand. Start with a clear camera view, cover it with a strong windshield-style blur, then use a closed fist to wipe the blur away and reveal the sharp image underneath.

## What it does

- Streams your webcam into a full-screen canvas.
- Applies a real image blur plus translucent frosted-glass effects.
- Uses MediaPipe Hand Landmarker to detect a closed fist.
- Reveals the sharp camera image as your fist moves across the window.
- Supports rainy city, misty forest, neon night, and custom image backgrounds.
- Includes finger, palm, sponge, and squeegee brush modes.
- Provides optional landmark visualization, wipe sounds, re-fogging, and snapshots.

## Requirements

- Node.js 18 or newer
- A webcam
- A modern browser with WebAssembly and camera support

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, allow camera access, and press **Start**. Keep your hand visible to the camera and close it into a fist to wipe.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run the TypeScript check |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Camera permissions

The browser must grant camera access before hand tracking can start. Camera access works on `localhost` during development and requires HTTPS when deployed. If the camera is reported as unavailable, close other apps or browser tabs using it and toggle the camera off and on again.

## How the implementation works

1. The webcam frame is drawn to a canvas and mirrored for the user-facing view.
2. MediaPipe processes the video frames and returns 21 hand landmarks.
3. The app classifies a hand as a fist when the tracked fingers are folded.
4. Fist movement erases the blur mask and the frosted overlay at the matching canvas position.
5. The sharp background underneath becomes visible through the wiped area.

The MediaPipe WebAssembly runtime and hand model are loaded from public CDNs at runtime. The app has no backend and does not require an API key.

## Production build

```bash
npm run lint
npm run build
npm run preview
```

The generated `dist/` directory is ignored by Git and can be deployed to any static hosting provider that supports HTTPS.

## License

No license has been selected yet. Add a license before accepting external contributions or redistributing the project.
