"""Encode the matched TUM Desk2 RGB frames using their capture timestamps."""
import argparse
import csv
from fractions import Fraction
from pathlib import Path

import av
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?",
                        default=ROOT.parent / "omniposegs/outputs_tum/desk2_input")
    source = parser.parse_args().source
    output = ROOT / "assets/desk2"
    output.mkdir(parents=True, exist_ok=True)
    with (source / "frames.csv").open(newline="") as f:
        frames = list(csv.DictReader(f))
    start = float(frames[0]["color_timestamp_ms"])
    with av.open(str(output / "rgb.mp4"), "w", options={"movflags": "+faststart"}) as video:
        stream = video.add_stream("libx264", rate=30)
        stream.codec_context.pix_fmt = "yuv420p"
        stream.codec_context.options = {"crf": "23", "preset": "medium"}
        stream.codec_context.time_base = Fraction(1, 1000)
        for i, row in enumerate(frames):
            with Image.open(source / "rgb" / (row["id"] + ".png")) as image:
                if i == 0:
                    stream.codec_context.width, stream.codec_context.height = image.size
                    image.save(output / "rgb.webp", quality=85)
                frame = av.VideoFrame.from_image(image)
            frame.time_base = Fraction(1, 1000)
            frame.pts = round(float(row["color_timestamp_ms"]) - start)
            video.mux(stream.encode(frame))
        video.mux(stream.encode())


if __name__ == "__main__":
    main()
