#!/usr/bin/env python3

import argparse
import math
import struct
import wave
from pathlib import Path


SAMPLE_RATE = 24_000
CHANNELS = 1
SAMPLE_WIDTH = 2


def envelope(sample_index, duration, attack=0.004):
    time = sample_index / SAMPLE_RATE
    rise = min(1.0, time / attack)
    decay = max(0.0, 1.0 - time / duration)
    return rise * decay**1.6


def tone(duration, start_frequency, end_frequency, gain, waveform="sine"):
    samples = []
    phase = 0.0
    for index in range(round(duration * SAMPLE_RATE)):
        progress = index / max(1, duration * SAMPLE_RATE - 1)
        frequency = start_frequency * (end_frequency / start_frequency) ** progress
        phase += math.tau * frequency / SAMPLE_RATE
        if waveform == "triangle":
            value = 2.0 / math.pi * math.asin(math.sin(phase))
        else:
            value = math.sin(phase)
        samples.append(value * envelope(index, duration) * gain)
    return samples


def sequence(*parts):
    result = []
    for part in parts:
        result.extend(part)
    return result


def impact():
    duration = 0.14
    samples = tone(duration, 160.0, 65.0, 0.42)
    seed = 12_345
    filtered_noise = 0.0
    for index in range(len(samples)):
        seed = (seed * 1_664_525 + 1_013_904_223) & 0xFFFFFFFF
        noise = seed / 4_294_967_296.0 * 2.0 - 1.0
        filtered_noise += 0.16 * (noise - filtered_noise)
        samples[index] += (
            filtered_noise * envelope(index, duration) * 0.16
        )
    return samples


def write_wav(path, samples):
    frames = bytearray()
    for value in samples:
        clipped = max(-1.0, min(1.0, value))
        frames.extend(struct.pack("<h", round(clipped * 32_767)))
    with wave.open(str(path), "wb") as output:
        output.setnchannels(CHANNELS)
        output.setsampwidth(SAMPLE_WIDTH)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(bytes(frames))


def generate(output_dir):
    output_dir.mkdir(parents=True, exist_ok=True)
    sounds = {
        "flap.wav": tone(0.09, 480.0, 950.0, 0.25, "triangle"),
        "score.wav": sequence(
            tone(0.06, 1046.5, 1046.5, 0.38),
            tone(0.09, 1568.0, 1568.0, 0.45),
        ),
        "hit.wav": impact(),
        "start.wav": sequence(
            tone(0.08, 523.25, 523.25, 0.32, "triangle"),
            tone(0.08, 659.25, 659.25, 0.36, "triangle"),
            tone(0.11, 783.99, 783.99, 0.40, "triangle"),
        ),
    }
    for filename, samples in sounds.items():
        write_wav(output_dir / filename, samples)
        print(filename, len(samples), "samples")


def main():
    parser = argparse.ArgumentParser(
        description="Generate small deterministic WAV effects for the game."
    )
    parser.add_argument(
        "output_dir",
        nargs="?",
        type=Path,
        default=Path("app/src/main/res/raw"),
    )
    args = parser.parse_args()
    generate(args.output_dir)


if __name__ == "__main__":
    main()
