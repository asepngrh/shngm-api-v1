const axios = require("axios");

const BASE_API = "https://api.shngm.io";
const SITE_URL = "https://c.shinigami.asia";

const http = axios.create({
  baseURL: BASE_API,
  timeout: 15000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Referer": SITE_URL,
    "Origin": SITE_URL,
    "Accept": "application/json",
    "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8",
  },
});

async function get(path, params = {}, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await http.get(path, { params });
      return res.data;
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

function normalizeManga(item) {
  return {
    id: item.id || item.uuid || "",
    title: item.title || item.name || "",
    slug: item.slug || item.endpoint || "",
    cover: item.cover_image_url || item.thumbnail || item.cover || "",
    type: item.type || "",
    format: item.format || "",
    status: item.status || "",
    rating: item.rating || item.score || "",
    genres: item.genres?.map((g) => (typeof g === "string" ? g : g.name)) || [],
    latestChapter: item.latest_chapter?.title || item.latest_chapter?.chapter_number?.toString() || "",
    updatedAt: item.updated_at || item.date || "",
    href: `${SITE_URL}/manga/${item.slug || item.id}/`,
  };
}

function normalizeChapter(item) {
  return {
    id: item.id || item.uuid || "",
    title: item.title || `Chapter ${item.chapter_number}` || "",
    chapterNumber: item.chapter_number || "",
    slug: item.slug || "",
    date: item.created_at || item.updated_at || item.date || "",
    href: item.link || `${SITE_URL}/manga/${item.manga_slug || ""}/${item.slug || ""}/`,
  };
}

// ─── Exported Functions ───────────────────────────────────────────────────────

/**
 * GET /terbaru
 * Daftar komik terbaru update (type=project, is_update=true)
 * @param {number} page
 * @param {number} pageSize
 */
async function getTerbaru(page = 1, pageSize = 24) {
  const raw = await get("/v1/manga/list", {
    type: "project",
    page,
    page_size: pageSize,
    is_update: true,
    sort: "latest",
    sort_order: "desc",
  });

  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);
  return {
    status: "success",
    page: Number(page),
    pageSize: Number(pageSize),
    hasNext: raw.has_next ?? raw.next ?? (list.length >= pageSize),
    hasPrev: page > 1,
    total: raw.total || raw.count || list.length,
    data: list.map(normalizeManga),
  };
}

/**
 * GET /rekomendasi
 * Komik manhwa yang direkomendasikan
 * @param {string} format  - default "manhwa"
 * @param {number} page
 * @param {number} pageSize
 */
async function getRekomendasi(format = "manhwa", page = 1, pageSize = 10) {
  const raw = await get("/v1/manga/list", {
    format,
    page,
    page_size: pageSize,
    is_recommended: true,
    sort: "latest",
    sort_order: "desc",
  });

  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);
  return {
    status: "success",
    format,
    page: Number(page),
    hasNext: raw.has_next ?? (list.length >= pageSize),
    total: raw.total || raw.count || list.length,
    data: list.map(normalizeManga),
  };
}

/**
 * GET /populer
 * Komik populer/trending berdasarkan filter waktu
 * @param {"daily"|"weekly"|"monthly"} filter
 * @param {number} page
 * @param {number} pageSize
 */
async function getPopuler(filter = "daily", page = 1, pageSize = 10) {
  const raw = await get("/v1/manga/top", {
    filter,
    page,
    page_size: pageSize,
  });

  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);
  return {
    status: "success",
    filter,
    page: Number(page),
    hasNext: raw.has_next ?? (list.length >= pageSize),
    total: raw.total || raw.count || list.length,
    data: list.map(normalizeManga),
  };
}

/**
 * GET /search
 * Cari komik dengan berbagai filter
 * @param {Object} opts
 */
async function search({
  q = "",
  page = 1,
  pageSize = 24,
  genre = [],          // array genre slug
  genreIncludeMode = "or",
  genreExcludeMode = "or",
  format = "",
  type = "",
  status = "",
  sort = "latest",
  sortOrder = "desc",
} = {}) {
  const params = {
    page,
    page_size: pageSize,
    genre_include_mode: genreIncludeMode,
    genre_exclude_mode: genreExcludeMode,
    sort,
    sort_order: sortOrder,
  };

  if (q) params.q = q;
  if (format) params.format = format;
  if (type) params.type = type;
  if (status) params.status = status;
  if (genre.length) params.genre = genre.join(",");

  const raw = await get("/v1/manga/list", params);
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    query: { q, format, type, status, genre, sort, sortOrder },
    page: Number(page),
    hasNext: raw.has_next ?? (list.length >= pageSize),
    total: raw.total || raw.count || list.length,
    data: list.map(normalizeManga),
  };
}

/**
 * GET /komik/:uuid
 * Detail komik berdasarkan UUID
 * @param {string} uuid
 */
