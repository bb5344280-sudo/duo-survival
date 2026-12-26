# DUO SURVIVAL — 3D Online Cooperative Survival Game

A 3D open-world cooperative survival adventure built with **React, TypeScript, Vite, Three.js / React Three Fiber, Zustand, Colyseus, and Supabase**, designed mobile-first for Android smartphones and browsers.

## Project Structure

- `shared/` — Deterministic island terrain & biome generator (`worldGen.ts`), item definitions, crafting recipes, and 5-chapter story progression (`items.ts`, `types.ts`).
- `client/` — React + Three.js (`@react-three/fiber`, `@react-three/drei`) 3D client with mobile virtual joystick, touch camera, survival HUD, inventory/crafting modals, Web Audio API sound effects, and English/Arabic localization.
- `server/` — Node.js + Colyseus (`@colyseus/core`, `@colyseus/ws-transport`) server-authoritative 2-player multiplayer room (`DuoWorldRoom.ts`) with invitation codes, gathering/crafting/building validation, enemy AI, day/night cycle, and partner revival.

## Running Locally

1. **Start the Multiplayer Server**:
   ```bash
   cd server
   npm run dev
   ```
   Server runs on `ws://0.0.0.0:2567` (health check at `http://localhost:2567/health`).

2. **Start the 3D Client**:
   ```bash
   cd client
   npm run dev
   ```
   Client runs on `http://0.0.0.0:5173`.

3. **Run Automated Tests**:
   ```bash
   cd server
   npm test
   ```

## Android Mobile Testing

1. Ensure your Android phone and development machine are on the same Wi-Fi network.
2. Open Chrome on Android and navigate to `http://<YOUR_LOCAL_IP>:5173`.
3. Use the left-side virtual joystick to move, drag the right side to rotate the camera, and use the action buttons (`Gather`, `Attack`, `Interact`, `Jump`, `Sprint`, `Crouch`).
4. To test 2-player co-op, tap **Create Private World** on Phone 1 to get a `DUO-XXXX` invitation code, then tap **Join World** with that code on Phone 2.

## Deployment (Production)

- **Multiplayer Server (Render / Railway)**:
  - Deploy `server/` as a Node.js web service (`npm run build && npm start`).
  - Set `PORT=2567` (or platform default).
- **Frontend (Vercel)**:
  - Deploy `client/` (`npm run build`, output `dist/`).
  - Set `VITE_SERVER_URL=wss://<your-colyseus-server-domain>`.
- **Database & Auth (Supabase)**:
  - Create a Supabase project and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `client/.env`.
