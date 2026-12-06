#!/usr/bin/env python3

import binascii
import struct
import zlib
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BACKGROUND = (210, 232, 229, 255)
OUTLINE = (38, 60, 67, 255)
BODY = (72, 181, 163, 255)
BODY_LIGHT = (148, 223, 196, 255)
CREAM = (255, 240, 203, 255)
ORANGE = (244, 172, 88, 255)
PHOTO = (183, 217, 215, 255)
PHOTO_DARK = (97, 126, 82, 255)


def png_chunk(chunk_type, payload):
    checksum = binascii.crc32(chunk_type)
    checksum = binascii.crc32(payload, checksum)
    return (
        struct.pack(">I", len(payload))
        + chunk_type
        + payload
        + struct.pack(">I", checksum & 0xFFFFFFFF)
    )


def write_rgba_png(path, width, height, pixels):
    rows = bytearray()
    for row in pixels:
        rows.append(0)
        for red, green, blue, alpha in row:
            rows.extend((red, green, blue, alpha))
    output = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(
            b"IHDR",
            struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0),
        )
        + png_chunk(b"IDAT", zlib.compress(bytes(rows), 9))
        + png_chunk(b"IEND", b"")
    )
    path.write_bytes(output)


def nearest_scale(source, factor):
    return [
        [pixel for pixel in row for _ in range(factor)]
        for row in source
        for _ in range(factor)
    ]


def make_icon():
    pixels = [
        [BACKGROUND for _ in range(24)]
        for _ in range(24)
    ]

    for y in range(4, 20):
        for x in range(3, 21):
            if x in (3, 20) or y in (4, 19):
                pixels[y][x] = OUTLINE
            else:
                pixels[y][x] = PHOTO

    for y in range(14, 19):
        for x in range(5, 19):
            if y >= 17 - ((x - 5) // 3):
                pixels[y][x] = PHOTO_DARK

    bird = {
        (13, 8): OUTLINE,
        (12, 9): OUTLINE, (13, 9): OUTLINE, (14, 9): OUTLINE,
        (10, 10): OUTLINE, (11, 10): BODY_LIGHT, (12, 10): BODY,
        (13, 10): BODY, (14, 10): BODY, (15, 10): OUTLINE,
        (9, 11): OUTLINE, (10, 11): BODY, (11, 11): BODY,
        (12, 11): BODY, (13, 11): BODY, (14, 11): BODY_LIGHT,
        (15, 11): OUTLINE, (16, 11): OUTLINE, (17, 11): ORANGE,
        (8, 12): OUTLINE, (9, 12): BODY, (10, 12): BODY,
        (11, 12): OUTLINE, (12, 12): OUTLINE, (13, 12): BODY,
        (14, 12): CREAM, (15, 12): ORANGE, (16, 12): ORANGE,
        (17, 12): OUTLINE, (9, 13): OUTLINE, (10, 13): BODY,
        (11, 13): BODY, (12, 13): CREAM, (13, 13): CREAM,
        (14, 13): CREAM, (15, 13): OUTLINE,
        (10, 14): OUTLINE, (11, 14): CREAM, (12, 14): CREAM,
        (13, 14): CREAM, (14, 14): OUTLINE,
        (11, 15): OUTLINE, (12, 15): OUTLINE, (13, 15): OUTLINE,
    }
    for (x, y), color in bird.items():
        pixels[y][x] = color

    pixels[11][13] = CREAM
    pixels[12][11] = (255, 255, 255, 255)
    return pixels


def main():
    icon = make_icon()
    densities = {
        "mdpi": 48,
        "hdpi": 72,
        "xhdpi": 96,
        "xxhdpi": 144,
        "xxxhdpi": 192,
    }
    for density, size in densities.items():
        directory = ROOT / f"app/src/main/res/mipmap-{density}"
        directory.mkdir(parents=True, exist_ok=True)
        scaled = nearest_scale(icon, size // 24)
        write_rgba_png(directory / "ic_launcher.png", size, size, scaled)
        write_rgba_png(directory / "ic_launcher_round.png", size, size, scaled)

    publish_directory = ROOT / "publish/assets"
    publish_directory.mkdir(parents=True, exist_ok=True)
    scaled = nearest_scale(icon, 16)
    write_rgba_png(
        publish_directory / "flappy-photos-icon.png",
        384,
        384,
        scaled,
    )
    print("Generated Flappy Photos launcher icons")


if __name__ == "__main__":
    main()

