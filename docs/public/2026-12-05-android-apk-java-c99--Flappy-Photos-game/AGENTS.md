# C99 Android project instructions

## Scope

These instructions apply to this repository and all of its subdirectories.

## Product and experiment

- Rewrite the Flappy-style game so portable C99 owns the game state and every
  game decision.
- Keep Java only as the Android adapter: lifecycle, touch delivery, Canvas
  presentation, accessibility, and JNI ownership.
- Match the connected `SM-S901U` baseline: Android 14, API 34, arm64-v8a.
- Build an x86_64 variant for the KVM emulator and the arm64-v8a variant for
  the physical phone.
- Do not require Android Studio. Gradle, the Android SDK, NDK, ADB, and Maestro
  are the supported workflow.
- Java may own immutable presentation resources: Canvas Bitmap drawing,
  accessibility, gallery presentation, preferences, and SoundPool playback.
  C remains the source of game state and game decisions.
- A photo-backed background is a presentation feature, not a C game-state
  feature. Java may select, decode, persist the cursor for, and draw photos.
- Read only images from the Android Camera folder through `MediaStore`. Never
  insert, update, delete, rename, or otherwise modify media items.

## C style and architecture

- Compile the portable core as C99 with `-Wall -Wextra -Wpedantic`.
- Use lowercase `snake_case` for functions, variables, and files.
- Use module prefixes for public functions, for example `game_init` and
  `game_step`.
- Use uppercase `SNAKE_CASE` for structure and enum type names, for example
  `GAME_STATE`, `GAME_FRAME`, and `GAME_STATUS`.
- Zero initialization is the default: `GAME_STATE state = {0};`.
- Prefer flat, value-like structures. Pass small values by value.
- Keep all engine-owned memory fixed size and predictable. The core never opens
  files, logs, loads assets, calls JNI, or calls Android APIs.
- Prefer caller-provided memory to hidden allocations. The one exception is the
  JNI adapter's opaque native handle, which is allocated once at creation and
  released explicitly.
- Keep private helpers `static`. Export only a small, coherent public header.
- Use a fixed timestep. The host supplies elapsed time; the core never reads a
  wall clock or sleeps.
- Java and native code run on one Android UI-thread-driven path. The core does
  not call back into Java.
- A direct `ByteBuffer` is the frame boundary. C writes one packed `GAME_FRAME`;
  Java reads it. JNI crosses once per frame.
- C emits start/flap/score/hit event bits and the bird sprite frame in
  `GAME_FRAME`. Java consumes these presentation requests; it does not infer
  sound or animation decisions from wall-clock time.
- Preserve a deterministic testable core. The same input and elapsed time must
  produce the same state.

## Selection policy

- Prefer simplicity, development speed, small files, and conventional mature
  tools.
- Compare at least five credible alternatives for significant architectural
  decisions when five exist.
- Select based on tradeoffs, maintenance, source clarity, and suitability to the
  physical target. Do not choose novelty for its own sake.
- Avoid third-party runtime dependencies unless the benefit clearly exceeds the
  added ownership, portability, and licensing cost.
- Record significant tool, design, and compatibility decisions in
  `RESEARCH.md` and this file.

## Selected native toolchain

| Tool | Version |
| --- | --- |
| JDK | 17.0.21.1+2 |
| Gradle | 9.6.0 |
| Android Gradle Plugin | 9.5.3 |
| Android NDK | r30 / 30.0.16248370 |
| CMake | 3.22.1 |
| Android SDK platform | API 34 |
| Android Build-Tools | 36.0.0 |
| Maestro | 2.13.0 |
| Asset generation source | ChatGPT image generation |
| Image/audio processing | Python 3 standard library |

The Android plugin, NDK, and CMake versions are pinned in Gradle. Build the
portable core independently with the host C compiler before building an APK.

## Build and verification

```sh
./tools/test-c.sh
python3 tools/generate_sfx.py
./gradlew assembleDebug
./gradlew lintDebug
emulator -avd api34-fast
MAESTRO_CLI_NO_ANALYTICS=1 \
MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
maestro test --device emulator-5554 tests/smoke.yaml
```

For a signed publish bundle:

```sh
./tools/publish-release.sh
# or:
pwsh -NoProfile -File tools/publish-release.ps1
# or on Windows:
tools\publish-release.cmd
```

The release keystore and password properties live outside the repository under
`~/.local/share/flappy-photos-signing/`. Never commit or publish the key files.

For the phone, replace `SERIAL` with the value from `adb devices -l`:

```sh
adb -s SERIAL install -r app/build/outputs/apk/debug/app-debug.apk
adb -s SERIAL shell am start -n com.dzharii.flappyc/.MainActivity
```

Always run the C core tests before Android tests. Test the emulator before the
physical device. Keep native crashes inspectable with symbols in debug builds.

## Third-party source policy

- raylib, stb, sokol, and SDL are architecture references, not vendored
  dependencies in this project.
- Do not paste code from an external repository without recording its exact
  source, version, and license.
- Prefer rewriting a small API convention rather than importing a framework.
- Keep credentials, tokens, private device identifiers, and unrelated user
  data out of the repository.
- Keep normalized production resources in `app/src/main/res/` and record their
  source summary under `research/ASSET_PROVENANCE.md`. This public source
  snapshot intentionally omits raw image-generation sessions and previews.
- The shipped WAV files are procedurally generated by
  `tools/generate_sfx.py`. Researched CC0 samples are references only unless a
  specific file and attribution are later added explicitly.
- Store the game-ready resource copies in `app/src/main/res/`; keep the
  research originals and inspection previews under `research/assets/`.
- Store only MediaStore media IDs in app preferences. Do not copy personal
  photos, file paths, names, EXIF data, or thumbnails into the repository.

## Presentation resource conventions

- Bird artwork uses a 96 x 24 sheet with four 24 x 24 frames.
- The static background is 180 x 320 and matches the portrait native canvas.
- Obstacle cap: 40 x 12. Obstacle body: 32 x 16. Ground tiles: 16 x 16.
- Production PNG resources use binary alpha and exact palette values where
  transparency is required.
- Java draws bitmaps with filtering disabled so native pixels remain sharp.
- Sound cues are short mono PCM WAV files and are played through one
  `SoundPool`.
- Camera photos form a continuous right-to-left film: the next photo is drawn
  adjacent to the current one, movement advances only while C reports
  `GAME_STATUS_PLAYING`, and ready/game-over states remain still.
- The built-in 180 x 320 pixel-art background is the no-permission, empty,
  undecodable-media, and permission-revoked fallback.
- Draw a dark photo scrim, translucent clouds, dark sprite outlines, and text
  shadows so gameplay remains readable over arbitrary camera images.
- The local leaderboard is limited to the five highest non-zero completed runs.
- The performance drawer defaults to expanded, remains tap-collapsible, and
  stores only its boolean open/closed state in app preferences.
- Release app ID remains `com.dzharii.flappyc`, app display name is
  `Flappy Photos`, and release version is `1.0.0`.
- Distribution output is `publish/`: signed APK, checksum, signature report,
  icon, installation page, and publishing notes.
