# LOGIC BACKUP & ARCHITECTURAL SPECIFICATION

## Overview
Goat Ride Adventure is an advanced, scientifically-grounded 3D riding simulation and arcade game designed with forward-facing POV and third-person Rider perspectives, realistic goat gait physics, custom synthesized audio routing through a master gain & dynamics compressor, and screen-reader accessibility.

## System Directory Architecture
- `src/System/Engine/`: Core game loop, collision detection, physics calculation, Science/Acoustics reverberation & binaural panner, narrator hooks, plus expanded stabilization kernels:
  - `Assembly/`: `AssemblyRuntimeGovernor` coordinating `C/` (`CMemoryArena`, FNV-1a checksums, fixed timestep), `C/C_Plus_Plus/` (`CppFrameRingBuffer`, RAII rollback guard, delta filter, lane bounds), `C/C_Sharp/` (`CSharpObjectPool`, `CSharpWatchdogTimer`, `CSharpManagedStateSanitizer`), and `Web_Assembly/` (binary WebAssembly v1 `STABILIZER_WASM_BINARY` & `WebAssemblyStabilizerKernel`).
  - `Python/`: `PythonVariantEngine` implementing stabilization kernels for all 8 Python variants (`CPython`, `PyPy`, `Cython`, `MicroPython`, `Pyodide`, `IronPython`, `Jython`, `Stackless`).
  - `Rust/`: `RustEngineStabilizer` implementing algebraic `RustResult`/`RustOption`, `RustBorrowCell` single-writer borrow checker, `RustFixedVec`, checked/saturating math, and epoch-sealed player/opponent kinematic stabilization.
  - `Go/`: `GoEnginePipeline` implementing bounded FIFO `GoChannel<T>`, `GoWaitGroup`, `GoContext` timeout/cancel propagation, `goDeferRecover`, and `goSelectFirst`.
  - `R/`: `REngineAnalyzer` implementing `RNumericVector` (Type 7 quantiles, Bessel variance/SD, z-scores) and OLS linear regression `rLinearModel` for frame/speed telemetry.
- `src/Characters/`:
  - `Goats/<GoatName>/`: Each of the 18 goat folders (`Aether`, `Alpine`, `Aurum`, `Bella`, `Dusty`, `Freckles`, `Ginger`, `Goliath`, `Hyperion`, `Luna`, `Obsidian`, `Patches`, `Quicksilver`, `Ruby`, `Shadow`, `Snowy`, `Thunder`, `Willow`) is finalized into a retained folder containing `index.tsx` (consolidated description, biometric dimensions, Froude gait frequencies, audio parameters, animation metadata, `<NAME>_DATA`, plus `resolveGoatHexPalette`/`renderSnowy`/`renderThunder` in `Snowy` and `Thunder`) and uppercase `AGENTS.md`.
  - `Riders/<RiderName>/`: Each core rider folder (`Alexander`, `Ky`, `Steven`) is finalized into a retained folder containing `index.tsx` (`RIDER_DESCRIPTION`, `RIDER_DIMENSIONS`, `RIDER_ANIMATION_SPECS`, `RIDER_ANIMATIONS`, `<NAME>_DATA`) and uppercase `AGENTS.md`, while `Riders/index.ts` combines them with the 33 `GENERATED_RIDERS` and Generic `pov` entry.
- `src/System/Registry/`:
  - `Characters/Goats/`: Full 18-goat registry (16 standard + 2 premium), imperial-to-SI biometric dimension parsing, Froude stride kinematics, and `verifyGoatRegistryIntegrity()` wired into `GameBootManager` POST.
  - `Characters/Riders/`: Full 37-rider registry (3 core + 33 roster + Generic POV), imperial height parsing, camera perspective mode queries (`POV`/`Rider`), Babylon-free verification, and `verifyRiderRegistryIntegrity()`.
  - `UI/`: Full screen & view registry (`Landing_Page/`, `Rider_Selection/`, `Goat_Selection/`, `Ads/Interstitial_Ad/`, `Play_Area/`, `Game_Over/`, `Screen_Reader/`) governing scroll policies, portal centering, DOM IDs, visual options catalog, and `verifyUiRegistryIntegrity()`.
  - `Sound/` (`SFX/`, `BGM/`, `HD/`): Registers Sabine acoustic environments, 9-band EQ, panner & compressor telemetry, BGM track modes & scale archetypes, HD DSP capabilities, and `verifySoundRegistryIntegrity()`.
  - `Visuals/` (`Animations/`, `Resolutions/`): Registers 10 visual rendering/color modes, gait profiles, `SD`..`8192K` resolutions + 7 quality scales, and `verifyVisualsRegistryIntegrity()`.
  - `AI/In-Game/`: Registers 18 deterministic In-Game AI modules, 8-lane `DRIFT_GUARD_CONFIG`, goat size calibration, gait/breed/temperament lookups, and `verifyAiInGameRegistryIntegrity()`.
  - `Hardware_Virtualization/`: Registers `CPU`, `RAM`, `Video_Card`, `Sound_Card`, `GPU` descriptors, `createVirtualHardwareProfile()`, and `verifyHardwareVirtualizationRegistry()`.
