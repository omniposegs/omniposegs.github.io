"""Export trusted local HO3D v2 evaluation annotations and YCB models."""
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import pickle
import subprocess
import sys

import cv2
import numpy as np
import trimesh

root = Path(sys.argv[1])
out = Path("assets/ho3d-eval")
cv2.setNumThreads(1)


def export_sequence(item):
    name, frames = item
    folder = root / "HO3D_v2/evaluation" / name
    poses = []
    cmd = f"""gst-launch-1.0 -q fdsrc ! rawvideoparse format=i420 width=640 height=480
        framerate=30/1 ! x264enc threads=2 speed-preset=veryfast pass=qual quantizer=21
        key-int-max=30 ! mp4mux faststart=true ! filesink location={out}/{name}.mp4"""
    with subprocess.Popen(cmd.split(), stdin=subprocess.PIPE) as encoder:
        for frame in frames:
            with (folder / f"meta/{frame}.pkl").open("rb") as file:
                meta = pickle.load(file, encoding="latin1")
            if not poses:
                obj = meta["objName"]
                mesh = trimesh.load(root / "models" / obj / "textured_simple.obj")
                center = mesh.bounds.mean(axis=0)
                length = float(max(mesh.extents) * .35)
                axes = np.vstack([center, center + np.eye(3) * length])
                vertices = np.vstack([mesh.vertices, axes])
                faces = np.asarray(mesh.faces)
            assert obj == meta["objName"]
            pose = np.eye(4)
            pose[:3,:3] = cv2.Rodrigues(meta["objRot"])[0]
            pose[:3,3] = meta["objTrans"].reshape(3)
            poses.append(pose.round(7).ravel().tolist())

            # HO3D and Three.js use OpenGL camera coordinates. Flip Y/Z for pixels.
            camera = (vertices @ pose[:3,:3].T + pose[:3,3]) * [1,-1,-1]
            projected = camera @ meta["camMat"].T
            pixels = np.rint(projected[:,:2] / projected[:,2:]).astype(np.int32)
            image = cv2.imread(str(folder / f"rgb/{frame}.png"))
            mask = np.zeros(image.shape[:2], np.uint8)
            for triangle in pixels[faces]:
                cv2.fillConvexPoly(mask, triangle, 255)
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(image, contours, -1, (255,255,0), 3, cv2.LINE_AA)
            for tip, color in zip(pixels[-3:], [(54,67,244),(72,147,20),(235,116,36)]):
                cv2.arrowedLine(image, pixels[-4], tip, color, 3, cv2.LINE_AA)
            if len(poses) == 1:
                cv2.imwrite(str(out / f"{name}.jpg"), image)
            encoder.stdin.write(cv2.cvtColor(image, cv2.COLOR_BGR2YUV_I420).tobytes())
    if encoder.returncode:
        raise RuntimeError(name)
    method = dict(mesh=obj+".glb", video=name+".mp4", poster=name+".jpg",
                  center=center.tolist(), axisLength=length, poses=poses)
    data = dict(fps=30, frames=list(map(int, frames)), methods={"ground-truth": method})
    metadata = out / f"{name}.json"
    if metadata.exists():
        previous = json.loads(metadata.read_text())
        if "ours" in previous["methods"]:
            if previous["frames"] != data["frames"] or previous["fps"] != data["fps"]:
                raise ValueError(f"{name} timing changed. Re-export the reconstruction before merging.")
            data["methods"]["ours"] = previous["methods"]["ours"]
    metadata.write_text(json.dumps(data, separators=(",",":"), allow_nan=False))
    print(name, len(frames), flush=True)


if __name__ == "__main__":
    out.mkdir(exist_ok=True)
    sequences = {}
    for line in (root / "HO3D_v2/evaluation.txt").read_text().splitlines():
        name, frame = line.strip().split("/")
        sequences.setdefault(name, []).append(frame)
    with ProcessPoolExecutor(8) as pool:
        list(pool.map(export_sequence, sequences.items()))
    for obj in {json.loads(p.read_text())["methods"]["ground-truth"]["mesh"] for p in out.glob("*.json")}:
        mesh = trimesh.load(root / "models" / Path(obj).stem / "textured_simple.obj")
        mesh.visual.material.image.thumbnail((1024,1024))
        mesh.export(out / obj)
