# Frontend Moodio

Dashboard React untuk memantau emosi dan transkrip percakapan secara langsung.
Versi produksi berjalan di [moodio-cs.vercel.app](https://moodio-cs.vercel.app).

```bash
npm ci
npm run dev
```

Server pengembangan meneruskan `/api` dan `/ws` ke backend di `127.0.0.1:8008`.
Lihat [panduan backend](../backend/README.md) untuk menjalankannya.

`npm run build` menghasilkan file produksi di `dist/`. Isi `VITE_BACKEND_URL`
dengan alamat HTTPS backend jika frontend dan backend berada di domain berbeda.
Setiap push ke `main` membuat deployment produksi di Vercel.

| Folder | Isi |
| --- | --- |
| `src/pages` | Halaman Welcome, dashboard, dan 404 |
| `src/components` | Komponen tampilan |
| `src/context` | Status aplikasi dan sesi mikrofon |
| `src/utils` | Streaming audio, log transkrip, ekspor Excel, dan suara tombol |
| `src/i18n` | Teks Inggris dan Indonesia |
