# Route surface profiles — visual review candidate, December 29, 2026

**Source base:** `6221f1c74f84c53ad8cb9c036362b3271a5c68cc`. This branch is a deliberately separate, source-only visual review. It does **not** replace the tracked standalone downloadable game on main.

## Visual intent

The source already contains authored lettering, distinct route photographs and the rainy balcony still. The existing exact Git screenshot `art/lluvia.jpg` shows a highly distinctive cathedral-centered, rainy urban composition; it is archival art, not a fresh current-play render. The route-choice screen names the three escapes, gives distance/obstacle/section counts and links to a plan map, but does not reveal their very different vertical character.

The new original visual signatures are drawn directly from the game simulation's existing ground functions. They show the relatively low cathedral route versus the rooftop route and two-stage Las Flores descent, using a common game-relative 0–30 m height scale. They do not depict real-world survey elevation, jump paths or zipline travel arcs. The existing gold and dark teal palette is retained. The actual rendered label in the menu is localized in readable HTML, not minuscule text in the SVG. On compact screens, the decorative profile is hidden to preserve the existing controls and route narrative.

![Exact isolated route SVGs: Cathedral, Above Santa Ana, Las Flores](visual/route-profiles-dec29.png)

Above: exact program-generated SVGs rendered by Inkscape, not a screenshot of the composed menu or game. SHA-256 `5b08f87b3a04f078c3b7cb48b5f013253e7d24a81b1473e28bf0fe451299ee3f`.

## Verification

- The exact route source blobs `path.js`, `roof-path.js`, `south-path.js` and `package-lock.json` were independently matched to the verified main tree. The pinned Three.js 0.170.0 tarball matched its lockfile SHA-512 integrity.
- 97 sample points for each route use the exact existing simulator ground functions. Sampled ranges: Cathedral 0–2.9 m over 177 m; Above Santa Ana 0.055–27.04 m over 303 m; Las Flores 0.09–27.04 m over 477 m. These are game-relative sampled values, not actual Cuenca elevations.
- `node --check screens.js`, `node test-route-profile.mjs` both exited 0. The source test verifies all 291 samples, distinct curves, bounds, both language labels and invalid inputs. It also reverses exactly the three screen presentation insertions to recover the **entire prior** screen SHA-256, plus the CSS suffix to recover the original stylesheet SHA-256. The route choices, input, saves, world, photographs, soundtrack, replay and simulation source remain unchanged.
- The source manifest contains the changed source and new test exact SHA-256 entries. The existing release checksum and `Aftershock-Demo.html` are untouched.

## Required release gate — intentionally not merged

The user-facing product is the tracked self-contained 30 MB `Aftershock-Demo.html` file. Merging source without regenerating and verifying that file would make the downloadable game stale. A bounded offline restoration attempt (`npm ci --offline --ignore-scripts --cache <existing local cache>`) returned ENOTCACHED for pinned esbuild 0.28.2, and the required Barlow font packages were not present in the existing cache. No full bundle was built, no soundtrack was downloaded/changed, and no new network dependency fetch or binary publication was attempted for the release.

Before normal main merge, restore the exact existing complete checkout and lockfile dependencies, run `npm ci`, `npm run build`, `npm test`, update/verify the release checksum, and render the standalone title/route-choice/drive. The local browser was unavailable; the original static balcony still and exact profile SVGs do not establish current rendered gameplay or a full-game 85 visual grade.
