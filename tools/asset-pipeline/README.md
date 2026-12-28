# Tumble Rush 3D — Local 3D Asset Pipeline

Script `generate_character_assets.py` menjalankan Blender secara *headless* (tanpa GUI) untuk membuat dan mengekspor:
- Model karakter utama (`base_character.glb`) lengkap dengan *sockets* (`head_socket`, `face_socket`, `back_socket`) dan material dinamis (`mat_body`, `mat_accent`, `mat_skin`).
- Seluruh aksesoris kepala, wajah, dan punggung (`.glb`) ke `client/public/assets/models/`.
- *Thumbnail* ikon transparan 128×128 px (`.png`) ke `client/public/assets/icons/` untuk menu Wardrobe.

## Cara Menjalankan

1. Pastikan **Blender** sudah terinstal:
   ```powershell
   blender --version
   ```
   Jika belum terinstal di Windows:
   ```powershell
   winget install BlenderFoundation.Blender
   ```
2. Jalankan pipeline dari root proyek:
   ```powershell
   npm run build-assets
   ```
3. Game akan otomatis mendeteksi dan memuat file `.glb` melalui `AssetManager.ts` (atau memakai *fallback* prosedural jika file `.glb` belum ada).
