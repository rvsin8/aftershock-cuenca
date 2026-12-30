# Aftershock · Cuenca

**Bajo la lluvia · 3.0.0-lluvia.1 preview** · A first-person earthquake escape set in Cuenca, Ecuador. Start inside Catedral Nueva, cross the rooftops of Santa Ana or ride two ziplines above the flower market. Explore the streets before the quake in photography mode. Available in English and Ecuadorian Spanish.

## Play offline

[Download the standalone game](https://github.com/rvsin8/aftershock-cuenca/raw/refs/heads/main/Aftershock-Demo.html) (30.4 MB). Open the saved HTML in a desktop browser with WebGL 2 and hardware acceleration. The file includes the engine, art and music. Progress stays in the browser.

Press **H** or select the eye icon on the title screen to watch the storm from the balcony. Move the pointer to look around. Press **H** again or click to return. On slower devices, the title screen may show a still until you open the scene.

![The opening balcony scene overlooking the illuminated domes of Catedral Nueva in the rain](art/lluvia.jpg)

Rainy nights are on by default for all three escapes. Turn off **Settings → Play → Rainy nights** to restore each route’s original lighting. Explore and Gallery have their own time controls. The preview keeps its saves separate from version 3.0.0.

Start with **Cathedral escape** on **Guided**. Hold **W** to run. Press **Space** when the prompt turns gold to jump, then press it again to pull up or release. Guided grabs automatically. On Standard, press **E** in the air to grab. Use **A/D** to dodge, **C** to slide and **Esc** to pause.

| Escape | Distance | Obstacles |
| --- | ---: | ---: |
| Cathedral escape | 177 m | 10 |
| Above Santa Ana | 303 m | 16 |
| Flight over Las Flores | 477 m | 20 |

## Build and test

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run build
npm test
```

The build writes `Aftershock-Demo.html`. Run `sha256sum -c release.sha256` to verify the game and `sha256sum -c MANIFEST.sha256` to verify the source files. The original preview used Node.js 24.22.3 and npm 11.19.1 on Linux. The current standalone was rebuilt and tested with the same locked packages on macOS arm64 using Node.js 22.23.4 and npm 10.9.9. See [release parity record](docs/ROUTE-PROFILE-VISUAL-REVIEW-DEC29.md). On macOS use `shasum -a 256 -c` in place of `sha256sum -c`.

## Credits and scope

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [asset credits and geographic sources](THIRD_PARTY_NOTICES.md) and [dependency licenses](licenses/).

The game models part of the historic center at meter scale. The opening balcony view is a stylized composition. Interiors, quake damage and escape routes are fictional. Follow local authorities in a real emergency.
