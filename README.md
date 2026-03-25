# 🍥 Shinigami Comic API

> **Unofficial REST API** untuk komik dari [c.shinigami.asia](https://c.shinigami.asia).  
> Menggunakan internal API `api.shngm.io` — **tidak scraping HTML**, lebih cepat & stabil.

---

## 📋 Semua Endpoint

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/` | Info & dokumentasi API |
| GET | `/terbaru` | Komik terbaru update |
| GET | `/rekomendasi` | Komik rekomendasi |
| GET | `/populer` | Komik populer/trending |
| GET | `/search` | Cari & filter komik |
| GET | `/komik/:uuid` | Detail komik |
| GET | `/komik/:uuid/chapters` | Daftar chapter komik |
| GET | `/komik/:uuid/notice` | Pengumuman komik |
| GET | `/chapter/:chapterId` | Gambar-gambar dalam chapter |
| GET | `/genre` | Daftar semua genre |
| GET | `/format` | Daftar format (manhwa, manga, dll) |
| GET | `/type` | Daftar tipe komik |
| GET | `/author` | Cari author |
| GET | `/artist` | Cari artist |
| GET | `/health` | Status server & cache |
| DELETE | `/cache` | Kosongkan cache |

---

## 🚀 Quick Start

```bash
git clone https://github.com/USERNAME/shinigami-comic-api.git
cd shinigami-comic-api
npm install
npm start          # production
npm run dev        # development (auto-reload)
```

Server berjalan di `http://localhost:3000`

---

## 📡 Dokumentasi Endpoint

### `GET /terbaru`
Komik terbaru berdasarkan update.

| Query | Default | Keterangan |
|-------|---------|------------|
| `page` | `1` | Halaman |
| `page_size` | `24` | Jumlah item (max 48) |

```
GET /terbaru?page=1&page_size=24
```

---

### `GET /rekomendasi`
Komik yang direkomendasikan.

| Query | Default | Keterangan |
|-------|---------|------------|
| `format` | `manhwa` | Format: manhwa, manga, manhua |
| `page` | `1` | Halaman |
| `page_size` | `10` | Jumlah item |

```
GET /rekomendasi?format=manhwa&page=1
```

---

### `GET /populer`
Komik populer/trending.

| Query | Default | Keterangan |
|-------|---------|------------|
| `filter` | `daily` | `daily` \| `weekly` \| `monthly` |
| `page` | `1` | Halaman |
| `page_size` | `10` | Jumlah item |

```
GET /populer?filter=weekly&page=1
```

---

### `GET /search`
Cari dan filter komik.

| Query | Default | Keterangan |
|-------|---------|------------|
| `q` | `` | Keyword pencarian |
| `format` | `` | manhwa / manga / manhua |
| `type` | `` | Tipe komik |
| `status` | `` | ongoing / completed |
| `genre` | `` | Slug genre, pisah koma: `action,romance` |
| `genre_include_mode` | `or` | `or` \| `and` |
| `sort` | `latest` | Field sort |
| `sort_order` | `desc` | `asc` \| `desc` |
| `page` | `1` | Halaman |
| `page_size` | `24` | Jumlah item |

```
GET /search?q=solo+leveling
GET /search?format=manhwa&genre=action,fantasy&sort=latest
GET /search?status=completed&sort_order=asc
```

---

### `GET /komik/:uuid`
Detail komik. UUID didapat dari hasil `/terbaru`, `/search`, dll.

```
GET /komik/05bbcbc4-56a6-47e6-ac36-1d482339a322
```

**Contoh respons:**
```json
{
  "status": "success",
  "data": {
    "id": "05bbcbc4-56a6-47e6-ac36-1d482339a322",
    "title": "Solo Leveling",
    "slug": "solo-leveling",
    "cover": "https://...",
    "status": "Completed",
    "type": "project",
    "format": "manhwa",
    "released": "2018",
    "rating": "9.5",
    "description": "...",
    "author": "Chugong",
    "artist": "DUBU",
    "genres": ["Action", "Fantasy", "Adventure"],
    "totalChapters": 179
  }
}
```

---

### `GET /komik/:uuid/chapters`
Daftar chapter suatu komik.

| Query | Default | Keterangan |
|-------|---------|------------|
| `page` | `1` | Halaman |
| `page_size` | `24` | Jumlah item |
| `sort_order` | `desc` | `asc` \| `desc` |

```
GET /komik/05bbcbc4-56a6-47e6-ac36-1d482339a322/chapters?page=1&sort_order=desc
```

**Contoh respons:**
```json
{
  "status": "success",
  "mangaId": "05bbcbc4-...",
  "page": 1,
  "hasNext": true,
  "total": 179,
  "data": [
    {
      "id": "chapter-uuid-here",
      "title": "Chapter 179",
      "chapterNumber": 179,
      "date": "2021-12-29",
      "href": "https://c.shinigami.asia/manga/solo-leveling/chapter-179/"
    }
  ]
}
```

---

### `GET /chapter/:chapterId`
Gambar-gambar dalam satu chapter. `chapterId` adalah UUID chapter dari `/komik/:uuid/chapters`.

```
GET /chapter/chapter-uuid-here
```

**Contoh respons:**
```json
{
  "status": "success",
  "data": {
    "id": "chapter-uuid-here",
    "title": "Chapter 179",
    "chapterNumber": 179,
    "prevChapterId": "prev-uuid",
    "nextChapterId": null,
    "totalImages": 52,
    "images": [
      "https://cdn.shinigami.asia/solo-leveling/ch179/001.jpg",
      "https://cdn.shinigami.asia/solo-leveling/ch179/002.jpg"
    ]
  }
}
```

---

### `GET /komik/:uuid/notice`
Pengumuman terkait komik.

```
GET /komik/05bbcbc4-56a6-47e6-ac36-1d482339a322/notice
```

---

### `GET /genre`
Daftar semua genre yang tersedia.

```
GET /genre
```

---

### `GET /format`
Daftar format (manhwa, manga, manhua, dll).

```
GET /format
```

---

### `GET /type`
Daftar tipe komik.

```
GET /type
```

---

### `GET /author?q=oda`
Cari author berdasarkan nama.

```
GET /author?q=oda
GET /author       ← semua author
```

---

### `GET /artist?q=`
Cari artist berdasarkan nama.

```
GET /artist?q=dubu
```

---

### `GET /health`
Status server dan statistik cache.

---

## 🔄 Alur Penggunaan Umum

```
1. Cari / browse komik
   GET /terbaru                    → dapat list komik beserta UUID
   GET /search?q=solo+leveling     → dapat UUID komik

2. Ambil detail + list chapter
   GET /komik/{uuid}               → info lengkap komik
   GET /komik/{uuid}/chapters      → dapat list chapter + chapter UUID

3. Baca chapter
   GET /chapter/{chapterUUID}      → dapat array URL gambar
```

---

## 🌐 Deploy

### Vercel (Gratis)
```bash
npm i -g vercel
vercel
```

### Railway
Push ke GitHub → [railway.app](https://railway.app) → New Project → Deploy from GitHub

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

---

## ⚙️ Environment Variables

| Variabel | Default |
|----------|---------|
| `PORT` | `3000` |

---

## 📦 Teknologi

- **Express.js** — Web framework
- **Axios** — HTTP client (proxy ke `api.shngm.io`)
- **node-cache** — In-memory caching

**Cache TTL:**

| Tipe | TTL |
|------|-----|
| Terbaru / Rekomendasi | 5 menit |
| Populer | 15 menit |
| Detail / Chapters | 30 menit |
| Chapter Images | 1 jam |
| Genre / Format / Type | 1 jam |

---

## ⚠️ Disclaimer

API ini bersifat tidak resmi dan hanya untuk tujuan edukasi.  
Seluruh konten adalah milik [c.shinigami.asia](https://c.shinigami.asia).

---

## 📄 Lisensi

MIT
