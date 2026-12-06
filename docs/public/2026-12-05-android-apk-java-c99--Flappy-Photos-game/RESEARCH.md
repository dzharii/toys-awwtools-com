# Modern C99 on Android: research notes

## Question

How can an Android game keep its decisions in clear, portable C99 while using
the platform where Android already provides a mature implementation?

The answer used here is to keep the game core independent of Android and route
one frame through JNI. Java owns Android lifecycle and Canvas drawing; C owns
state, fixed-step updates, collision, scoring, and scene values.

## Source-derived design rules

The following projects informed the style. No source is vendored.

### raylib 6.2

Official sources:

- [`src/raylib.h`](https://raw.githubusercontent.com/raysan5/raylib/6.2/src/raylib.h)
- [`src/rcore.c`](https://raw.githubusercontent.com/raysan5/raylib/6.2/src/rcore.c)
- [`src/platforms/rcore_android.c`](https://raw.githubusercontent.com/raysan5/raylib/6.2/src/platforms/rcore_android.c)
- [`src/CMakeLists.txt`](https://raw.githubusercontent.com/raysan5/raylib/6.2/src/CMakeLists.txt)
- [`examples/core/core_basic_window.c`](https://raw.githubusercontent.com/raysan5/raylib/6.2/examples/core/core_basic_window.c)

Useful patterns:

- Small, plain value types are passed by value.
- A module exposes a simple lifecycle: initialize, update/draw, close.
- Module state and platform state start from zero.
- Android-specific code is isolated behind the platform boundary.
- Private helpers and platform callbacks stay `static`.

Important difference: raylib's own Android backend uses `NativeActivity` and
`android_native_app_glue`. This project does not copy that runtime. It uses the
same separation principle with Java as the lifecycle adapter.

Raylib 6.2 is licensed under a zlib/libpng-style license. It is used only as an
architecture and API-style reference here.

### stb

Official sources:

- [`README.md`](https://raw.githubusercontent.com/nothings/stb/master/README.md)
- [`docs/stb_howto.txt`](https://raw.githubusercontent.com/nothings/stb/master/docs/stb_howto.txt)
- [`stb_image.h`](https://raw.githubusercontent.com/nothings/stb/master/stb_image.h)
- [`stb_ds.h`](https://raw.githubusercontent.com/nothings/stb/master/stb_ds.h)

Useful patterns:

- A short public API with module-prefixed internals.
- Caller-overridable allocation functions.
- Optional file I/O removal and memory-first APIs.
- One implementation macro and a static-export option.

This project adopts caller-owned state and an ordinary multi-file build rather
than the single-header implementation macro. The latter is useful for
distribution, but it makes this learning project less direct to navigate.

The stb README describes its files as public domain or MIT licensed. No stb
code is included in the project.

### sokol

The
[`clear-sapp.c`](https://raw.githubusercontent.com/floooh/sokol-samples/master/sapp/clear-sapp.c)
sample demonstrates two useful descriptor patterns:

- Zero fields mean "use the default."
- Lifecycle callbacks form a small host boundary.

This project uses zero-default configuration and Java-hosted frame progression,
but it does not use sokol's `main` ownership or graphics runtime.

### SDL

SDL's stable platform-abstraction role is the useful concept: the portable side
consumes input and timing supplied by a platform adapter. The actual SDL runtime
would be larger than this experiment requires, so it is a reference rather
than a dependency.

## Evaluated Android boundaries

| Boundary | Benefit | Cost |
| --- | --- | --- |
| `NativeActivity` + EGL/GLES | Fewer Java/JNI crossings | More native lifecycle, input, asset, and crash-debugging work |
| **Java `View` + JNI C core** | Mature Android UI host with portable game logic | One boundary and one render-frame translation |
| Java Canvas + native logic | Easiest rendering adapter | Similar JNI boundary with Canvas draw overhead |
| C callbacks into Java | Direct native event delivery | Leaks `JNIEnv` and threading into the engine |
| Vulkan plus native app | Full native graphics control | Disproportionate complexity for this game |

The selected boundary is Java `View` plus JNI C core. A single direct
`ByteBuffer` carries the packed `GAME_FRAME`; the engine never receives a
`JNIEnv`, Java object, or Android type.

## Public C shape

The public core consists of:

```c
int game_init(GAME_STATE *state, float width, float height,
              const GAME_CONFIG *config);
void game_resize(GAME_STATE *state, float width, float height);
void game_reset(GAME_STATE *state);
void game_step(GAME_STATE *state, float elapsed_seconds, bool flap);
void game_make_frame(const GAME_STATE *state, GAME_FRAME *frame);
```

`GAME_STATE` is owned by the JNI adapter. `GAME_FRAME` is a plain fixed-size
value. A `{0}` config selects documented defaults, mirroring the ergonomic
descriptor pattern seen in sokol and the zeroed module state seen in raylib.

## Timing, memory, and threading

- C updates at a fixed 1/120-second step.
- Java's animation callback supplies elapsed time.
- A 100 ms elapsed-time clamp prevents a tab switch from creating a large
  update burst.
- The JNI adapter performs one allocation at creation and releases it in
  `destroy`.
- The frame uses a direct buffer owned by Java; C does not retain it.
- The current UI path is single-threaded. Java does not call into C from a
  worker while another C call is active.
- The deterministic core can run with host sanitizers without Android.

## Build decision

Use Android NDK r30 LTS, CMake 3.22.1, and Gradle's `externalNativeBuild`.
`cmake` builds the portable core as a static C99 library and `jni_bridge.c` as a
shared `flappyandroid` library. The APK includes arm64-v8a for the phone and
x86_64 for the emulator.

NDK r31 is in beta, so it is not part of this project. CMake 3.22.1 is
explicitly pinned because the Android SDK can otherwise select an older
default from a broad installed set.

## C99 ownership experiment

The current C/Java split was re-evaluated after the app gained photos, audio,
animation, a leaderboard, and release packaging.

Adopted in C:

- start/flap/score/hit event decisions;
- one-frame event masks in `GAME_FRAME`;
- deterministic flap animation timing and sprite-frame selection;
- physics, collision, score, fixed timestep, and random pipe placement.

Kept in Java:

- `MediaStore` permission/query lifecycle;
- `ImageDecoder` and Bitmap memory management;
- gallery cursor and app-private preferences;
- Canvas drawing and Android accessibility;
- FPS, process CPU, and Android PSS sampling;
- `SoundPool` loading and playback;
- Activity and runtime permission UX.

This moves decisions that affect game meaning and presentation state into C
without pulling Android ownership rules into the portable core.

### Why stb_image is not vendored

Sean Barrett's `stb_image` 2.34 is a useful public-domain/MIT, single-header C
decoder for JPEG, PNG, TGA, BMP, PSD, GIF, HDR, and PNM. Its header permits
memory-based decoding and NEON/SIMD acceleration. However:

- the Camera source is `MediaStore`, so Android still owns URI access and
  permission checks;
- Samsung/Android Camera collections may contain HEIC or other formats that
  `stb_image` does not decode;
- Android `ImageDecoder` applies platform metadata and EXIF/orientation handling;
- vendoring an approximately 7,800-line security-sensitive decoder adds attack
  surface and update ownership for user-selected photos;
- the stb README warns that fixes to security-relevant bugs may take
  significant time and suggests Wuffs when security is the priority;
- the app already has a mature platform decoder and the feature is stable.

Therefore, vendoring `stb_image` would add C ownership without a demonstrated
benefit. It remains appropriate for a future controlled, pinned JPEG/PNG asset
pipeline if Java's decoder becomes a measured bottleneck.

The core should not open a camera URI, read a file, allocate a decoder, manage
an Android Bitmap, or call JNI. Keeping that boundary is more valuable than
maximizing C line count.

## Camera-photo background and permission boundary

The photo feature stays in Java because Android's permission manager,
`MediaStore`, `ImageDecoder`, and Canvas are platform presentation services.
The C engine receives no URI, file descriptor, bitmap, photo count, or
permission result.

Five alternatives were considered:

| Option | Decision reason |
| --- | --- |
| Broad `READ_MEDIA_IMAGES` with no folder filter | Rejected; reads more content than the feature needs |
| MediaStore query for the exact Camera relative path | Selected; read-only and limited to the requested folder |
| Photo Picker | Rejected for continuous cycling because it requires individual selections |
| Direct filesystem traversal | Rejected; scoped storage and portability problems |
| Camera capture API | Rejected; this feature views existing images and must not create them |

The cursor stores only a MediaStore ID. The app never stores file paths,
filenames, EXIF data, thumbnails, or image copies. Android controls media
permission, and the app performs no insert, update, or delete operations.

The generated pixel-art background remains the fallback for denied permission,
permission revocation, an empty Camera folder, and undecodable images. Photos
are rendered as adjacent film panels moving right-to-left, with only current
and next bitmaps retained. The outgoing bitmap is recycled after it leaves the
viewport, and presentation time advances only in the C `PLAYING` state.

## Release signing and static distribution

Android requires an APK to be digitally signed. For this directly distributed
APK, Gradle signs the release with a local PKCS12 keystore through
`signingConfigs.release`; `apksigner` verifies the v2 signature before the APK is
copied to `publish/`.

Alternatives considered:

| Option | Decision reason |
| --- | --- |
| Debug APK | Rejected for public distribution; uses a debug signing identity |
| Play App Signing / Android App Bundle | Appropriate for Play Store, but unnecessary for a manual APK page |
| Checked-in keystore | Rejected; exposes the signing secret |
| User-home keystore with release properties | Selected; keeps the repeatable key outside the repository |
| Unsigned release | Invalid for Android installation |

The download page is plain HTML/CSS with a relative APK link. GitHub Pages can
publish a branch root or `/docs`; the `publish/` folder can be copied into the
chosen source without hard-coded repository URLs.

Official references:

- Android app signing: https://developer.android.com/studio/publish/app-signing
- `apksigner`: https://developer.android.com/studio/command-line/apksigner
- GitHub Pages publishing source:
  https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## cwget catalog

The linked catalog at `https://cwget.awwtools.com/` currently exposes the stb
collection and a small client. Its own README labels parts of the catalog as
AI-generated and warns that information may be invalid. It is useful for
discovery, not as the source of truth for versions, licenses, or copied code.
This project verifies upstream repositories directly before adopting a
pattern.

## References

- [raylib repository](https://github.com/raysan5/raylib)
- [raylib 6.2 license](https://raw.githubusercontent.com/raysan5/raylib/6.2/LICENSE)
- [stb repository](https://github.com/nothings/stb)
- [sokol samples](https://github.com/floooh/sokol-samples)
- [SDL](https://www.libsdl.org/)
- [Android NDK CMake guide](https://developer.android.com/ndk/guides/cmake)
- [Android Gradle Plugin release notes](https://developer.android.com/build/releases/agp-9-5-0-release-notes)
- [Android CMake package manifest](https://dl.google.com/android/repository/repository2-3.xml)
