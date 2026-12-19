# Nilgiri V5 credits

## Original artwork

The title illustration, 15 equirectangular environment plates, five ridge layers, six botanical cutouts (palms, broadleaf, banana, silver oak, eucalyptus and clipped tea), steam plume and weathered bridge facing were generated for Nilgiri with OpenAI image generation. The artwork illustrates the route and was not made from a survey. The moving plume uses three procedural density maps. The window and plaster patterns, tile roofs, lake ripples, shallow water colours and upland grass with pine litter are generated locally. The new materials reuse the stone and ground scans listed below. The route geometry, rolling stock, gauge faces, structures, light, rain, procedural mist and synthesized audio were authored for this project.

## Downloaded art

All downloaded 3D art, surface maps and HDR lighting are [Poly Haven CC0](https://polyhaven.com/license). Assets used by the application ship locally. No API access is needed at runtime.

The following 2048 × 2048 sets include albedo, OpenGL normal and packed ambient occlusion / roughness / metallic maps. Each is supplied under `pbr/` as three Basis Universal ETC1S KTX2 files with a full mip chain. Rail crowns use a separate polished steel finish. The rusted metal is used on webs, flanges and fittings.

| Prefix | Poly Haven source |
| --- | --- |
| gravel | https://polyhaven.com/a/rocky_gravel |
| ground | https://polyhaven.com/a/aerial_grass_rock |
| wood | https://polyhaven.com/a/brown_planks_03 |
| bark | https://polyhaven.com/a/eucalyptus_bark |
| stone | https://polyhaven.com/a/stone_wall_02 |
| moss | https://polyhaven.com/a/mossy_brick |
| rock | https://polyhaven.com/a/rock_face_03 |
| rail | https://polyhaven.com/a/rusty_metal_02 |
| tea | https://polyhaven.com/a/leafy_grass |

The foliage and rock conversions live in `flora/`. The geometry files contain a two-element unsigned 32-bit header (vertex and index counts), interleaved float32 position, normal and UV data, followed by unsigned 16-bit triangle indices. The alpha maps were packed into the foliage textures. For trees the original high-poly meshes were projected into cutouts using a depth buffer and textured triangles.

| File family | Source and conversion |
| --- | --- |
| boulder | https://polyhaven.com/a/rock_moss_set_01 · mesh 2 and albedo |
| grass | https://polyhaven.com/a/grass_medium_02 · mesh 0 with cutout blades |
| fern | https://polyhaven.com/a/fern_02 · mesh 2 with alpha |
| pine | https://polyhaven.com/a/pine_tree_01 · projection from the first tree |
| island | https://polyhaven.com/a/island_tree_01 · projection including branch and leaf geometry |
| sky.hdr | https://polyhaven.com/a/qwantani_sunset_puresky · 1K HDR lighting environment |

## Software

Three.js and Vite use MIT licenses. Postprocessing uses Zlib. TypeScript and Playwright use Apache 2.0. Basis Universal is by Binomial LLC, Apache 2.0. The WebAssembly transcoder is distributed through Three.js. See licenses/ and https://github.com/BinomialLLC/basis_universal. The interactive announcements use installed speech voices.

## Historical context

[UNESCO World Heritage Centre, Mountain Railways of India](https://whc.unesco.org/en/list/944/). Infrastructure counts on postcards describe the real line. The ride uses compressed geography.

## Characters and typography

Eight transparent portraits were generated for the project using OpenAI image generation. The station master, tea vendor, two tea pluckers and four coach passengers are fictional. Their cutouts are in `public/people` and `dist/people`. Noto Sans Tamil Bold and Noto Sans Devanagari Bold are distributed under the SIL Open Font License 1.1. The full notice and terms are in `licenses/Noto.txt`.

## Film and sound

“Up the Ghat” is an original procedural instrumental score created for this project. The pitched instruments, train rhythm, steam, whistle, wind and bird calls are synthesized without music samples. No third-party music royalties apply. The film uses FFmpeg’s Flite filter with the CMU US SLT voice for the English station announcements. The film title and subtitles use Liberation Serif and Noto Sans rendered into the picture. FFmpeg, Flite, Liberation Serif and the Latin Noto Sans font are build tools or system resources and are not shipped as binaries in the web app.