async function getDetail(uuid) {
  const raw = await get(`/v1/manga/detail/${uuid}`);
  const comic = raw.data || raw;

  return {
    status: "success",
    data: {
      id: comic.id || comic.uuid || uuid,
      title: comic.title || comic.name || "",
      slug: comic.slug || "",
      cover: comic.cover_image_url || comic.thumbnail || comic.cover || "",
      banner: comic.banner_image_url || "",
      status: comic.status || "",
      type: comic.type || "",
      format: comic.format || "",
      released: comic.released || comic.published || comic.year || "",
      rating: comic.rating || comic.score || "",
      description: comic.synopsis || comic.description || comic.summary || "",
      author: comic.author || (Array.isArray(comic.authors) ? comic.authors.map(a => a.name || a).join(", ") : ""),
      artist: comic.artist || (Array.isArray(comic.artists) ? comic.artists.map(a => a.name || a).join(", ") : ""),
      genres: comic.genres?.map((g) => (typeof g === "string" ? g : g.name)) || [],
      totalChapters: comic.chapter_count || 0,
    },
  };
}

/**
 * GET /komik/:uuid/chapters
 * Daftar chapter suatu komik
 * @param {string} uuid
 * @param {number} page
 * @param {number} pageSize
 * @param {"asc"|"desc"} sortOrder
 */
async function getChapterList(uuid, page = 1, pageSize = 24, sortOrder = "desc") {
  const raw = await get(`/v1/chapter/${uuid}/list`, {
    page,
    page_size: pageSize,
    sort_by: "chapter_number",
    sort_order: sortOrder,
  });

  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    mangaId: uuid,
    page: Number(page),
    pageSize: Number(pageSize),
    hasNext: raw.has_next ?? (list.length >= pageSize),
    total: raw.total || raw.count || list.length,
    data: list.map(normalizeChapter),
  };
}

/**
 * GET /komik/:uuid/chapter/:chapterId
 * Gambar-gambar dalam chapter (menggunakan chapter ID/UUID)
 * @param {string} chapterId
 */
async function getChapterImages(chapterId) {
  const raw = await get(`/v1/chapter/${chapterId}`);
  const ch = raw.data || raw.chapter || raw;

  const images =
    ch.images ||
    ch.pages ||
    ch.image_urls ||
    (Array.isArray(ch) ? ch : []);

  const normalizedImages = images
    .map((img) => (typeof img === "string" ? img : img.url || img.src || img.image_url || ""))
    .filter(Boolean);

  return {
    status: "success",
    data: {
      id: ch.id || chapterId,
      title: ch.title || `Chapter ${ch.chapter_number}` || "",
      chapterNumber: ch.chapter_number || "",
      mangaId: ch.manga_id || ch.manga_uuid || "",
      prevChapterId: ch.prev_chapter?.id || ch.prev_id || null,
      nextChapterId: ch.next_chapter?.id || ch.next_id || null,
      totalImages: normalizedImages.length,
      images: normalizedImages,
    },
  };
}

/**
 * GET /genre
 * Daftar semua genre
 */
async function getGenres() {
  const raw = await get("/v1/genre/list");
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    total: raw.total || list.length,
    data: list.map((g) => ({
      id: g.id || "",
      name: g.name || g.label || "",
      slug: g.slug || g.value || "",
    })),
  };
}

/**
 * GET /format
 * Daftar format (manga, manhwa, manhua, dll)
 */
async function getFormats(page = 1) {
  const raw = await get("/v1/format/list", { page });
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    total: raw.total || list.length,
    data: list,
  };
}

/**
 * GET /type
 * Daftar tipe komik
 */
async function getTypes(page = 1) {
  const raw = await get("/v1/type/list", { page });
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    total: raw.total || list.length,
    data: list,
  };
}

/**
 * GET /author
 * Cari author
 * @param {string} q - keyword pencarian
 */
async function getAuthors(q = "") {
  const raw = await get("/v1/author/list", { q });
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    total: raw.total || list.length,
    data: list,
  };
}

/**
 * GET /artist
 * Cari artist
 * @param {string} q - keyword pencarian
 */
async function getArtists(q = "") {
  const raw = await get("/v1/artist/list", { q });
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    total: raw.total || list.length,
    data: list,
  };
}

/**
 * GET /notice/:uuid
 * Pengumuman/notice untuk suatu komik
 * @param {string} uuid
 * @param {number} page
 * @param {number} pageSize
 */
async function getNotice(uuid, page = 1, pageSize = 3) {
  const raw = await get(`/v1/notice/${uuid}/list`, { page, page_size: pageSize });
  const list = raw.data || raw.results || (Array.isArray(raw) ? raw : []);

  return {
    status: "success",
    mangaId: uuid,
    total: raw.total || list.length,
    data: list,
  };
}

module.exports = {
  getTerbaru,
  getRekomendasi,
  getPopuler,
  search,
  getDetail,
  getChapterList,
  getChapterImages,
  getGenres,
  getFormats,
  getTypes,
  getAuthors,
  getArtists,
  getNotice,
};
