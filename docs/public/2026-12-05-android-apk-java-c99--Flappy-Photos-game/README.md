# Flappy C: a C99 game inside an Android app

This project asks a practical question: **how much of an Android game can be
portable C99 without recreating the Android platform from scratch?**

The answer is a deliberately thin split:

- C99 owns the game state, timing, input decisions, collision, score, and scene
  data, game event bits, and bird animation frame selection.
- Java owns Android lifecycle, touch dispatch, accessibility, Canvas drawing,
  read-only photo presentation, the local leaderboard, and audio playback.
- JNI carries only primitives and one direct frame buffer between them.

The result is a small Flappy-style game that can be read from both sides of the
boundary. It is not a game engine and it does not vendor raylib, stb, or another
large runtime. Those projects inform the C API design.

## Architecture

```mermaid
flowchart LR
    A["Android animation frame"] --> B["Java GameView"]
    B -->|"elapsed time + flap"| C["JNI bridge"]
    C --> D["C99 game core"]
    D -->|"packed GAME_FRAME"| C
    C -->|"direct ByteBuffer"| B
    B --> E["Canvas + accessibility"]
```

The core has no dependency on Android, JNI, the file system, a clock, or a
logger. It can be compiled and tested on the host.

```text
app/src/main/cpp/
├── include/flappy_game.h     # Small portable public API
├── game/flappy_game.c        # State, fixed-step update, collision, score
└── android/jni_bridge.c      # The only file that includes jni.h

app/src/main/java/com/dzharii/flappyc/
├── MainActivity.java         # Permission and Android entry point
├── GameView.java             # Animation, touch, Canvas, accessibility
├── NativeGame.java           # JNI ownership and frame decoding
├── PerformanceOverlay.java   # FPS, CPU, PSS memory, and persistence
├── PhotoBackground.java      # Read-only Camera media adapter and cursor
└── ScoreStore.java           # App-private top-five leaderboard
```

That separation is the central experiment: Android can remain a convenient
host while all game decisions stay portable.

Presentation assets are also deliberately separated from research artifacts:

```text
app/src/main/res/
├── drawable-nodpi/           # Native-resolution approved resources
└── raw/                      # Procedurally generated WAV cues

tools/
├── extract_terrain_tiles.py
└── generate_sfx.py
```

## The C API

The public game surface is intentionally small:

```c
int game_init(
    GAME_STATE *state,
    float width,
    float height,
    const GAME_CONFIG *config);

void game_resize(GAME_STATE *state, float width, float height);
void game_reset(GAME_STATE *state);
void game_step(GAME_STATE *state, float elapsed_seconds, bool flap);
void game_make_frame(const GAME_STATE *state, GAME_FRAME *frame);
```

Configuration and state begin safely from zero:

```c
GAME_STATE state = {0};

if (!game_init(&state, 1080.0f, 2340.0f, NULL)) {
    return EXIT_FAILURE;
}
```

This follows a useful pattern seen in raylib, sokol, and stb-influenced APIs:
plain value types, zero-friendly defaults, a short lifecycle, and hidden
implementation details. The naming is adapted to the project's C convention:
lowercase snake_case functions and uppercase `SNAKE_CASE` structure names.

## What belongs in C

The C core owns:

- ready, playing, and game-over state;
- the bird's velocity and position;
- pipe movement and deterministic gap selection;
- fixed-step simulation;
- collision decisions;
- score;
- the neutral frame description consumed by any renderer.

It does not know that the app is running on Android. A call to `game_step` means
the same thing in a host test, emulator, or physical phone.

The update loop uses a fixed 1/120-second step:

```c
state->accumulator += elapsed_seconds;

while (state->accumulator >= GAME_FIXED_STEP_SECONDS
       && state->status == GAME_STATUS_PLAYING) {
    game_step_once(state);
    state->accumulator -= GAME_FIXED_STEP_SECONDS;
}
```

Java supplies the elapsed time. C never sleeps and never reads a wall clock, so
the simulation can be replayed deterministically.

## What remains in Java

Java remains where the Android platform already provides useful, stable
infrastructure:

- Activity lifecycle.
- Touch and animation callbacks.
- Canvas drawing.
- Screen metrics and density.
- Accessibility descriptions and announcements.
- Ownership of the native handle and direct buffer.
- Runtime photo permission, MediaStore access, and cursor state.
- App-private leaderboard persistence.

This is not a failure of the C-first goal. These are adapter responsibilities.
Keeping them in Java avoids spreading Android types through the game engine and
makes the C layer reusable in a different host.

## Camera-photo background

Photo access is opt-in. The app queries only image rows whose `MediaStore`
relative path is exactly `DCIM/Camera/` and never writes media content.

