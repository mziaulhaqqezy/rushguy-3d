# Deploy & Main Multiplayer Online (Beda Wi-Fi / Internet)

**Tumble Rush 3D** sudah mendukung mode **Single-Port Production Server** (`dist/client` + Express + Socket.IO dalam satu port) sehingga siap langsung dibagikan lewat link internet publik maupun di-deploy permanen secara gratis.

## Opsi 1: Link Online Instan dari Laptop (Tanpa Akun — Cloudflare Quick Tunnel)

1. Build versi produksi terlebih dahulu:
   ```powershell
   npm.cmd run build
   npm.cmd start
   ```
2. Buka terminal baru dan jalankan tunnel ke port `3001`:
   ```powershell
   npx.cmd cloudflared tunnel --url http://localhost:3001
   ```
3. Bagikan URL `https://xxxx.trycloudflare.com` (atau klik **Link Undang** di dalam Lobby) ke teman Anda di mana pun — bisa dimainkan langsung dari HP maupun PC beda jaringan!

## Opsi 2: Deploy Permanen Gratis 24/7 di Render.com (Blueprint)

Proyek ini sudah dilengkapi `render.yaml` & `Dockerfile`:
1. Push folder `tumble-rush-3d` ke repositori GitHub Anda.
2. Buka [render.com](https://render.com) → **New +** → **Blueprint** → pilih repo Anda.
3. Render otomatis membaca `render.yaml` (`npm install && npm run build` lalu `npm start`) dan memberi URL permanen seperti `https://tumble-rush-3d.onrender.com` lengkap dengan HTTPS + WebSocket Socket.IO!

## Opsi 3: Deploy via Docker / Railway / Fly.io

Cukup deploy menggunakan `Dockerfile` bawaan (otomatis mendengarkan `process.env.PORT` atau `3001`).
