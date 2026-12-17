"""Convert the original Open3D Desk2 PLY to a compressed, vertex-colored GLB."""
import argparse
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?",
                        default=ROOT.parent / "omniposegs/outputs_tum/desk2/surface_mesh.ply")
    args = parser.parse_args()
    mesh = trimesh.load_mesh(args.source, process=False)
    if mesh.visual.kind != "vertex":
        parser.error("Expected a PLY with vertex colors")
    # glTF stores vertex colors in linear space, while the captured RGB is sRGB.
    colors = mesh.visual.vertex_colors[:, :3] / 255.0
    linear = np.where(colors <= 0.04045, colors / 12.92, ((colors + 0.055) / 1.055) ** 2.4)
    mesh.visual.vertex_colors[:, :3] = np.rint(255 * linear).astype(np.uint8)
    output = ROOT / "assets/desk2/scene.glb"
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        source = Path(tmp) / "original.glb"
        packed = Path(tmp) / "packed.glb"
        mesh.export(str(source), include_normals=False)
        subprocess.run(["gltfpack", "-i", str(source), "-o", str(packed),
                        "-cc", "-si", "0.5", "-sa", "-v"], check=True)
        packed.replace(output)
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