When access is unavailable, the grant button remains visible and the generated
pixel-art background continues to run. After permission is granted, the app:

- sorts Camera photos newest to oldest;
- resumes with the photo after the last displayed MediaStore ID;
- wraps to the newest photo at the end;
- keeps at most the current and upcoming decoded bitmaps in memory;
- freezes photo movement while C reports `READY` or `GAME_OVER`;
- draws the next photo immediately beside the current photo;
- moves that connected strip right-to-left only while C reports `PLAYING`;
- recycles the outgoing bitmap after it leaves the viewport.

The photo is center-cropped to the portrait playfield. A dark scrim, translucent
clouds, sprite outlines, and text shadows preserve contrast over bright or dark
photographs.

The app stores only the numeric last-viewed MediaStore ID. It does not copy
personal photos, filenames, paths, EXIF values, or thumbnails into the project.
See [research/GALLERY_PRIVACY.md](research/GALLERY_PRIVACY.md).

## Local leaderboard

After C reports a completed run, Java records the five highest non-zero scores
in app-private preferences. The best runs appear in the game-over panel. C
continues to own collision and score decisions; Android storage only persists
the completed result.

## Performance drawer

The upper-left `PERF / LIVE` drawer shows:

- rendered frames per second;
- normalized process CPU percentage;
- total Android PSS memory in MB;
- a compact sparkline for each metric.

Tap `HIDE` to collapse it to `PERF +`; tap that control to expand it again.
The first launch opens the drawer by default, and the current state persists
across app restarts. CPU and memory are Android platform metrics, so this
adapter remains in Java rather than adding host-specific measurement code to
the portable C core.

## The JNI boundary

The project avoids JNI callbacks, Java class lookup during each frame, and
multiple getters for individual values.

Each frame crosses the boundary once:

```java
Frame step(float elapsedSeconds, boolean flap) {
    nativeStep(
        handle,
        elapsedSeconds,
        flap,
        frameBuffer,
        frameBuffer.capacity());
    // Decode the returned GAME_FRAME from the direct buffer.
}
```

The direct buffer contains a fixed `GAME_FRAME`:

```c
typedef struct GAME_FRAME {
    float bird_x;
    float bird_y;
    float bird_radius;
    float pipe_x;
    float pipe_width;
    float pipe_gap_y;
    float pipe_gap_height;
    float ground_y;
    int32_t score;
    int32_t status;
    int32_t event_bits;
    int32_t bird_frame;
} GAME_FRAME;
```

The JNI adapter builds this value on the stack and copies it into Java-owned
memory. C never stores a reference to the Java buffer, and Java never receives a
pointer into C state.

The 48-byte frame also carries C-owned event bits for start, flap, score, and
hit, plus a deterministic bird sprite-frame index. Java responds to these
events with SoundPool and draws the selected frame; it does not infer sound or
animation decisions by comparing wall-clock Java state.

## Toolchain

| Concern | Selection |
| --- | --- |
| Language | C99 |
| Java host | Java 17 |
| Build | Gradle 9.6.0 + Gradle wrapper |
| Android integration | AGP 9.5.3 |
| Native compiler | Android NDK r30 |
| Native build | CMake 3.22.1 |
| Android target | API 34 |
| Architectures | arm64-v8a and x86_64 |
| UI automation | Maestro 2.13 |
| Pixel-art processing | Python 3 standard library |
| Audio format | Mono 24 kHz, 16-bit PCM WAV |

Android Studio is not required. The SDK, NDK, CMake, JDK, Gradle, emulator, and
Maestro are user-local tools.

## Build the project

Run the portable C tests first:

```sh
./tools/test-c.sh
```

The script compiles the core as strict C99 with host `-Werror`, AddressSanitizer,
and UndefinedBehaviorSanitizer. These tests do not load Android or JNI.

Build the Android debug APK:

```sh
python3 tools/generate_sfx.py
./gradlew assembleDebug
```

CMake builds two shared libraries:

```text
lib/arm64-v8a/libflappyandroid.so
lib/x86_64/libflappyandroid.so
```

The APK is written to:

```text
app/build/outputs/apk/debug/app-debug.apk
```

Lint remains useful for the Java adapter:

```sh
./gradlew lintDebug
```

## Release package and download page

The release workflow signs the APK and assembles a small GitHub Pages-ready
bundle:

```sh
./tools/publish-release.sh
```

Equivalent entry points:

```powershell
pwsh -NoProfile -File tools/publish-release.ps1
```

```bat
tools\publish-release.cmd
```

The first run generates a private keystore under the user's home directory:

```text
~/.local/share/flappy-photos-signing/
```

The keystore and password properties are intentionally outside the repository.
Back them up securely; Android updates must use the same signing certificate.

The publish result is:

