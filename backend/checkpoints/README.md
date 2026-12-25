# Checkpoint model

`best_multimodal_ser.pth` adalah model V2 hasil pretraining IEMOCAP dengan empat
emosi: `angry`, `happy`, `sad`, dan `neutral`. File ini ikut disimpan di Git dan
dimuat otomatis saat backend dijalankan.

Untuk memakai model lain, isi `MOODIO_CHECKPOINT_PATH` dengan lokasi file `.pth`.
Checkpoint lain di folder ini diabaikan oleh Git.
