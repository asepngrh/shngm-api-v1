const express = require("express");
const router = express.Router();
const api = require("./scrapers/shinigami");
const { cacheMiddleware, clearCache, cacheStats } = require("./middleware/cache");

// Wrap async handler agar error otomatis ditangkap
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((err) => {
    console.error(`[ERROR] ${req.method} ${req.path} →`, err.message);
    res.status(500).json({
      status: "error",
      message: err.message || "Internal Server Error",
    });
  });

// ─── Info ─────────────────────────────────────────────────────────────────────

router.get("/info", (req, res) => {
  res.json({
    status: "success",
    name: "🍥 Shinigami Comic API",
    version: "2.0.0",
    source: "https://c.shinigami.asia",
    powered_by: "api.shngm.io",
    endpoints: {
      terbaru:       "GET /terbaru?page=1&page_size=24",
      rekomendasi:   "GET /rekomendasi?format=manhwa&page=1",
      populer:       "GET /populer?filter=daily|weekly|monthly&page=1",
      search:        "GET /search?q=keyword&format=&type=&status=&genre=&sort=latest&sort_order=desc",
      komikDetail:   "GET /komik/:uuid",
      chapterList:   "GET /komik/:uuid/chapters?page=1&page_size=24&sort_order=desc",
      chapterImages: "GET /chapter/:chapterId",
      notice:        "GET /komik/:uuid/notice",
      genre:         "GET /genre",
      format:        "GET /format",
      type:          "GET /type",
      author:        "GET /author?q=",
      artist:        "GET /artist?q=",
      health:        "GET /health",
    },
  });
});

// ─── Health ───────────────────────────────────────────────────────────────────

router.get("/health", (req, res) => {
  res.json({
    status: "success",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    cache: cacheStats(),
  });
});

router.delete("/cache", (req, res) => {
  clearCache();
  res.json({ status: "success", message: "Cache berhasil dikosongkan." });
});

// ─── Manga List ───────────────────────────────────────────────────────────────

/**
 * GET /terbaru?page=1&page_size=24
 * Komik terbaru update
 */
router.get(
  "/terbaru",
  cacheMiddleware("terbaru", (req) => `terbaru:${req.query.page || 1}:${req.query.page_size || 24}`),
  wrap(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const pageSize = Math.min(48, parseInt(req.query.page_size) || 24);
    res.json(await api.getTerbaru(page, pageSize));
  })
);

/**
 * GET /rekomendasi?format=manhwa&page=1&page_size=10
 * Komik yang direkomendasikan
 */
router.get(
  "/rekomendasi",
  cacheMiddleware("terbaru", (req) => `rekomendasi:${req.query.format || "manhwa"}:${req.query.page || 1}`),
  wrap(async (req, res) => {
    const { format = "manhwa", page = 1, page_size = 10 } = req.query;
    res.json(await api.getRekomendasi(format, parseInt(page), parseInt(page_size)));
  })
);

/**
 * GET /populer?filter=daily&page=1&page_size=10
 * Komik populer/trending
 * filter: daily | weekly | monthly
 */
router.get(
  "/populer",
  cacheMiddleware("populer", (req) => `populer:${req.query.filter || "daily"}:${req.query.page || 1}`),
  wrap(async (req, res) => {
    const { filter = "daily", page = 1, page_size = 10 } = req.query;
    const validFilters = ["daily", "weekly", "monthly"];
    if (!validFilters.includes(filter)) {
      return res.status(400).json({
        status: "error",
        message: `Filter tidak valid. Gunakan: ${validFilters.join(", ")}`,
      });
    }
    res.json(await api.getPopuler(filter, parseInt(page), parseInt(page_size)));
  })
);

/**
 * GET /search?q=&format=&type=&status=&genre=action,romance&sort=latest&sort_order=desc
 * Cari & filter komik
 */