- `src/System/Maintenance/`:
  - `Version/`: SemVer parsing/comparison (`1.0.7`), compatibility guards, and `SYSTEM_VERSION_MANIFEST`.
  - `Updater/`: `Ping/` (RTT & jitter probes, exponential backoff), `Handshake/` (FNV-1a challenge/response & capability negotiation), `Validator/` (bundle size & relative-path manifest checks), and `runUpdaterPreflight()`.
  - `Engine/` & `General/`: `SystemMaintenanceEngine` diagnostic sweeps and `verifyMaintenanceSubsystem()` wired into `GameBootManager` POST.
- `src/System/AI/In-Game/Category/Pseudorandom_Functions/`:
  - `General/index.tsx`: Mulberry32 PRNG, Box-Muller Gaussian distribution, hash functions, and 1D smooth noise functions.
  - `Opponents/General/index.tsx`: Opponent AI trait profile generator, rubber-banding speed modifier, and reaction jitter.
  - `Opponents/index.tsx`: Arcade decision engine filtering in-lane/adjacent obstacles, lane shifts, speed adjustments, and hurdle jumping.
- `src/System/AI/In-Game/`:
  - `index.tsx`: Exports `resolvePlayerGoatModifiers(size)` for size-tier registry compatibility plus `resolveBiometricGoatKinematics(characteristics, rider)` powered by `src/System/Engine/Science/Physics/General` (SI limb pendulum length, thoracic ellipsoid volume mass, allometric rider weight coupling, Froude locomotion scaling, `units/s` jump velocity, and $54.0\text{ u/s}^2$ world gravity).
  - `Category/Accessibility/Narrations/Places/index.tsx`: Houses all 25 biome procedural telemetry seeds (`BIOME_SEEDS`) driven by `PLACES_ARRAY` and acoustics data, plus `generateLevelWelcomeMessage()` and `generateEnvironmentNarration()`.
  - `Category/Accessibility/Narrations/index.tsx`: Centralizes `generateOpponentScanSummary()`, `generatePointGainAnnouncement()`, `generatePositionNarration()`, `generateHudNarration()`, `generateGoatInfoNarration()`, and `generateRiderDescriptionNarration()`.
  - `Category/Accessibility/index.tsx`: Exposes `accessibilityEngine` delegating all welcome, biome, position, HUD, goat, rider, and opponent scan narrations.
  - `Category/Sound/BGM/`: Procedurally resolves BGM track profiles (`resolveBgmSynthesisProfile`) and ambient harmonic drone frequencies (`resolveAmbientDroneProfile`).
  - `Category/Building_Blocks/Obstacles/`: Calibrated AI obstacle spawner (`spawnObstacleWithAI`) and physical collision/jump-clear/spatial-pan evaluator (`evaluateObstacleDetection`) backed by `OBSTACLE_SPECS` and `PhysicsCalculator`.
  - `Category/Levels/`: Algorithmic level progression and difficulty scaling mathematics (`calculateLevelParameters`).
  - `Category/Places/`: Geographical telemetry and biome environmental mapping (`resolvePlaceTelemetry`).
  - `Category/Sound/SFX/`: Spatial audio panning and Doppler sound effect calculations (`calculateSfxSpatialTelemetry`).
  - `Category/World/`: World environment topography and global physics scaling (`resolveWorldEnvironmentSpec`).
  - `Category/Items/`: Collectible treat items and speed bonus mechanics (`getCatalogItemSpec`).
  - `Category/Building_Blocks/Flooring/Accessibility/Radar/`: Audio radar scanning and surface flooring telemetry (`evaluateAudioRadarScan`).
  - `Category/DOM/`: Houses `AIDomCoordinator` coordinating screen activation, Escape key precedence (`modal` -> `menu_bar` -> `exit_to_menu`), adaptive Play Area portrait viewport plans, and toolbar-to-stage focus arbitration.
  - `Category/Keyboards_and_Controllers/`: Contains `Keyboard/Primary/` and `Keyboard/Secondary/` directly linked to `DefaultLayout` and `SecondaryLayout`, providing `evaluateContinuousControlInput`, `resolveDiscreteKeyboardCommand`, and `getControlHintsForLayout`.
  - `Category/UI/`: Unified governance modules (`Interstitial_Ad/`, `Rider_Selection_Screen/`, `Goat_Selection_Screen/`, `Play_Area/`, `Menu_Bar/`, `Modal/`) replacing hardcoded component constants, visual-preference transition rules, HUD formatting, rider-goat compatibility checks, and modal/ad copy.
