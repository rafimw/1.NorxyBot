# Indeks manual NORXY

NORXY memakai retrieval augmented generation (RAG): teks manual diekstrak satu kali, diubah menjadi embedding melalui Ollama, lalu potongan yang relevan dicari untuk setiap pertanyaan. PDF asli tetap berada di folder sumber; indeks lokal tersimpan di `Backend/data/manual-index.json` dan tidak masuk Git.

## Persiapan pertama kali

Pastikan Ollama berjalan dan model chat yang dipakai backend tersedia. Unduh model embedding multilingual:

```powershell
ollama pull embeddinggemma
```

`embeddinggemma` memerlukan Ollama versi 0.11.10 atau lebih baru.

Di PowerShell:

```powershell
cd D:\1.NorxyBot\Backend
npm ci
npm run index:manuals -- "D:\4. Manual Booklet\Manual Booklet"
```

Proses indexing membaca semua PDF dalam folder dan subfoldernya. File Word/audio dilewati. Perintah ini dapat dijalankan ulang setelah isi PDF berubah.

## Menjalankan backend

Setelah indexing selesai, mulai backend:

```powershell
npm start
```

Buka `http://localhost:3000/health`. Respons menampilkan jumlah `indexed_documents` dan `indexed_chunks`.

Untuk pertanyaan umum tentang jenis/fungsi model yang disebut secara eksplisit, backend memakai bukti kata kunci dari manual model tersebut agar model chat kecil tidak mengarang ringkasan produk.

## Batasan saat ini

Index mengambil teks yang bisa diekstrak dari PDF. Halaman yang hanya berisi gambar, diagram, atau scan tidak ikut terbaca; OCR dan pencarian berbasis gambar belum diaktifkan. Periksa manual secara visual jika jawaban bergantung pada label diagram atau tabel yang berasal dari gambar.
