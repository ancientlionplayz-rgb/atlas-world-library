# Atlas · World Library

Explore an interactive globe, open one of five collections or search the full library. Each item has its own shareable link. The website works without sign-in.

[Browse the library](https://ancientlionplayz-rgb.github.io/atlas-world-library/) · [Download finished editions](https://github.com/ancientlionplayz-rgb/atlas-world-library/releases/tag/editions-1)

## Running the site

Serve this directory with a static HTTP server. The compiled browser bundle is included. After editing the JavaScript, run `npm install` and `npm run build`. Catalog titles, notes, file sizes and SHA-256 hashes live in `catalog.json`. File previews run in an isolated frame or a native media player.

See [art credits](art/credits.txt) for imagery, fonts and software notices. Media rights remain with their respective owners.
## Direct website links

[All standalone addresses](website-links.txt) open one website at a time. The website share button copies the corresponding address. The immediate birthday editions and countdowns have different URLs.

The direct entry pages load only their own pinned file. They verify its SHA-256 digest, then render it in a sandboxed full-screen frame. The opening titles use locally served Instrument Serif and Manrope. Licenses are included in the fonts directory.

## Standalone videos

[Watch films and reels](https://ancientlionplayz-rgb.github.io/atlas-world-library/watch/) or [copy individual video links](video-links.txt). Each watch page loads a single release asset with inline playback and a download option. Rebuild with npm run build after changing the catalog.