```text
publish/
├── apk/flappy-photos-v1.0.0.apk
├── assets/flappy-photos-icon.png
├── CHECKSUMS.sha256
├── SIGNATURE.txt
├── index.html
└── README.md
```

`index.html` uses a relative download link and contains concise Android install
steps, privacy notes, the supported Android version, and the APK's SHA-256.
Copy the contents of `publish/` to the GitHub Pages source selected for the
repository or upload them manually to the chosen static host.

Verify the package:

```sh
cd publish
sha256sum -c CHECKSUMS.sha256
```

The app target is Android 14 / API 34 and later.

## Artwork and sound

The scene now combines generated visual direction with deterministic local
processing:

- a four-frame 96 x 24 bird animation sheet;
- a 180 x 320 portrait background;
- optional Camera-folder photographs read through `MediaStore`;
- a 40 x 12 mossy obstacle cap;
- a 32 x 16 repeatable obstacle body;
- 16 x 16 ground surface and fill tiles;
- flap, score, hit, and start WAV cues.

The bird source was generated in ChatGPT, revised once, and converted to an
exact 24 x 24 native canvas with binary alpha and eight exact palette colors.
The Java renderer animates the four frames while preserving nearest-neighbor
pixel edges.

The sound effects are generated locally by `tools/generate_sfx.py`. They are
small, deterministic, and do not depend on third-party audio licensing. The
project's sound research still records CC0 sample candidates for future
comparison.

See `research/ASSET_PROVENANCE.md` for source and licensing boundaries.

## Emulator-first workflow

Start the existing API 34 AVD:

```sh
emulator -avd api34-fast
```

Install and launch the APK:

```sh
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk
adb -s emulator-5554 shell am start \
  -n com.dzharii.flappyc/.MainActivity
```

Run the Maestro smoke flow:

```sh
MAESTRO_CLI_NO_ANALYTICS=1 \
MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
maestro test --device emulator-5554 tests/smoke.yaml
```

The flow launches the app, locates `Tap to flap`, performs a tap, and captures
the resulting screen. It exercises the Java, JNI, C update, and Android drawing
path together.

## Physical-phone workflow

List the connected devices:

```sh
adb devices -l
```

Use the physical device serial in place of `SERIAL`:

```sh
adb -s SERIAL install -r app/build/outputs/apk/debug/app-debug.apk
adb -s SERIAL shell am start \
  -n com.dzharii.flappyc/.MainActivity

MAESTRO_CLI_NO_ANALYTICS=1 \
MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
maestro test --device SERIAL tests/smoke.yaml
```

The emulator verifies the x86_64 native library and the common Android path.
The phone verifies the arm64-v8a library, vendor graphics stack, and the actual
deployment target.

## What the research changed

The design drew concrete lessons from mature C APIs:

| Reference | Adopted idea | Adaptation in this project |
| --- | --- | --- |
| raylib | Small value types and a short game lifecycle | `GAME_FRAME`, `game_init`, `game_step` |
| raylib | Platform code isolated in a separate module | Only `jni_bridge.c` sees Android |
| stb | Small public surface and overridable assumptions | Fixed caller-visible types, ordinary multi-file layout |
| sokol | Descriptor values where zero means default | `{0}` selects `GAME_CONFIG` defaults |
| SDL | Portable API behind a platform adapter | Java supplies time and input; C returns scene values |

The research also ruled out copying raylib's complete Android runtime. Its
NativeActivity path is useful as a reference, but it moves lifecycle and input
ownership into C. That is more native than this experiment needs.

See [RESEARCH.md](RESEARCH.md) for the evaluated alternatives, exact source
references, version decisions, and licensing notes. See [AGENTS.md](AGENTS.md)
for the durable coding and environment rules.

## Why not use a native graphics framework?

A C rendering framework would move more lines of code into C, but not
necessarily improve the core experiment. It would also add a native window
lifecycle, renderer, packaging model, and framework-specific API.

This project chooses the smallest boundary that still answers the important
questions:

- Can game decisions remain portable and understandable in C99?
- Can Java be reduced to an Android adapter?
- Can JNI remain flat, bounded, and easy to reason about?
- Can the same game core run under host tests, an emulator, and a phone?

For this prototype, yes. A native renderer becomes worthwhile later if the
project adds GPU work, a native asset pipeline, or a platform-independent
renderer.

## Project limits

- The game uses a minimal Canvas renderer rather than production game assets.
- The C frame format is deliberately fixed and documented.
- The current Android target is API 34, matching the physical phone.
- No third-party C code is vendored.
- Persistent project rules and tool versions live in `AGENTS.md`.
- Release signing secrets remain outside the repository.

The important result is not a framework. It is a repeatable, inspectable split
between portable C game decisions and a small Android host.