- `src/System/Dom/`:
  - `General/index.tsx`: Defines `DOM_ELEMENT_IDS`, `GAME_SCROLL_GUARD_KEYS`, `INTERACTIVE_FORM_TAG_NAMES`, `FOCUSABLE_ELEMENT_SELECTOR`, `getDomElementByIdSafe()`, `queryFocusableDescendants()`, and `getViewportMetrics()`.
  - `Engine/General/index.tsx` & `Engine/index.tsx`: Full `DomEngine`, `DomFocusCoordinator`, `DomScrollLockController`, `syncDocumentScreenTitle()`, and `focusGameStageSafely()`.
  - `index.tsx`: Centralizes `isEditableFormControl()`, `guardGameKeyScrolling()`, `restoreGameFocus()`, `releaseToolbarControlFocus()`, and `handoffPointerToGameStage()`.
- `src/World/_Wildcard_/Levels/`:
  - `General/index.tsx`: Mathematical configuration engine supporting 400 distinct levels, environment themes, spawn intervals, path curve multipliers, and AI-delegated obstacle generation.
  - `index.tsx`: Unified level configuration loader exporting `getLevelConfig(levelNumber: number)`.
- `src/System/Sound/`:
  - `Engine/`: Sound subsystem core with Master Dynamics Compressor and Master Volume Gain node.
  - `BGM/Original_Procedural_Track/`: Dedicated folder restoring GitHub `main` pure procedural ambient track behavior (default — eliminates overlapping ascending arpeggio tones).
  - `BGM/Biome_Scale_Synth_Track/`: Dedicated folder preserving the optional stepped biome scale synth track wired to `Category/Sound/BGM`.
  - `BGM/BGMManager.ts`: Coordinates dedicated BGM track folders without hardcoded note tables.
  - `SFX/SFXManager.ts`: Default master volume `0.95` (95%), multi-frequency vocal cord bleats, Sabine + surface-impedance clop filtering (`hardness`, `grainHz`, `porosity`), biometric Froude dual-thump gallop timing (`calculateBiometricGallopRhythm` with `[24, 180] Hz` pitch range & `[42, 420] ms` dual offset), kinetic landing thumps (`playLandingClop`), countdown ticks, and obstacle panning.
  - `TTS/TTSService.ts`: Screen reader speech synthesis with generation guard, `onCancel` lifecycle hook, and safe cancellation.
- `src/System/Visuals/`:
  - `Runtimes/` (under `Visuals/Resolution/Runtimes/`, `Visuals/Animations/Runtimes/`, `AI/In-Game/Runtimes/`, `AI/Category/Runtimes/`, `Sound/DSP/Runtimes/`, and `Dom/Engine/Runtimes/`): Domain-specialized `C`, `C++`, `C#`, `Rust`, `Go`, `R`, and compiled binary `WebAssembly` v1 pipelines wired directly into `Renderer.ts`, `PredictorEngine.ts`, `SFXManager.ts`/`BGMManager.ts`/`TTSService.ts`, `DomEngine`, and `AIDomCoordinator`.
- `src/System/Logic/`:
  - `useGameEngine.ts`: Delta-t normalized physics engine (`dtSec`, `dtFrames60`), 120 ms jump input latch buffering, WebAssembly-integrated monotonic gait phase ($\Delta\phi = f_{\text{stride}} \cdot \Delta t$) driving synchronized visual bob & hoofbeat cycles, React StrictMode-safe level intro & 6.5s welcome watchdog, paced 3-second countdown, immediate arrow-key lane steering, AI obstacle detection & ambient harmonics, Standard & Secondary multi-tap key bindings, `AssemblyRuntimeGovernor` + `PythonVariantEngine` + `RustEngineStabilizer` + `GoEnginePipeline` + `REngineAnalyzer`, and `IndexedDBStore` persistence.

## Controls & Menu Bar Architecture
- **Menu Bar (`PlayAreaView.tsx` above `.HUD_Bar`):** Organized into three top-level menus + Exit:
  - **Visuals Preferences:** Dimension/Style (`2-D`, `3-D`, `2-D/3-D Mix`, `Simulated 3-D`, `Polygons`, `Pixelations` [Full Color default + `Dot Matrix` toggle]) and Color (`Full Color`, dedicated `Grayscale`, `Monochrome` phosphor sub-options, `High Contrast`).
  - **Toolbox:** Houses the `Sound` submenu (`Master Volume` slider defaulting to `95%`, `BGM Track` toggle, `Points Audio ON/OFF`) and `Keyboard Layout` toggle (`Standard`/`Secondary`).
  - **View:** Houses the `POV` / `Rider View` switch.
