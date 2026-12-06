# Gallery background privacy

The photo background is an opt-in, read-only Android presentation feature.

## Read boundary

- Requested permission: `READ_MEDIA_IMAGES`.
- Partial-selection permission: `READ_MEDIA_VISUAL_USER_SELECTED`.
- Content source: `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`.
- Folder filter: exact `DCIM/Camera/` relative path.
- Ordering: newest date taken / added / ID first.
- Memory limit: at most 2,000 MediaStore IDs and two decoded bitmaps.

## Write exclusions

The app does not:

- insert, update, or delete MediaStore rows;
- rename or move image files;
- copy photo data into app storage;
- send photos to a server;
- write thumbnails, filenames, paths, EXIF data, or image bytes into logs;
- store image references in source control.

## Persistent state

The app stores only the numeric last-displayed MediaStore ID in app-private
preferences. On the next launch, it attempts the next newer-to-older item after
that ID and wraps at the end of the ordered list. If the ID disappears, the app
starts at the newest readable Camera image.

Corrupt or unreadable IDs are remembered only in memory as failures for the
current app session and skipped.

## Runtime fallback

If access is denied, revoked, unavailable, empty, or fully undecodable, the app
uses its generated pixel-art background. A visible button offers to request
photo access. No gameplay state depends on permission or photo availability.

## Visual behavior

- Photos are center-cropped into one viewport-wide panel each.
- The next photo is drawn immediately adjacent to the current photo.
- The connected film moves continuously right-to-left during `PLAYING`, at
  approximately one viewport every 14 seconds.
- At most two decoded photos are retained. The outgoing bitmap is recycled
  after it exits the viewport.
- `READY` and `GAME_OVER` freeze the photo.
- A dark scrim, translucent clouds, bitmap outlines, and text shadows preserve
  contrast.

