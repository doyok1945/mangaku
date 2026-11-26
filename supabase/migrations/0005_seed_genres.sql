-- Taxonomy only. No fictional manga, chapters, or users are seeded.

insert into public.genres (name, slug)
values
  ('Action', 'action'),
  ('Adventure', 'adventure'),
  ('Comedy', 'comedy'),
  ('Drama', 'drama'),
  ('Fantasy', 'fantasy'),
  ('Historical', 'historical'),
  ('Horror', 'horror'),
  ('Isekai', 'isekai'),
  ('Josei', 'josei'),
  ('Martial Arts', 'martial-arts'),
  ('Mecha', 'mecha'),
  ('Mystery', 'mystery'),
  ('Psychological', 'psychological'),
  ('Romance', 'romance'),
  ('School Life', 'school-life'),
  ('Sci-Fi', 'sci-fi'),
  ('Seinen', 'seinen'),
  ('Shoujo', 'shoujo'),
  ('Shounen', 'shounen'),
  ('Slice of Life', 'slice-of-life'),
  ('Sports', 'sports'),
  ('Supernatural', 'supernatural'),
  ('Thriller', 'thriller')
on conflict (slug) do nothing;
