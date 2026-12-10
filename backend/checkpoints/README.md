# Moodio Model Checkpoints

Letakkan file checkpoint hasil training model V2 IEMOCAP (4 emosi: `angry`, `happy`, `sad`, `neutral`) ke dalam folder ini, misalnya:

```
backend/checkpoints/best_multimodal_ser.pth
```

Backend akan otomatis mendeteksi file `.pth` di folder ini saat dijalankan (atau Anda bisa mengatur environment variable `MOODIO_CHECKPOINT_PATH` ke lokasi file `.pth` di komputer Anda).

> File `.pth` di folder ini otomatis di-ignore oleh Git agar tidak ikut ter-push ke GitHub.
