# Moodio lokal dengan GPU NVIDIA

Mode ini menjalankan dashboard dan model pada komputer Windows yang sama. Audio dikirim ke backend melalui loopback di `127.0.0.1`. Model menggunakan Whisper base multibahasa dan checkpoint emosi Moodio dari repository.

## Pemasangan

1. Siapkan GPU NVIDIA dengan driver yang mendukung CUDA 12.4 dan Node.js. Jika `uv` belum tersedia, siapkan Python dengan `pip` untuk memasang `uv` di folder proyek. [Persyaratan driver NVIDIA](https://docs.nvidia.com/cuda/archive/12.4.0/cuda-toolkit-release-notes/index.html)
2. Jalankan perintah berikut di PowerShell dari folder utama repository.

   ```powershell
   .\deploy\local-gpu\Setup.ps1
   ```

3. Buka `Buka Moodio GPU Lokal.cmd`. Tunggu pemanasan model selesai, lalu pilih **Interval** atau **Sentence** dan klik **Start Mic** di [dashboard lokal](http://127.0.0.1:8766/app).

Pemasangan pertama mengunduh PyTorch CUDA dan bobot model. Lingkungan Python, cache model, dashboard hasil build, dan log disimpan di `.moodio-runtime/local-gpu/`. Jalankan kembali skrip pemasangan setelah memperbarui kode frontend atau dependensi.

Versi publik tetap dapat dibuka melalui [dashboard Moodio di Vercel](https://moodio-cs.vercel.app/app).
