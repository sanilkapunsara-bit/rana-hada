# රණ හඬ · Rana Hada

**[Play Rana Hada in your browser](https://sanilkapunsara-bit.github.io/rana-hada/)**

![Flight from Gamunu](Screenshots/flight.jpg)

A single-player first- and third-person military training sandbox set in a fictional Sri Lankan highland district. Use a desktop keyboard and mouse. The hosted game requires no installation, account, database or application server.

**The browser release is in `docs/`.** It runs on WebGL 2 through Three.js, with an AssemblyScript WebAssembly module for terrain and locomotion. The repository also includes a separate Unity 6 implementation and export tools. The two implementations share weapon data and art direction and have different scenes, animation and UI. Unity Editor, its Web module and an activated Unity license were unavailable during development. The supplied Web build was produced with the standalone toolchain. Unity exports and Windows executables have yet to be generated and tested.

## Play locally

From the project root in PowerShell, start any static HTTP server pointed at `docs`. On this machine the following works.

```powershell
Set-Location -LiteralPath 'D:\testgame buiild'
python -m http.server 8062 --bind 127.0.0.1 --directory docs
```

Open [the local game](http://127.0.0.1:8062/) and click **Play Now**. If the mouse stays free, click inside the game. Stop the server with Ctrl+C. Directly double-clicking index.html uses file URLs, which browsers restrict for modules and asset requests. Players on GitHub Pages only need the website link.

## Start menu and graphics

**රණ හඬ** is the Sinhala title. Select Sinhala or English in the upper right of the start screen. The game remembers this choice. **ක්‍රීඩා කරන්න** starts the game and **සැකසුම්** opens Settings. Existing browser saves and remaps keep their original storage keys.

The original supplied recording in `docs/StreamingAssets/ayu_rakkanthu_awada.mp3` loops while the menu is open. If autoplay is blocked, click the menu or press a key. The lower-left volume slider pauses music at zero and resumes it above zero. Adjust Menu music independently of gameplay audio, or mute everything with the speaker button. The track pauses when the tab is hidden and continues during loading, then stops when gameplay starts. The Unity Web template shares the title and MP3 player with the browser menu.

The following graphics features apply to the standalone browser build.

- **Procedural instancing** draws seeded grass tufts in nine nearby terrain chunks. Each chunk releases its own instance buffers when streamed out and reuses a single base geometry.
- **Woodland camouflage** covers the uniform and field pack. The imported soldier uses a custom skeleton, two-arm inverse kinematics and a separate first-person sleeve mesh.
- **Terrain** combines scanned soil colour, normal and roughness maps with grass, gravel, and road blends. Buildings use tiled roofs, timber and plaster. Cutout leaves and curved palm fronds move in the wind against a layered mountain skyline.
- **Planar reflections** use a mirrored camera and a clipped reflection target near the river and lake. Quality scales the target from 256 to 1024 pixels per side. Devices without floating-point color buffers fall back to tinted water.
- **Emissive bloom** filters bright light from tower beacons, sunlight, muzzle flashes and explosions.
- **Volumetric sunlight** integrates shadowed light along the viewing ray up to scene depth. Select Medium or High to enable directional shadows and shafts.
- **Color grading** offers Neutral, Highlands and Cool. Settings persist in browser storage.

## Field update

The [tactical map](Screenshots/sectors.jpg) uses small squares for the 32 new posts. HQ 1–5 have eight buildings each, two enemy defensive belts, a friendly line, checkpoints, bunkers, radio masts, static artillery and mortar positions, and a moving observation drone. A stronghold fields up to 17 hostile and five friendly defenders. Nearby troops exchange fire, regroup and respawn. Distant sectors approximate casualties on a timer. Only friendly personnel appear on the radar.

The field update uses seven [supplied operators and ten weapons](docs/Models/FIELD.md) with the supplied camouflage. The AWM, AK-47 and MP5 assets are CC BY-NC 4.0. Keep this build noncommercial. Check the individual asset terms before redistributing it.

## Gamunu training, Silent Dawn and Silent Canopy

The browser edition starts at Gamunu. Press **Enter** to skip a cinematic. The menu language changes the interface and objective text. Dialogue subtitles stay in Sinhala. The pilot, teammate and guard have synthesized Sinhala lines. Ten short radio calls cover contact, cover, reloading, injury, empty magazines, grenade throws and squad status. Instructor dialogue appears as subtitles.

1. Sprint through the first gate and turn through the second one. Jump the hurdle. Press **Z** twice to go prone and crawl through the tunnel. Stand up at the far end and return to the firing line.
2. Hold the right mouse button and fire at a range target with the left button. Reload and follow the gold marker to the helicopter. At the helicopter press **E** for Operation Silent Dawn with the squad or **F** for Silent Canopy alone.
3. In Silent Canopy, after the [insertion sequence](Screenshots/insertion.jpg), approach the scouting point alone. Press **N** and keep the bunker in the binocular view until the progress bar fills. Getting detected before scouting is complete resets this section.
4. Complete the bunker encounter and use **F** at the two indicated game objectives. Return to the extraction marker and press **F** to fly home. Free patrol remains available afterward.
5. **M** shows the current objective. Blue markers indicate allies. The ring turns yellow on detection. Solo play hides teammates. Outside solo play, teammates follow the player, seek bushes and rooms when the player stops and can engage guards.
6. Weather shifts between clear skies, rainfall and fog as the daylight cycle runs. Medium and High enable moving shadows. Current stage, checkpoint, carried equipment, health, medicines, drops and clock are stored locally in the browser. After death or a reload, play resumes at the last saved checkpoint. Partial patrol eliminations and projectiles reset.

### Operation Silent Dawn

Press **E** to rappel or Enter to skip the flight. Investigate the vehicle with **E**. At the lookout press **N**, then center each of the three diamonds for just over a second. Enter the command building through its south door and inspect the table with **E**. Hold **E** for 2.4 seconds at each marked objective. After the countdown return to the landing zone and press **E** to extract. The mission ends with a scored debrief. The pause menu can replay completed missions directly, including the opening sequence. Free patrol players can return to the Gamunu helicopter and press **E** to reopen mission selection.

New story dialogue uses English or Sinhala subtitles. The squad follows during reconnaissance and holds fire until detection. Checkpoints retain collected intelligence and guard health and position. The web adaptation is short and uses procedural poses and scripted encounters. The cinematic does not include a fully animated helicopter interior or facial performances.

| Default input | Action |
|---|---|
| W A S D | Move or strafe at a run |
| Left Ctrl / Left Shift | Walk / sprint |
| Space / B / Z | Jump / quick crouch / cycle crouch, prone, standing |
| Mouse / Left Alt | Rotate camera / hold to look around independently |
| Right mouse / T | Aim / switch shoulder |
| Q / E | Hold to lean left / right. E interacts at story prompts. |
| Mouse wheel | Cycle equipped weapons or zoom with optics |
| Left mouse | Shoot, throw or place selected item |
| 1 / 2 / 3 | Primary rifle / secondary rifle / field knife |
| 4 / 5 / 6 | RPG or grenade launcher / Claymore mine / hand grenade |
| G | Quick throw grenade |
| R / C | Reload / cycle Safe, Single, three-round Burst and Auto on automatic weapons |
| N / Enter | Binoculars / skip cinematic |
| H / X / F | Holster or draw / drop / interact or pick up |
| M / V | Toggle tactical map / change perspective |
| Tab / Escape | Inventory / pause and release mouse |

### Inventory and loot

Collect bandages, a first aid kit, morphine or painkiller pills near the green supply box using **Tab** or **F**. The four consumables count toward the weight limit. Click a medical item in the carried list when injured. The inventory closes and a progress bar appears above the compass. Fire is locked until treatment finishes. Entering deep water interrupts treatment without consuming the item. The supply box itself refills ammunition, heals and saves a checkpoint.

[Inventory preview](Screenshots/inventory.jpg) · [Tactical map](Screenshots/map.jpg)

Press **Tab** to see nearby items, a preview of your operator and a list of equipment. Click a weapon to equip it, or click its **↓** button to drop it. Filter the Ground list by type. The small map tile opens the tactical map. Pick up a fallen guard’s weapon by standing nearby and using **F** or the Ground panel. Your gear and ammunition must fit within 32 kg. Resupply boxes refill only the items you carry, up to this limit.

Eight weapons lie about four metres toward the first training gate. Walk beside the row and use Tab to inspect nearby items. Either firearm slot can hold an AWP Ember Drake, AWM, SVD, AK-47, pistol, M16A4, MP5, Uzi, Type 56-1, Type 56-2 or PKMG. Some models share geometry. The sniper profiles use a magnified sight. Both slots can hold the same model, and each weapon keeps its own ammunition. The launcher slot holds one RPG or one grenade launcher. Both launchers and a PKMG are on the ground at the start of the range. Back-mounted weapons hide during shoulder zoom to keep the camera clear.

**Space** vaults a low barrier when facing it at close range with a clear landing. In deep water the operator swims automatically. Weapons are stowed until you reach the shallows.

**Escape → Missions** lists completed operations for replay. **Restart mission** resets the active operation and equipment while keeping completion marks. **Graphics & sound** includes independent controls for effects, radio voices and menu music.

**Controls** lets you rebind actions. Selecting an occupied key swaps actions. Browsers reserve some shortcuts and can always use Escape to exit mouse capture. **Settings** provides sensitivity, camera distance, graphics, FPS, sound and fullscreen. Losing focus pauses the game. Click Resume to capture the mouse again.

## Publishing

The source and complete build live on `main`. GitHub Pages serves the contents of `docs/` from the root of the `gh-pages` branch. Assets use relative paths. Keep the folder names and `.nojekyll` file intact. Test and commit the current build before publishing. A new release can be made from a clean checkout using a separate worktree.

```powershell
git push origin main
git fetch origin gh-pages
git worktree add --detach ../rana-hada-release origin/gh-pages
git -C ../rana-hada-release read-tree --reset -u main:docs
git -C ../rana-hada-release commit -m "Publish browser build"
git -C ../rana-hada-release push origin HEAD:gh-pages
git worktree remove ../rana-hada-release
```

## Browser art credits

See the [credits for the soldier, rifle, knife, sound effects, Sri Lankan flag and loading libraries](docs/Models/CREDITS.md). The pack, animation poses, palm fronds and structures are generated in the browser. The four-colour pattern was drawn procedurally from the supplied woodland reference. The game uses the ash branch texture from [ez-tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck, with the [MIT notice](docs/Textures/ez-tree-LICENSE.txt).

The following [Poly Haven](https://polyhaven.com/license) assets are bundled as resized WebP files under CC0.

- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) by Rob Tuytel and Rico Cilliers
- [Grass Ground](https://polyhaven.com/a/grass_ground), [Palm Bark](https://polyhaven.com/a/palm_bark) and [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) by Charlotte Baglioni
- [Mossy Rock](https://polyhaven.com/a/mossy_rock) and [Rough Wood](https://polyhaven.com/a/rough_wood) by Rob Tuytel
- [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) by Amal Kumar
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest

## Browser development

- `Web/player.js`, `rig.js`, `collision.js` and `physics.ts` handle movement, procedural body poses, collision, terrain and stamina.
- `Web/world.js` streams 64 m chunks across a 1 km square. Low, Medium and High keep 25, 49 and 81 chunks respectively. Nine near chunks use detailed grass and palms. Geometry is batched and disposed on eviction. Conservative wall occlusion checks complement frustum culling. Terrain and wind use shaders. Lighting changes with the day cycle, so shadows are dynamic on Medium and High. Low reduces resolution and omits shadow maps.
- `Web/combat.js`, `ai.js`, `audio.js` and `game.js` handle sight and muzzle traces, projectile movement, mines, local grid pathfinding, Web Audio effects and a reusable pool for tracers and impact flashes.
- `docs/StreamingAssets/weapons.json` contains fictional gameplay values. The six base weapon definitions are shared with Unity. The browser version adds a knife, grenade launcher and slot limits in `Web/inventory.js`. Data changes load on refresh. Use a fresh save after changing capacities.
- `docs/TemplateData/` holds the menu, music controls, local fonts, flag and artwork. `Web/hud.js` draws the in-game HUD. `docs/Build/` contains the bundled JS and real WebAssembly binary. The header image `docs/TemplateData/valley.png` was created with the built-in imagegen tool using [this prompt](Web/art-direction.txt). Three.js and font licenses ship beside the assets. The supplied recording is included unchanged. Verify your permission to distribute the song before public hosting.

To rebuild the standalone version use Node 24 and npm in the root. Only developers need these tools.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
```

The tests require local Chrome. `npm.cmd test` runs movement and combat simulations plus a browser test on a transient localhost server under `/game-name/`. For the other browsers install Playwright Firefox and set OPERA_GX to the installed Opera GX browser executable. Edge uses its installed channel.

```powershell
npx.cmd playwright install firefox
$env:OPERA_GX = (Get-ChildItem "$env:LOCALAPPDATA\Programs\Opera GX\*\opera.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
node Tests/browser.cjs chrome msedge firefox opera
```

With the server running on port 8062, `node Tests/campaign.cjs` exercises the training, solo and squad objective transitions, weapon variants and healing with controlled positions and simulated encounters. Set `CAPTURE=1` to capture campaign screenshots. Then `node Tests/visuals.cjs` checks PBR maps, GPU instances, HDR lighting, reflection toggles and screenshots of the menu, range, lake and night. Run `node Tests/performance.cjs` for short camera sweeps at the range and lake. `node Tests/preview.cjs` writes menu and gameplay screenshots into the ignored .local folder. The query string `?test` exposes simulation state for these tests. It is optional for gameplay.

## Unity and Windows development

1. Install [Unity Hub](https://docs.unity.com/en-us/hub) and activate an appropriate license. In **Installs** choose [Unity 6.0 LTS 6000.0.62f1](https://unity.com/releases/editor/whats-new/6000.0.62f1) as pinned, or a compatible patched 6.0 release. Select **Web Build Support** (sometimes labeled WebGL Build Support) during installation. For an existing Hub-managed editor use its gear menu → **Add modules**. Add Windows Build Support (IL2CPP) if using that Windows backend.
2. Use **Projects → Add → Add project from disk**. Select the root containing Assets, Packages and ProjectSettings. Allow imports to finish. The first clean import runs `Assets/_Project/Editor/MonsoonSetup.cs`. If needed, select **Rana Hada → Generate testing ground**. This creates the player prefab, materials, clips, two-layer Animator with blend trees and `Assets/_Project/Scenes/TestingGround/Range.unity`. Regeneration replaces generated scene and player assets. Save custom work separately.
3. Open Range and press **Play**. The terrain, obstacles, navigation data and sentries are built during startup. Use the default controls above. Keep **Active Input Handling** on **Input Manager (Old)** or **Both**. The Unity prototype has a simpler range, HUD and checkpoint system. It uses NavMesh for nearby sentries and primitive characters. The browser implementation has the full streamed highlands, configurable controls and richer menu. Browser saves and Unity PlayerPrefs are independent.
4. To synchronize edited weapon data, run `node Tools/assets.mjs` before importing. It regenerates the six shipped WeaponSpec assets and six weapon prefabs from the slot definitions. Re-run the testing ground generator to refresh the assembled player. The separate Unity Web template uses the shared artwork and styles one level above its output.
5. In **File → Build Profiles**, add and switch to **Web**. Include Range as the first enabled scene. Under Player settings use WebGL 2 and the RanaHada template. Leave native multithreading off. Set Publishing Settings → Compression Format to **Disabled** for simple hosting. The scripted command sets this choice. For manual gzip builds enable **Decompression Fallback**. [Unity Web deployment details](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-deploying.html) explain the header requirements.
6. Choose **Rana Hada → Build Web into docs (unity subfolder)**. The output goes to `docs/unity/` to preserve the working game at the site root. Keep the generated index, Build folder, any StreamingAssets and the parent TemplateData and StreamingAssets folders together. Test `http://127.0.0.1:8062/unity/` before committing. When published the additional Unity URL is `https://username.github.io/game-name/unity/`. For a Unity-first root URL after validation, replace the root index with a relative redirect to `./unity/` and retain TemplateData and StreamingAssets.
7. For PC switch the build profile to Windows, x86-64. Choose **Rana Hada → Build Windows x64**. Test `Builds/Windows/RanaHada.exe` with the generated data directory and DLLs beside it. Windows outputs stay out of Git.

## Verification and limits

- This browser release passed the HTTP suite on headless Chrome at a 1920 × 1080 viewport. The checks cover the Sinhala title, MP3 playback, mute, volume persistence, stop on game start, asset responses, repository subpaths, fullscreen, settings and key persistence, pointer lock, movement, stances, aim, shoulder swap, all six weapons, reload, pickup, inventory, blur pause and save restoration.
- Simulation checks cover overhead clearance, jumping, free look, speed differences, camera versus muzzle obstruction, AI sight and pursuit, damage, explosive timing, respawning, and chunk eviction across seven regions.
- A five-second rotating range sample in headless Chrome on the RTX 4050 Laptop GPU averaged 144 animation frames per second at 1920 × 1080 on Medium and High. A second High sweep at the lake with reflections active also averaged 144 FPS. The test requests a high-performance GPU and reports the actual renderer. This short run cannot predict sustained gameplay or long-session thermal behavior.
- C# runtime and editor scripts were compiled with Roslyn against Unity 2021 API reference assemblies. Verify Unity 6 import, animations, runtime navigation, Web and Windows builds in an activated editor.
- The soldier mesh is automatically weighted to the game skeleton. Extreme poses can still show joint distortion. Some variants share a base mesh. The grenade launcher, mines and buildings use procedural geometry. Aiming uses shoulder zoom or a first-person view. Enemies use simplified perception and combat. The river and lake support surface swimming. The browser uses grid navigation and dynamic lighting. There are no baked lightmaps or multiplayer. Listen for footsteps, shots and ambient wind on actual speakers, try alt-tabbing during play and check sustained FPS on the target device before release.
