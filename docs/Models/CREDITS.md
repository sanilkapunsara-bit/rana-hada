# Browser game asset credits

See [Field equipment and uniforms](FIELD.md) for the current operator, guard and weapon credits, including noncommercial restrictions. The woodland pattern is the supplied cammo.png.

## Original library

These five GLB files are distributed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The browser applies the following changes at runtime.

- [Special Forces Soldier by Mint](https://mint.gg/free-3d-models/special-forces-soldier) — `operator.glb`. Fitted to the game's skeleton with skin weights, recoloured with a woodland pattern and equipped with a field pack and weapon mounts.
- [Assault Rifle by tevy](https://tevy.dev/models/assault-rifle) — `carbine.glb`. The rifles and MP4 use variants of this generic mesh with different finishes, dimensions and hardware. In-game names describe gameplay profiles. The models do not reproduce the named firearms exactly.
- [Fixed Blade Survival Knife by Mint](https://mint.gg/free-3d-models/fixed-blade-survival-knife) — `knife.glb`. Resized and oriented for the hand and thigh mount.

- [Service Pistol by tevy](https://tevy.dev/models/service-pistol) — `pistol.glb`. Shared by the sidearm and the extended compact Uzi variant.
- [Twin-Engine Utility Helicopter by tevy](https://tevy.dev/models/utility-helicopter) — `heli.glb`. Recoloured for the mission, with animated rotors, ropes and an in-engine flight sequence.

The AWP Ember Drake has an original copper and gold detail. No textures or game models from the linked Free3D Dragon Lore listing are bundled.

## Effects

The following [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) effects in `../Sounds/` use Freesound's MP3 previews. The game varies pitch and gain at playback.

- [ak 47 - single shot by ninebilly](https://freesound.org/people/ninebilly/sounds/520934/) — `shot.mp3`, trimmed and faded.
- [Machine Gun 002 - single shot by pgi](https://freesound.org/people/pgi/sounds/212607/) — `heavy.mp3`.
- [Assault Rifle Reload by qubodup](https://freesound.org/people/qubodup/sounds/815879/) — `reload.mp3`.
- [Explosion / Gun by SamsterBirdies](https://freesound.org/people/SamsterBirdies/sounds/587445/) — `boom.mp3`, trimmed and faded.

- [Helicopter Rotor Loop by qubodup](https://freesound.org/people/qubodup/sounds/187681/) — `rotor.mp3`.
- [Grassy Footstep 1 by OwlStorm](https://freesound.org/people/OwlStorm/sounds/151230/) — `step.mp3`.

The existing menu recording is separate from these effects. The twelve Sinhala dialogue cues in `../Sounds/si/` were generated for this game using OpenAI Sound, then split by line and converted to MP3. The pilot, teammate and guard have spoken lines. The instructor has Sinhala subtitles only.

## Flag and loading libraries

- [Flag of Sri Lanka](https://commons.wikimedia.org/wiki/File:Flag_of_Sri_Lanka.svg) from Wikimedia Commons, used as the menu flag and favicon.
- The [Basis Universal](https://github.com/BinomialLLC/basis_universal) transcoder distributed with Three.js decodes KTX2 textures. See [Apache 2.0 license](basis-LICENSE.txt).
- The [meshoptimizer](https://github.com/zeux/meshoptimizer) decoder distributed with Three.js decompresses model geometry. See [MIT license](meshopt-LICENSE.txt).
