#!/usr/bin/env python3

import argparse
import hashlib
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(
        description="Render the Flappy Photos GitHub Pages download page."
    )
    parser.add_argument("apk", type=Path)
    parser.add_argument(
        "--template",
        type=Path,
        default=Path("publish/index.template.html"),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("publish/index.html"),
    )
    parser.add_argument("--version", default="1.0.0")
    args = parser.parse_args()

    data = args.apk.read_bytes()
    checksum = hashlib.sha256(data).hexdigest()
    size_mb = len(data) / 1_000_000.0
    relative_apk = Path("apk") / args.apk.name
    text = args.template.read_text(encoding="utf-8")
    rendered = (
        text.replace("{{VERSION}}", args.version)
        .replace("{{APK_FILE}}", relative_apk.as_posix())
        .replace("{{APK_SIZE_MB}}", f"{size_mb:.2f}")
        .replace("{{SHA256}}", checksum)
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(rendered, encoding="utf-8")
    print(checksum, args.apk.name)


if __name__ == "__main__":
    main()

