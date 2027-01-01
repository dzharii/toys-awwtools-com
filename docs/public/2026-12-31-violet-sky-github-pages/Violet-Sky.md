# Violet Sky | Release 1

## A00 | The last minute of the day

The viewer stands a step behind a few people on the near bank of a wide, still river. They have come to watch the sky change. The river widens here until it feels like a lake. The far shore is almost black. Tiny pools of apricot light suggest windows and a road winding away into the hills. Keep the place anonymous. No landmark, caption, credit, visible player timeline or promotional copy belongs in this view.

The picture should read in three passes. First the viewer can tell the time. Then they notice a point of light descending towards its reflection. Only after watching for a while do they catch a spectator shifting weight or the camera slipping closer to the water. The anticipation comes from watching those small events approach a conclusion. Midnight is the only time the sky takes the lead.

## B00 | Color, space and light

Compose in layers. At the top, use ink blue with scattered pinpoints in cool white and lavender. Vary their size and brightness. Reserve cross-shaped glints for a few stars. Build a broken, oblique ribbon of violet stardust with dark gaps between broad clouds. Preserve a darker pocket behind the type. Near the horizon let mulberry give way to a narrow peach-pink afterglow. Place several overlapping mountain ridges here, fading toward the distance. Leave the center lower than the banks to open a path into the picture.

In the main view the opposite shore sits roughly three fifths down the image. Water occupies the remaining two fifths. Break reflected lights into short horizontal slivers. Far ripples are fine and close together. Near ripples are wider and farther apart. Let purple remain visible in the darkest water so the silhouettes have a separate black value. The brightest small marks are meteor heads, window lights and sparks. The brightest sustained surface is the clock.

## C00 | The clock in the air

Center a 24-hour HH:MM display horizontally in the open sky, near 36% of frame height. Always show both hour digits. At midnight it reads 00:00. No seconds, AM/PM, blinking separator, counter or background panel. Use elegant, high-contrast serif numerals, fixed advance, luminous ivory faces, a cool lavender lower bevel, a thin dark contour and a soft plum shadow. Give the colon two steady points of light. The display should feel like polished lettering lit from above. Keep the movement to a small fraction of one digit. Let the lower edge pick up reflected color as the light changes.

Set the weekday, month and day above the numbers in spaced capitals. Place the year below between fine tapered rules with a small glint. Read the group top to bottom as TUESDAY, AUGUST 11 / 23:59 / 2026. Keep it unbroken across a minute change and update all fields together at the date boundary. Scale against both width and height. During a water study, carry the group higher and make it slightly smaller to open up the foreground. Keep its contrast even against a bright burst.

## D00 | Spectators and camera

Frame the lower corners with backlit shoulders, collars, ears and irregular locks of hair. Include a short haircut and longer wind-swept hair. Heads turn toward the river. Hide facial detail and legs below the crop. A narrow purple edge catches the sky. Use different heights, spaces and poses. Keep a clear gap beneath the numerals. Give each person their own slow breathing and tilt cycle, with greater movement at the head than at the shoulders. Never add independent frame noise.

Use a continuous camera move. Most of each 48-second cycle remains at standing height. Begin the descent around second 32, ease down for five seconds, linger for six and ease back over five. The heads pass below frame. The water fills most of the picture. A near star should arrive during this study, with enough time to see its rings dissipate. Keep the horizontal drift small. Let foreground objects travel farther than the distant hills. Hold the wide view for the celebration, easing out of any study before midnight and easing back into the normal cycle afterward.

## E00 | Falling light

Use the supplied stills as direction for weight, color and contact. The leading point is pearl white with a pink halo. Behind it a narrow uneven pink ribbon warms through cream and yellow, then vanishes. Some distant lights lean blue. Keep a slight sideways pull, as if the falling point is a warm ember carried by air. Allow several seconds for a crossing. Stagger starts, travel distances and impact depths. Keep some empty sky between trails.

A broken reflection approaches the head from below. At contact both meet at the same point on the surface. Briefly brighten that point, extinguish the tail and spread two or three thin elliptical waves. Fade the waves over about two seconds. There should be no lingering vertical line or explosion at the impact. The same choreography continues on ordinary nights and in the minutes before midnight.

## F00 | Midnight

Use the viewer's local civil time, every calendar day. Only the half-open interval [00:00:00, 00:01:00) enables fireworks. Noon is quiet. A viewer joining at 00:00:41 sees the remaining 19 seconds. Never queue missed celebrations. Treat New Year's Eve exactly like any other date, including the year change.

