# Nilgiri: The Blue Mountain Railway · V6

A single-player WebGL 2 railway journey through the Nilgiri hills of Tamil Nadu, made with TypeScript, Three.js, postprocessing and Vite. All visual assets ship locally. No backend, account or API key is required.

## Launch kit

[Walkthrough](video/nilgiri-walkthrough.mp4) · [12-frame contact sheet](screenshots/walkthrough.jpg) · [V4 and V5 at matching times](screenshots/changes.jpg) · [Widescreen thumbnail](video/thumbnail.png) · [Square thumbnail](video/thumbnail-square.png) · [Launch copy](video/post.txt)

The 170-second film follows the same 60 Hz simulation as the tour. It includes an English narration, an original score, synthesized morning birds and railway sounds, English PA announcements and burned-in subtitles. The narration and the three station announcements were voiced with ElevenLabs and mixed in after rendering, with the score lowered under each line. The tour starts at Mettupalayam and ends at Udhagamandalam. The movie and project files are outside the static site.

![The train crossing a viaduct](video/thumbnail.png)

## Run

For the included production build, serve the **contents of dist/** over HTTP or HTTPS. Any static directory works, including a subdirectory. The trailing slash on a directory URL matters. Opening the HTML directly as a file may block module, texture and HDR requests.

```sh
python3 -m http.server 3000 --directory dist
```

Open http://localhost:3000/ in Chrome with hardware acceleration enabled. To work from source, use Node 22.12+ or 24 and npm.

```sh
npm ci
npm run dev -- --port 3000
npm run build
```

The repository includes both public/ and dist/. The download ZIP stores shared assets once in dist/ to reduce its size. The predev and prebuild npm scripts automatically populate public/ on the first source run. Keep dist/ intact until then. If you want to work on the assets before running Vite, use `node restore-assets.mjs` first.

## The V6 tour

Watch the X-class on the low tracking shot at 00:34. In V6 the engine leads and pulls the four coaches, with the chimney and headlamp facing the direction of travel, and steam drifts back over the coaches. The film in video/ and both thumbnails are rendered from this code. The thumbnails frame the leading engine. At 01:47 the train curves past the hillside cottages at Coonoor. The camera follows the line through Lovedale and lifts over Ooty Lake at sunset. The V4 soundtrack, length and subtitle timings are unchanged.

| Time | Picture |
| --- | --- |
| 00:00–00:24 | Departure, plains and the waving passengers |
| 00:24–00:39 | Cab and low rack climb |
| 00:39–01:10 | Waterfall viaduct and tunnel exit |
| 01:10–01:16 | Hillgrove tea stall |
| 01:16–01:47 | Tea terraces, viaduct and pickers |
| 01:47–02:08 | Coonoor approach and station |
| 02:08–02:28 | Lovedale and the pine forest |
| 02:28–02:50 | Ooty Lake reveal and credits |

## Scene details

- The station master, vendor, tea workers and seated passengers use eight lit, transparent portraits. The station figures turn toward the viewer and have soft contact shadows. Two coach passengers have separate hand animation. The vendor and pickers use posed cutouts with subtle movement. The tea stream is part of the portrait.
- The station boards use bundled Noto Sans Tamil and Noto Sans Devanagari fonts. Each line is fitted using ink bounds and appears in reading order on both sides. The generated [board sheet](screenshots/boards.png) shows all 12 signs.
- The coach roof uses a curved extrusion with raised seams. The underframe has twin bogies, axle boxes, springs, drawgear and brake hoses. The locomotive sits 33.8 m behind the lead coach, measured along the rail. Its local +Z axis follows the uphill tangent. The coaches travel along local −Z. Signed wheel angles use distance travelled divided by wheel radius. The two crankpins are a quarter turn apart.
- The plume rises from the stack. Its trail samples the rail behind the engine, with crosswind perpendicular to the current heading. Buoyancy and wind are bounded so the centre of each puff stays at or behind the stack even on steep grades.
- Ooty Lake fills the submerged triangles of the basin. Shallow margins, ripples and reeds soften the bank. Houses in Coonoor and Ooty have individually fitted stone plinths, textured plaster, windows and hipped tile roofs. A mixture of grass, dry needles and patches of earth breaks up the colour beneath the Lovedale pines.
- The hills use distance-dependent haze, separate ridge motion, moving sunlight and drifting clouds. The tour dissolves between shots with a veil of mist. The score runs in a worker and is scheduled through Web Audio. The ride keeps independent environmental audio.
- Eight portraits repeat across the route. The undercarriage animation is visual and the wheels do not simulate bearing forces or physical coupler loads.

## Scenery

The five landscape sets are Mettupalayam, the forested escarpment, tea country, Coonoor and the Ooty downs. Each uses three 2:1 environment plates and a separate closer ridge. A shader blends daylight, golden hour and moonlight, grades the sky during rain and applies Rayleigh and Mie scattering. The plates are generated artwork. The hero image used for the menu stays outside the simulation.

The app requests sky textures by route sector. It defers the two 2K rock and tea surface sets until the approach to those regions. KTX2 transcoding happens on workers. On a station jump the previous sky and fallback materials can remain briefly while the next textures decode. The total deployable site is about 39.3 MB before HTTP compression. All runtime files are local to the site.

## Ride

Start Ride begins at Mettupalayam with auto-ride enabled. The train waits six seconds before departing and five seconds at each intermediate station. A 60 Hz integration of the controller takes about 470 seconds at 1×, excluding time spent off the train. The 46 km route is compressed. Elevations and distance are interpolated between route landmarks. The speedometer represents simulated train speed. The downhill engine stays with the consist for the whole journey.

| Action | Controls |
| --- | --- |
| Look around | Drag across the scene |
| Cab, coach, chase, drone | 1 to 4, C or the camera button |
| Accelerate or brake | W / S or + / − |
| Resume automatic driving | A or Auto |
| Whistle | H or Whistle |
| Pause or resume | Space or pause button |
| Step off or board during a halt | E or the highlighted button |
| Explore | WASD and drag, or joystick and swipe |
| Jump to a station | Select a dot on the route line |
| Hide the HUD | P or Photo. Tap the scene, press P or Esc to return |
| Return to title | Settings, then Return to title |
| Exit a tour | Esc or tap the scene outside recording mode |

Walk to the floating gold card beside each tea stall. Collected facts appear in Postcards and persist in local browser storage. Settings includes rain, hour of day, playback speed, speech and sound. At night look for platform lamps. Rain adds droplets in the coach window.

## Cinematic and capture

- Cinematic Tour runs a 170-second sequence with fifteen principal shots and closing credits.
- Append `?record=1` to launch the tour with a 1/60-second simulation step per rendered frame. There are 10,200 simulation steps. This mode forces Ultra and preloads all biomes. See the capture options below. On slow devices playback takes longer than 170 wall-clock seconds. Browser autoplay policies may require user interaction for audio.
- Append `?thumb=1` to render a single 1280 × 720 golden-hour frame. Use a 1280 × 720 browser viewport for a matching screenshot. Wait for `body[data-ready]`. Use `?thumb=1&square=1` at 1080 × 1080 for the separately framed cover.
- Auto initially selects Low for detected software rendering or fewer than six CPU threads, Medium on phones and tablets and High otherwise. While you play it measures frame times continuously: it first lowers the render resolution, then steps the tier down one level at a time. Each tier caps the device pixel ratio (Low 1, Medium 1.5, High 1.25, Ultra 2) within a pixel budget. Choose Ultra manually for larger shadows, multisampling and increased resolution. High and Ultra use screen-space ambient occlusion, bloom and tour depth of field. Medium keeps shadow maps at 1024 px and the sky lighting but skips post-processing, and foliage does not cast shadows. Low bypasses post-processing and shadow maps.
- In the ride, static scenery batches are merged into one mesh per material to cut draw calls, and the cab view sits on the driver's side so the boiler and side tank stay at the edge of the frame. Buildings, boards and other pieces that cross the line from any ride camera to what it looks at fold away for that frame, and the chase and drone cameras rise above intervening ground. The tour, the film capture (`?record`, `?capture`) and the thumbnails keep the original instanced scenery and camera paths. `npm run test:unit` checks the frame governor and the clearance test; `npm run test:perf` reports frame rate and draw calls per view for a running build (see the variables at the top of perf-test.mjs).

## Verification

Run the static server above, then use a second shell. The smoke test uses Linux Chromium by default. Set CHROME to the executable path on other platforms. URL can point to any served copy of the build.

```sh
URL=http://localhost:3000/ CHROME=/usr/bin/chromium npm test
```

The Playwright script saves the title screen, starts a ride, waits 20 seconds, pauses the simulation for comparable cab, coach and drone captures, and then captures the thumbnail. It fails on browser exceptions and console errors. The included screenshots were captured on a software renderer. The archive contains the PNG captures. Running the tests creates fresh PNGs. Software WebGL can take several seconds per frame. Real-time 60 fps on a physical GPU has not been benchmarked.

## Source guide and limits

- route.ts holds the stop tables, Catmull–Rom centreline, terrain function and rail-length lookup. world.ts creates the sectors, platforms, tunnels, bridges and vegetation. lake.ts clips water to the terrain, cottages.ts places hillside homes and meadow.ts supplies the upland ground material.
- model.ts, train.ts and cockpit.ts build the instanced scenery, rolling stock, gauges and cab controls. art.ts loads the KTX2 surface maps and compact scan geometry. effects.ts provides the layered horizon and light shafts. grade.ts handles the final colour balance, grain and tour-only lens dirt on High and Ultra.
- main.ts manages the ride cameras, rendering, timing, input, collection and UI. cinema.ts composes the tracking and aerial shots. score.ts holds the edit points and an independent audio timeline. audio.ts synthesizes sounds with Web Audio. Speech synthesis uses available system voices. Tamil speech requires a ta-IN voice and is skipped when unavailable. The two Indic fonts for station signs load from the site before canvas drawing.
- The geography is an artistic reconstruction built around the station sequence. It has ten tunnel passages and nine principal viaducts. Counts in historical facts refer to the real line. Terrain, buildings, trees, people and wildlife use simplified models and cutouts. Station walking is limited to the platform corridor. Mist and shafts use translucent layers. No surveyed terrain, train physics validation or pixel-level photorealism is claimed. Some vegetation, rail and terrain intersections can occur on sharp bends.
- See CREDITS.md for asset links and licensing.

Additional checks are available with `node route-test.mjs` on Node 24, and `node mobile-test.mjs` against the same server as the main smoke test. The first checks platform tangents, uphill engine and coach orientation, and coupler spacing along the entire line. The second checks a portrait touch layout, rain, stepping off at Hillgrove, photo mode and the tour transition.


## Reproducing the film

Run these commands in the project root. Use 64-bit Linux, Node 24, Chrome or Chromium, FFmpeg with libx264, libass, Flite and AAC, plus Liberation Serif and Noto Sans for title rendering. Set `CHROME` if Chromium is not at `/usr/bin/chromium`. Allow about 2 GB of scratch space. All scratch files go to `work/`.

### CPU render used in this kit

The supplied video was rendered on a CPU-only host. The Playwright exporter opens the production build at `?record=1&capture=native` in Ultra, exports the actual geometry and textures, then samples 10,200 individual frames. The samples include camera matrices, car and wheel transforms, people, animated steam, light and fog. The native C++ renderer projects and depth-tests the geometry for each frame. It uses its own material shading, foliage culling, atmospheric effects and screen-space shading. Textures are filtered trilinearly from premultiplied mip chains, with the level chosen per pixel from the larger texture-space axis. Alpha-tested foliage keeps its base-level coverage in every mip, foliage cards erode through the alpha test as they turn edge-on, and the tea hedge cards that stand just proud of the bushes are shaded as bush tops, so the tea rows show no bright streaks. Each frame is rasterised on a 2 × 2 supersampled grid and box-filtered to 1080p before grading. It does not reproduce all WebGL effects, particularly the browser’s shadow maps, depth of field and bloom. Reflections, lighting and some scenery can differ between the two outputs.

Use a C++20 compiler with OpenMP and x86 SIMD support. The preparation script starts a temporary loopback server for the geometry export.

```sh
npm ci
npm run build
npm run film:audio
npm run film:prepare
npm run film:direction
npm run film:terrain
npm run film:encode
npm run film:check
npm run film:sheet
npm run film:visibility
```

Two tests read the exported data before encoding.

- `film:direction` checks all 10,200 frames against the increasing-distance tangent. It measures the order and orientation of the locomotive, stack, cab and lamp, the positions of all 32 steam centres, 40 wheel angles and eight crankpin positions per frame. The test allows 1 mm for single-precision coordinates. The [per-shot measurements](screenshots/direction.csv) include the largest signed forward projection in metres. A negative value means behind the chimney. The test measures centres in 3D, so the outer edges of drifting steam can still overlap the train in projection.
- `film:terrain` checks house walls against plinths, samples each foundation perimeter at intervals below 20 cm and checks every exposed lake edge against the ground mesh. It fails if an edge leaves the contour by 1 mm or more.

The native renderer writes a frame-by-frame visibility report in `work/coverage.csv`. For each frame it records the largest share taken by one opaque foreground prop, foliage instance, sign, architectural element or cab post within 48 m. The report samples the depth-tested image on a 480 × 270 grid before mist dissolves and titles. It excludes the train and people, the surrounding terrain, water, tunnel lining, station paving and translucent effects. This is a screening tool for obstructions. It measures individual rendered pieces and cannot establish the combined area of a group of objects. The visibility command checks for missing frames and flags measurements over 10%. See the [shot-by-shot results](screenshots/visibility.csv) alongside the MP4 and the contact sheet.

### Direct Ultra WebGL render

For the browser’s own shader output, run a static server from the project root with `python3 -m http.server 4173`. The default URL for the commands below is `http://localhost:4173/dist/`. A hardware GPU is strongly recommended. The direct renderer steps the browser once per frame and waits for the encoder before advancing. It writes a separate test clip with `--test`. A full run replaces the film. A high-bitrate direct render may require Git LFS before uploading.

```sh
npm run film:audio
node capture/webgl.mjs --test
node capture/webgl.mjs
bash capture/mux.sh
npm run film:thumbs
npm run film:check
npm run film:sheet
```

Both paths use the same title and subtitle file in `capture/tour.ass`. The score and cues are in `score.ts`. Chrome uses the available voices for live announcements. The offline film uses the Flite English voice for predictable timing. The published film replaces those Flite announcements and adds the narration afterwards, so a fresh render produces the film without them. The verification script decodes the film, checks every frame for a flat picture and checks the image dimensions, audio, frame count and post length.

### Regression checks

```sh
npm run test:route
URL=http://localhost:4173/dist/ npm run test:boards
URL=http://localhost:4173/dist/ npm test
URL=http://localhost:4173/dist/ npm run test:mobile
```

The board test checks the printed margins of all twelve canvas textures. The platform view and the cab, window and drone views are in `screenshots/`. These are smoke tests. Software WebGL can be very slow.

## GitHub

The included workflow runs on manual dispatch from `main` only. It uploads only `dist/`. It never enables Pages. A repository owner would first have to enable Pages and select GitHub Actions as the source. Review site visibility before enabling any deployment, since a private repository does not guarantee a private Pages site.
