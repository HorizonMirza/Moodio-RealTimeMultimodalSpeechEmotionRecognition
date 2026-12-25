# Deploy Moodio di VPS Awan

Frontend produksi tetap berada di [Vercel](https://moodio-cs.vercel.app/app).
VPS Awan menjalankan inferensi CPU di jaringan internal container. Gateway Moodio
meneruskan health check dan streaming audio ke model. Tailscale Funnel memberi
gateway alamat HTTPS dan WSS publik untuk VPS yang memakai NAT.

## Bangun dan jalankan backend

Konfigurasi ini dipakai pada Awan Sedang dengan Ubuntu 24.04, 2 vCPU, dan RAM 4 GB.
Siapkan Docker Engine dan daftarkan VPS ke akun Tailscale yang mengizinkan Funnel.
Jalankan perintah berikut di root checkout Git pada VPS.

```bash
git archive HEAD backend config inference src deploy/awan LICENSE |
  docker build -f deploy/awan/Dockerfile -t moodio-backend:awan -
docker run -d --name moodio-backend-warm --restart unless-stopped \
  --publish 127.0.0.1:18808:7860 \
  --log-opt max-size=10m --log-opt max-file=3 \
  moodio-backend:awan
```

Build mengunduh bobot model dan memasukkannya ke image, termasuk Whisper
`base` multibahasa. Pilihan EN atau ID pada dashboard menentukan bahasa
transkripsi mikrofon. Saat container mulai, backend memproses satu cuplikan suara sintetis
sebelum menandai model siap. Periksa log dan tunggu health check mengembalikan
`"model_loaded": true`.

```bash
docker logs --tail 40 moodio-backend-warm
curl -fsS http://127.0.0.1:18808/api/health
sudo tailscale funnel --bg http://127.0.0.1:18808
```

Setiap rilis juga menerbitkan image yang sama di GitHub Packages. Untuk
memakainya tanpa build di VPS, unduh image lalu ganti nama image pada perintah
`docker run` di atas.

```bash
docker pull ghcr.io/horizonmirza/moodio-backend:latest
```

Untuk menguji versi baru ketika backend produksi sudah aktif, gunakan nama
container dan port loopback terpisah. Pindahkan koneksi publik setelah versi
kandidat lulus pengujian.

## Hubungkan frontend Vercel

Gunakan alamat HTTPS yang ditampilkan oleh `tailscale funnel status` sebagai
`VITE_BACKEND_URL` untuk environment Production di Vercel. Endpoint produksi
Awan saat ini adalah `https://moodio-backend.tail742318.ts.net`.

Sebelum mengalihkan domain produksi, periksa `/api/health` dari internet dan
uji `/ws/stream` menggunakan origin `https://moodio-cs.vercel.app`. Pastikan
mode **Interval** menghasilkan transkrip serta label emosi, dan mode
**Sentence** mencatat kalimat setelah jeda bicara. Setelah membuat deployment
frontend dengan URL baru dan mengalihkan domain, ulangi kedua uji tersebut dari
`/app`.

Jika domain dashboard berubah, set `MOODIO_PUBLIC_DASHBOARD_ORIGIN` pada
container ke origin dashboard yang baru sebelum deployment frontend.
