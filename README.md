# Aftershock · Cuenca

**Demo 3.0.0** · A first-person earthquake escape set in Cuenca, Ecuador. Start inside Catedral Nueva, cross the rooftops of Santa Ana or ride two ziplines above the flower market. Explore the streets before the quake in photography mode. Available in English and Ecuadorian Spanish.

## Play offline

[Download the standalone game](https://github.com/rvsin8/aftershock-cuenca/raw/refs/heads/main/Aftershock-Demo.html) (23.8 MB). Open the saved HTML in a desktop browser with WebGL 2 and hardware acceleration. The file includes the engine, art and music. Progress stays in the browser.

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

The build writes `Aftershock-Demo.html`. Run `sha256sum -c release.sha256` to verify the game and `sha256sum -c MANIFEST.sha256` to verify the source files. The release used Node.js 24.22.3 and npm 11.19.1 on Linux.

## Credits and scope

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [asset credits and geographic sources](THIRD_PARTY_NOTICES.md) and [dependency licenses](licenses/).

The game models part of the historic center at meter scale. Interiors, quake damage and escape routes are fictional. Follow local authorities in a real emergency.
