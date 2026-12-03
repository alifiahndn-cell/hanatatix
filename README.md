# Hanatatix (demo statis)

Versi demo halaman pelanggan untuk GitHub Pages. Semua event dan data bersifat fiktif.
Login, checkout, dan pembayaran hanya simulasi yang tersimpan di browser pengunjung.

## Coba di komputer
Buka folder ini di VS Code, klik kanan `index.html`, pilih "Open with Live Server".

## Foto
- Foto event: isi objek `IMAGES` di bagian atas `assets/app.js` dengan foto milik sendiri.
- Foto latar hero (opsional): taruh di `assets/hero/bg.jpg`.
- Jangan memakai poster atau foto artis asli di situs publik.

## Terbitkan di GitHub Pages
git init
git add .
git commit -m "Hanatatix demo statis"
git branch -M main
git remote add origin https://github.com/USERNAME/hanatatix.git
git push -u origin main

Lalu: Settings > Pages > Deploy from a branch > main / (root).
