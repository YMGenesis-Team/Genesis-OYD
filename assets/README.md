# Шпаргалка по папкам и именам файлов

Кладите файлы в подпапки ниже и запускайте из корня `Genesis-OYD`:

```powershell
node scripts/sync-assets.mjs
```

- Обычный `.svg` — монохромная маска (красится в цвет темы / акцента).
- `*.color.svg` — SVG с сохранением оригинальных цветов.
- `.png` / `.webp` / `.jpg` и файлы в `covers/` и `brand/` — всегда в оригинальных цветах.

## Список файлов

- **covers/**: `liked-cover.{png,webp,jpg,svg}`
- **transport/**: `play`, `play-fill`, `pause`, `pause-fill`, `next`, `next-fill`, `prev`, `prev-fill`, `shuffle`, `shuffle-active`, `repeat`, `repeat-active`, `repeat-one`
- **player/**: `like`, `like-fill`, `dislike`, `dislike-fill`, `volume-mute`, `volume-low`, `volume-mid`, `volume-high`, `queue`, `lyrics`, `eq`, `devices`, `fullscreen`, `collapse`
- **nav/**: `wave`, `wave-fill`, `foryou`, `foryou-fill`, `collection`, `collection-fill`, `playlists`, `playlists-fill`, `favorites`, `favorites-fill`, `offline`, `offline-fill`, `local`, `local-fill`, `stats`, `stats-fill`, `settings`, `settings-fill`, `albums`, `albums-fill`, `bookmarks`, `bookmarks-fill`
- **brand/**: `logo.{svg,png,webp}`
- **ui/**: `search`, `more-vertical`, `more`, `pin`, `share`, `plus`, `close`, `check`, `edit`, `trash`, `refresh`, `back`, `chevron-right`, `chevron-left`, `chevron-down`, `chevron-up`, `explicit`, `downloaded` *(fallback: `nav/offline`)*, `user`, `disc`, `sidebar-toggle`
