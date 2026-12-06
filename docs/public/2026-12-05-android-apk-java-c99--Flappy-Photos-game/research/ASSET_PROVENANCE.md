# Asset provenance

## Production visual assets

The following files in `app/src/main/res/drawable-nodpi/` are the normalized
production derivatives of original images generated during development:

| Resource | Source artifact |
| --- | --- |
| `bird_flap_sheet.png` | four-pose bird sheet, normalized to 96 x 24 |
| `game_background.png` | portrait scene, normalized to 180 x 320 |
| `obstacle_cap.png` | terrain-sheet cap, normalized to 40 x 12 |
| `obstacle_body.png` | terrain-sheet body, normalized to 32 x 16 |
| `ground_surface.png` | terrain-sheet surface, normalized to 16 x 16 |
| `ground_fill.png` | terrain-sheet fill, normalized to 16 x 16 |

The public source snapshot includes these reviewed production resources only.
Raw generation files, enlarged inspection previews, browser interaction logs,
and development screenshots are intentionally omitted.

Generated-image rights depend on the terms applicable to the user's ChatGPT
account and the content of the prompt. This project does not claim that
generation removes the need to avoid protected characters, logos, or copied
art. The bird is an original turquoise woodland design rather than a
reproduction of a named game character.

## Audio

The APK contains four original procedural WAV cues:

- `flap.wav`
- `score.wav`
- `hit.wav`
- `start.wav`

They are generated deterministically by `tools/generate_sfx.py` from original
oscillator/noise code and do not include third-party recordings. The generated
files are mono, 24 kHz, 16-bit PCM.

## Audio research references not shipped

The following sources were evaluated for CC0/sample alternatives and are not
included in the APK:

- FrogPog, Chiptune SFX Pack, CC0  
  `https://opengameart.org/content/chiptune-sfx-pack`
- Julie Damsgaard, Various Sound Effects  
  `https://opengameart.org/content/various-sound-effects-0`
- MoxieCat, 8-bit Platformer SFX  
  `https://opengameart.org/content/8-bit-platformer-sfx-0`
- Kenney, Impact Sounds, CC0  
  `https://kenney.nl/assets/impact-sounds`
- Kenney, Interface Sounds, CC0  
  `https://kenney.nl/assets/interface-sounds`

If a reference sound is adopted later, add its exact filename, author, source
page, license page, and any required attribution before copying it into
`app/src/main/res/`.