- **Standard Layout:** `a-a` Place Info, `a-a-a` Position Info, `3` HUD Info, `r` Goat Info, `Shift+R` Rider Description, `[` Decrease/Stop Cruise, `]` Increase Cruise, `s` Bleat, `o` Opponents, `v` View Toggle, `Shift+7` Pause/Resume, `Escape` Exit.
- **Secondary Layout:** `u-u` Place Info, `u-u-u` Position Info, `j` Bleat (`s` brakes only), shared `r` / `Shift+R`, `[` / `]`, `3`, `o`, `v`, `Shift+7`, `Escape`.

## View Layouts & Scrollbar Support
- **Landing Page (`src/System/components/LandingPage.tsx`):** Version `1.0.7`, supports scroll bars (`overflow-y-auto`), uses relative `./` header links, and removes footer download links.
- **Rider Selection (`src/System/components/RiderSelectionScreen.tsx`):** 37 riders (36 unique named characters + Generic POV). Supports scroll bars (`overflow-y-auto`).
- **Goat Selection (`src/System/UI/Goat_Selection/GoatSelectionScreen.tsx`):** 16 base + 2 unlockable goats. Supports scroll bars (`overflow-y-auto`).
- **Interstitial Ad (`src/System/components/InterstitialAd.tsx`):** Portal-mounted centered modal governed by `computeInterstitialViewportGeometry()` and `computeInterstitialProgress()` (`grid place-items-center` inside `100dvh`, symmetric outer gutters, monotonic progress bar, scroll lock, Tab focus trap, Escape dismissal), quiet for screen readers (zero TTS / zero `aria-live`), restoring focus to `#game-container` on close.
- **Play Area (`src/System/UI/Play_Area/PlayAreaView.tsx`):** Focused non-scrollable play area (`overflow-hidden`) with Menu Bar above HUD.

## Production Bundle Structure (`Goat_Ride_Adventure/`)
- `index.html` (`<title>Goat Ride Adventure</title>`, `<meta name="keywords" content="Goat, Ride, Adventure">` exclusively inside root/bundle `index.html`, relative `./` base paths)
- `Assets/index.html` (noindex directory guard without `keywords` meta)
- `Assets/JS/index.js`, `Assets/JS/vendor.js`, & `Assets/JS/index.html`
- `Assets/CSS/style.css` & `Assets/CSS/index.html`
- Unused `public/portable/` removed on user confirmation so `dist/` ships strictly the compiled bundle.
- `public/AGENTS.md` and `public/Goat_Ride_Adventure/AGENTS.md` shields prevent bundle zeroing out without case collisions while `vite.config.ts` strips non-bundle copies from `dist/` and mirrors verified `dist/` builds into `public/Goat_Ride_Adventure/` for zero-Node `main` deployment via `.cpanel.yml` + `scripts/cpanel-deploy.sh`.

## Polyglot WebAssembly v1 Linear-Memory Kernels (`C11`, `C++20`, `C#`, & `WebAssembly`)
- `WasmAssembler.ts` compiles valid WebAssembly v1 binaries with exported `WebAssembly.Memory`, globals, loops, cross-function calls, memory load/store ops, and pure-WASM `sin`/`cos`/`exp`/`ln`.
- `PolyglotMathWasm.ts` <-> `math_science_kernel.c` (FNV-1a checksums, transcendental math, Froude biomechanics wired into `GallopAcoustics.ts` & `CWebAssemblyMathBridge`).
- `PolyglotGraphicsWasm.ts` <-> `graphics_audio_kernel.cpp` / `MathScienceKernel.cs` (path curvature, single & batch 3D projection, gait pose kinematics wired into `Renderer.ts`, `CppWasmBatchProjector`, & `CSharpWasmComputeBridge`).
- `PolyglotSoundWasm.ts` <-> `graphics_audio_kernel.cpp` / `MathScienceKernel.cs` (Sabine RT60, binaural panning, Doppler shift, Direct Form II Transposed Biquad, soft-clip limiter, procedural hoof-clop PCM synthesis wired into `ReverberationEngine.ts`, `BinauralPanner.ts`, & `Sound/DSP/Runtimes/{C,WebAssembly}.ts`). `SFXManager.ts` preserves exact pre-polyglot (`db759b77`) `setupReverb` (Sabine wet gain + fixed `0.38` feedback; `RAcousticFieldModeler` observational only with `[0.05, 20.0] s` range), `playAmbient` (`6.0/4.0/3.0 s`, octave for `freq < 150`), and full bandpass `playClop` synthesis.
