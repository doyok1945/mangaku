export const siteConfig = {
  name: "MANGAKU",
  tagline: "Ruang baca komik digital",
  description:
    "Baca manga, manhwa, manhua, dan komik digital dalam satu perpustakaan yang rapi, cepat, dan nyaman.",
  locale: "id-ID",
  navigation: [
    { href: "/", label: "Beranda" },
    { href: "/explore", label: "Jelajahi" },
    { href: "/library", label: "Perpustakaan" },
    { href: "/history", label: "Riwayat" },
  ],
} as const;

export const mangaTypeLabels = {
  manga: "Manga",
  manhwa: "Manhwa",
  manhua: "Manhua",
  comic: "Komik",
} as const;

export const mangaStatusLabels = {
  ongoing: "Ongoing",
  completed: "Tamat",
  hiatus: "Hiatus",
  cancelled: "Dihentikan",
} as const;

export const libraryStatusLabels = {
  reading: "Sedang dibaca",
  completed: "Selesai",
  plan_to_read: "Ingin dibaca",
  on_hold: "Ditunda",
} as const;

export const reportStatusLabels = {
  open: "Terbuka",
  reviewed: "Ditinjau",
  dismissed: "Ditolak",
} as const;