Open with a burst off center and stagger following shells across the sky. Vary radius, hue, height and timing. Use warm gold, rose, lilac and ice blue. Let the tips travel quickly at first, decelerate, droop and fade to embers. Maintain gaps between clusters. Carry their color down into moving columns on the water and into the edges of the lettering. Avoid full-screen flashes. Fade the last sparks within the final seconds so the sky is calm at 00:01.

## G01 | Score and controls

An original instrumental should carry the feeling of a quiet anime closing sequence with forward motion. Use picked electric guitar, a singing melodic guitar line, warm bass and restrained live-sounding drums. Leave room between phrases. Return smoothly to the opening harmony without a silent pause. Keep the music continuous across midnight. Add distant, softened reports to the bursts, below the music. No dialogue or singing in this release.

Enable music by default. Provide a single discreet sound switch in the safe upper corner, usable by touch, mouse and keyboard, with a clear state and accessible name. Attempt playback as the page opens. If the browser requires interaction, show a short sound hint and retry on the first tap or keyboard activation. Raise the gain from silence to 0.68 over four seconds. Fade out over 250 ms on mute. Pause background work while hidden. Respect reduced motion by holding the camera and people still and slowing the water and three falling lights. Offer a full-motion switch when this preference is active.

## H00 | Framing by viewport

| Test frame | Direction |
| --- | --- |
| 390 x 844 portrait | Two cropped observers. Preserve space for the date and the central reflection. |
| 844 x 390 landscape | Keep the time clear of the horizon. Limit crowd depth and respect the screen cutout. |
| 1366 x 768 laptop | Frame both banks with small groups. Center the clock in the valley. |
| 1920 x 1080 desktop | Preserve near-water texture and fine hair edges. |
| 3440 x 1440 ultrawide | Extend both banks, adding observers and falling lights. Keep circular effects round. |

Recompose after rotation and resizing. Use the short edge for particle sizes, the available width for distribution and the height for the horizon. Never stretch heads, numerals or rings with the viewport. Leave the clock and the central channel clear even at intermediate aspect ratios.

## I00 | Rendering design

Ship static HTML, ES modules and local assets. Use WebGL 2 for the scene, with an accessible HTML sound button and text equivalent of the time. Use a layered perspective illusion. A precomputed panoramic texture stores stars, clouds, terrain and shoreline lights. Shift its sampling window for camera drift. Store figure artwork and type as transparent texture regions. Draw them with textured triangles so independent scale, tilt, tint and depth are inexpensive. Keep text resolution independent of the heavy water shading.

Use a single surface shader for the sky and river. Mirror the view about the far shore, compress it vertically, then displace the sample horizontally with animated multi-scale waves. Add highlights for local light sources in the same water coordinates. This avoids ray tracing, a second camera render and per-frame texture uploads. Limit work on fireworks to active shells. Exclude expensive burst calculations during ordinary viewing. Use elapsed time and seeded variation for repeatable testing. Ease the camera with zero velocity at both ends of a move.

## J01 | Time, scheduling and cost

Read one local Date per frame for clock, date and event state. Use monotonic elapsed time for continuous movement. Derive celebration phase from seconds and milliseconds since local midnight. Check again on visibility changes. Use requestAnimationFrame and avoid hidden-tab rendering. Keep assets resident, reuse geometry buffers and rebuild resources after context restoration.

Target 60 fps on capable hardware and 30 fps under load. Cap the scene pixel budget on high-DPI displays. Measure frame intervals in rolling windows, lower the surface resolution after sustained misses, and restore it cautiously after stable headroom. Avoid changing quality on a single delayed frame. Keep a floor on the scale and preserve clock edges. Report software rendering costs separately from device performance. Decode the loop once on page load and schedule it with Web Audio for gapless repeats.

## K02 | Release checks

Verify the five frames above and inspect both wide and low shots. Numerals must stay legible at every point, with no collisions or clipped date. Count the people and check that the central river stays open. Compare consecutive frames for bad jumps, synchronized bobbing, misplaced reflections and discontinuities at the camera return. Review a recorded contact, a burst and the quiet state. Check the ordinary view and peak event separately for cost.

Exercise 23:59:59.999, 00:00:00, mid-event entry, 00:00:59.999, 00:01:00 and 12:00:00. Include an ordinary date and a year rollover. Verify the event ends even if the page was hidden. Inspect the music seam, peak level and silence. Check automatic playback, blocked playback, the four-second fade-in, mute, unmute and resume. Verify that the live site shows movement even in reduced-motion mode. Record what was measured, what was simulated and any unverified device behavior. For GitHub Pages, place the extracted files together in the publishing directory with index.html at its root. No build step is required.