router.get(
  "/search",
  wrap(async (req, res) => {
    const {
      q = "",
      page = 1,
      page_size = 24,
      format = "",
      type = "",
      status = "",
      genre = "",
      genre_include_mode = "or",
      genre_exclude_mode = "or",
      sort = "latest",
      sort_order = "desc",
    } = req.query;

    res.json(
      await api.search({
        q,
        page: parseInt(page),
        pageSize: parseInt(page_size),
        format,
        type,
        status,
        genre: genre ? genre.split(",").map((g) => g.trim()) : [],
        genreIncludeMode: genre_include_mode,
        genreExcludeMode: genre_exclude_mode,
        sort,
        sortOrder: sort_order,
      })
    );
  })
);

// ─── Manga Detail ─────────────────────────────────────────────────────────────

/**
 * GET /komik/:uuid
 * Detail komik berdasarkan UUID
 */
router.get(
  "/komik/:uuid",
  cacheMiddleware("detail", (req) => `detail:${req.params.uuid}`),
  wrap(async (req, res) => {
    res.json(await api.getDetail(req.params.uuid));
  })
);

/**
 * GET /komik/:uuid/chapters?page=1&page_size=24&sort_order=desc
 * Daftar chapter suatu komik
 */
router.get(
  "/komik/:uuid/chapters",
  cacheMiddleware("detail", (req) => `chapters:${req.params.uuid}:${req.query.page || 1}:${req.query.sort_order || "desc"}`),
  wrap(async (req, res) => {
    const { uuid } = req.params;
    const { page = 1, page_size = 24, sort_order = "desc" } = req.query;
    res.json(await api.getChapterList(uuid, parseInt(page), parseInt(page_size), sort_order));
  })
);

/**
 * GET /komik/:uuid/notice
 * Pengumuman/notice untuk komik
 */
router.get(
  "/komik/:uuid/notice",
  cacheMiddleware("detail", (req) => `notice:${req.params.uuid}`),
  wrap(async (req, res) => {
    const { page = 1, page_size = 3 } = req.query;
    res.json(await api.getNotice(req.params.uuid, parseInt(page), parseInt(page_size)));
  })
);

// ─── Chapter Images ───────────────────────────────────────────────────────────

/**
 * GET /chapter/:chapterId
 * Gambar-gambar dalam chapter (pakai chapter UUID/ID)
 */
router.get(
  "/chapter/:chapterId",
  cacheMiddleware("chapter", (req) => `chapter:${req.params.chapterId}`),
  wrap(async (req, res) => {
    res.json(await api.getChapterImages(req.params.chapterId));
  })
);

// ─── Metadata ─────────────────────────────────────────────────────────────────

/**
 * GET /genre
 * Daftar semua genre
 */
router.get(
  "/genre",
  cacheMiddleware("genre", () => "genre"),
  wrap(async (req, res) => {
    res.json(await api.getGenres());
  })
);

/**
 * GET /format?page=1
 * Daftar format (manga, manhwa, manhua, dll)
 */
router.get(
  "/format",
  cacheMiddleware("genre", (req) => `format:${req.query.page || 1}`),
  wrap(async (req, res) => {
    res.json(await api.getFormats(parseInt(req.query.page) || 1));
  })
);

/**
 * GET /type?page=1
 * Daftar tipe komik
 */
router.get(
  "/type",
  cacheMiddleware("genre", (req) => `type:${req.query.page || 1}`),
  wrap(async (req, res) => {
    res.json(await api.getTypes(parseInt(req.query.page) || 1));
  })
);

/**
 * GET /author?q=oda
 * Cari author
 */
router.get(
  "/author",
  wrap(async (req, res) => {
    res.json(await api.getAuthors(req.query.q || ""));
  })
);

/**
 * GET /artist?q=
 * Cari artist
 */
router.get(
  "/artist",
  wrap(async (req, res) => {
    res.json(await api.getArtists(req.query.q || ""));
  })
);

// ─── 404 ─────────────────────────────────────────────────────────────────────

router.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: `Endpoint '${req.path}' tidak ditemukan.`,
    hint: "Lihat dokumentasi di GET /",
  });
});

module.exports = router;
