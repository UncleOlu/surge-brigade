# Surge Brigade 3.2

[Play on GitHub Pages](https://uncleolu.github.io/surge-brigade/)

In Safari, choose Share and Add to Home Screen. Launch online once and check for “Ready offline” under **? → Settings & install**. If an older version appears, close and reopen online after the update finishes. Keep the installed game and site data to preserve local progress.

## Play

- Drag to move the cannon. Defend three gates. Classic retains the original wave rules and Scout cannon.
- Campaign includes 35 levels, seven zones, six cannons, boss abilities and terrain that changes the paths of attacking units.
- Tap the FPS target in settings to cycle 60, 90 and 120. New installations target 90. Existing explicit speed settings carry forward. Idle animation runs at up to 30 FPS.
- The browser supplies animation callbacks. At 120 Hz the 90 FPS setting draws three frames per four callbacks, with uneven spacing. At 60 Hz it can draw at most 60. For even spacing at 120 Hz, use 60 or 120 if supported. Higher targets can increase heat and battery use.
- Use the 30-second or 30-minute device test from the main menu settings. It samples the browser callback rate with a static scene, then measures draw intervals under load. It cannot measure physical screen updates or input latency. The test does not advance your saved progress.

## [Play Siege](https://uncleolu.github.io/surge-brigade/?mode=siege)

Seven forts share a single front. On Standard, you lose when the reds reach your cannon. If they break through the arch you still have time to recover. Select the star on the home screen to replay a fort. Clear a fort, prevent a breach and beat the time goal to earn all three stars.

- Start on the left. Eight hits release nine waves of 990 troops through the two gates. Switch lanes during the cooldown.
- Charge the center while your troops hold the arch. The counter shows the hits you still need. Each wave through both ×99 gates sends 9,801 troops.
- Tap Freeze or press 1 for a three-second slowdown and a push back. Fourteen hits on ×3 refill it.
- The blue counter tracks troops available at the front. The game draws a sample of each army to limit the graphics load. Siege uses a 60 Hz simulation and separate local records.

Tap the star or the mission card to open the map. A Standard win unlocks Expert for that fort. Expert increases pressure by 8%, shortens the gap between rushes by 14% after the first rush and ends the run at the first breach. The two settings keep separate best times. Previous unlocks and star counts carry over. The redesigned courses use fresh timers and leave the old time records stored separately.

| Fort | Key move | Standard time goal |
|---|---|---|
| First Stand | Open ×10 for two extra seconds on the first volley | 20s |
| Castaways | Hit each life ring four times to rescue both crews | 22s |
| Gold Rush | Hit the gem four times before it moves to earn 2,970 troops and eight charges | 25s |
| Lockdown | Track the side swap and shoot ×3 to charge the blocked center | 38s |
| Meltdown | Shoot ×3 to cool both gates before they jam | 50s |
| Phase Shift | Follow ×99 to its next lane for double charge during each rush | 51s |
| Iron King | Break the three shields with six hits each on the marked gates | 65s |

## Implementation

The TypeScript code handles frame timing, aim, simulation steps, the glTF reader and GPU backends. The existing JavaScript battle rules, menus, art and save keys remain compatible with version 2. Classic uses a fixed 120 Hz simulation step and Campaign uses 60 Hz. C++ compiled to WebAssembly resolves local troop movement with spatial hashing. Visual separation does not alter hit rules.

WebGPU and WebGL 2 use a shared set of instanced meshes, animated rigid joints, moving light, projected contact shadows and a sprite atlas. The program draws nearer infantry, bridge beacons and obstacles as 3D models. It uses sprites for small units, bosses, effects and cannons over a painted bridge. Original 2D graphics remain available if a device cannot load the hybrid engine. Use `?renderer=gl` or `?renderer=2d` for diagnostics. The app has no external runtime dependencies.

## Development

Serve the repository root over HTTPS or localhost. The checked-in runtime files run directly on GitHub Pages. For a rebuild use Node 24, Clang with a wasm32 target and wasm-ld (tested with LLVM 19).

```sh
npm install
npm run build
npm test
npm run gpu
```

The CPU tests cover frame pacing, seeded battle results, simulation consistency, aim mapping, crowd capacity, cache behavior, saved settings, the fallback canvas and a synthetic game loop. GPU tests require a WebGPU adapter. They render offscreen with Dawn and read back pixels from portrait and landscape frames. Set the SNAPSHOT environment variable to an output path prefix to export test images. These checks cannot measure sustained speed on a physical phone.

Bump the cache version in sw.js for each new deployment. Keep the origin, manifest id and scope stable.
