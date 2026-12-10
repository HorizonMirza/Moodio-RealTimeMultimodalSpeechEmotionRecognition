export const EMOTION_KEYS = ['Happy', 'Sad', 'Angry', 'Neutral'];

export const LIVE_SIMULATION_SCRIPT = [
  {
    speaker: 'AGENT',
    emotion: 'Neutral',
    confidence: 0.79,
    probabilities: { Happy: 12, Sad: 4, Angry: 5, Neutral: 79 },
    text: 'Halo, selamat pagi dengan layanan pelanggan Moodio. Ada yang bisa kami bantu hari ini?',
  },
  {
    speaker: 'USER',
    emotion: 'Happy',
    confidence: 0.82,
    probabilities: { Happy: 82, Sad: 3, Angry: 2, Neutral: 13 },
    text: 'Pagi! Paket saya sudah sampai lebih cepat dari jadwal, thank you so much for the fast update!',
  },
  {
    speaker: 'USER',
    emotion: 'Happy',
    confidence: 0.86,
    probabilities: { Happy: 86, Sad: 2, Angry: 2, Neutral: 10 },
    text: 'Pelayanannya ramah sekali, saya sangat puas dengan konfirmasi otomatisnya.',
  },
  {
    speaker: 'AGENT',
    emotion: 'Neutral',
    confidence: 0.84,
    probabilities: { Happy: 11, Sad: 2, Angry: 3, Neutral: 84 },
    text: 'Baik, terima kasih kembali. Apakah ada kendala terkait tagihan bulan ini?',
  },
  {
    speaker: 'USER',
    emotion: 'Sad',
    confidence: 0.76,
    probabilities: { Happy: 4, Sad: 76, Angry: 6, Neutral: 14 },
    text: 'Sebenarnya saya agak kecewa sih, voucher diskon member saya kemarin gagal terpakai saat checkout.',
  },
  {
    speaker: 'USER',
    emotion: 'Angry',
    confidence: 0.91,
    probabilities: { Happy: 1, Sad: 3, Angry: 91, Neutral: 5 },
    text: 'Sudah tiga kali saya hubungi tapi refund belum juga masuk! Tolong segera diselesaikan hari ini!',
  },
  {
    speaker: 'AGENT',
    emotion: 'Neutral',
    confidence: 0.88,
    probabilities: { Happy: 6, Sad: 4, Angry: 2, Neutral: 88 },
    text: 'Mohon maaf atas ketidaknyamanannya. Saya eskalasi tiket #ID-9042 prioritas tinggi sekarang juga.',
  },
  {
    speaker: 'USER',
    emotion: 'Happy',
    confidence: 0.85,
    probabilities: { Happy: 85, Sad: 2, Angry: 3, Neutral: 10 },
    text: 'Oke terima kasih banyak sudah langsung diproses, I really appreciate the quick resolution.',
  },
];

export const OFFLINE_BATCH_SEGMENTS = [
  {
    time: '00:00:03',
    source: 'FILE',
    emotion: 'Neutral',
    confidence: 0.83,
    probabilities: { Happy: 9, Sad: 4, Angry: 4, Neutral: 83 },
    text: 'Selamat siang, terima kasih telah menghubungi pusat bantuan pelanggan.',
  },
  {
    time: '00:00:09',
    source: 'FILE',
    emotion: 'Neutral',
    confidence: 0.78,
    probabilities: { Happy: 12, Sad: 5, Angry: 5, Neutral: 78 },
    text: 'Baik, saya konfirmasi ulang nomor pesanan #ID-9042 untuk pengiriman hari ini.',
  },
  {
    time: '00:00:15',
    source: 'FILE',
    emotion: 'Sad',
    confidence: 0.77,
    probabilities: { Happy: 3, Sad: 77, Angry: 8, Neutral: 12 },
    text: 'Saya sudah menunggu sejak kemarin sore namun kurir belum memberikan kabar.',
  },
  {
    time: '00:00:21',
    source: 'FILE',
    emotion: 'Angry',
    confidence: 0.89,
    probabilities: { Happy: 2, Sad: 4, Angry: 89, Neutral: 5 },
    text: 'Ini sangat menghambat pekerjaan saya, kenapa status resi tidak berubah sama sekali?',
  },
  {
    time: '00:00:27',
    source: 'FILE',
    emotion: 'Neutral',
    confidence: 0.85,
    probabilities: { Happy: 7, Sad: 4, Angry: 4, Neutral: 85 },
    text: 'Kami sudah menghubungi hub ekspedisi dan paket dijadwalkan tiba dalam dua jam.',
  },
  {
    time: '00:00:33',
    source: 'FILE',
    emotion: 'Happy',
    confidence: 0.88,
    probabilities: { Happy: 88, Sad: 2, Angry: 2, Neutral: 8 },
    text: 'Oke, terima kasih banyak atas bantuannya ya! Glad to hear it is on the way.',
  },
];

export const AUDIO_DEVICES = [
  'Default — Studio USB Microphone (48kHz / 24-bit)',
  'Built-in Array Microphone (16kHz)',
  'Virtual Loopback Audio Channel 1',
];

export const DEFAULT_SAMPLE_FILE = {
  name: 'customer_call_04.wav',
  sizeLabel: '4.2 MB',
  sampleRate: '16kHz',
  channels: 'MONO',
};
