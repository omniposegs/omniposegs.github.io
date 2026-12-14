# OmniPoseGS project website

This page adapts the original [Nerfies template](https://github.com/nerfies/nerfies.github.io)
at revision `657409a62d59a93163872c0e4921cf651b987810`. It uses the original
Bulma theme, typography, publication links, teaser, and
publication layout. Project text and general media are placeholders.

## Preview locally

Run `npx --yes http-server@14.1.1 -a 127.0.0.1 -p 8000` and visit
http://localhost:8000. This static server supports the byte-range requests that
video seeking uses. No site build step is required.

## Add your content

Edit `content.js` to set the title, authors, affiliations, paper and code links,
abstract, media, and BibTeX. Put media in `assets/` and use paths such as
`assets/teaser.mp4` or `assets/method.png`. Provide alternative text for images
using `alt`.
Empty media fields display neutral placeholders.

## Publish later

Push this repository to GitHub, then choose **Settings → Pages → Deploy from
a branch**. Select `main` and `/ (root)`.

## License

The adapted website template is licensed under
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/).

## Milk-jug demonstration

The **Our Method in the Wild** section uses the 483 poses and cleaned mesh
from the saved milk-jug run. The video shows the projected mesh outline and
pose axes. The 3D viewer poses the final mesh and draws the same axes at the video's current frame
and provides orbit and zoom controls. The assets are in `assets/milk-jug/` and can be regenerated with
`export_milk.py` in the Desktop video-tools folder.

## HO3D evaluation sequences

The 13 evaluation buttons use the frame order in `HO3D_v2/evaluation.txt`.
Ground Truth uses the supplied textured YCB models and object poses. The viewer opens on SM1 Ours.
The SM1 run keeps all 890 video frames. Rejected poses at frames 590–593 are stored as null, so the viewer hides the mesh and overlay during that interval.
Selecting a sequence opens Ours when available and otherwise shows Ground Truth. AP10 through AP14 use the 766-frame runs from
`omniposegs/outputs/ho3d_ap10`, `ho3d_ap11`, `ho3d_ap12`, `ho3d_ap13`, and `ho3d_ap14`.
SB11 uses all 1,687 poses and the cleaned mesh from `omniposegs/outputs/ho3d_sb11_retry`.
The viewer uses the cleaned TSDF mesh and the inverse of each trajectory matrix,
converted to OpenGL coordinates. The other sequences have Ground Truth only.

Regenerate the Ground Truth assets while retaining the existing Ours entries from the website root with
`python tools/export_eval.py /path/to/OneDrive_1_12-2-2026`. Use a trusted
dataset because the annotations are Python pickles. The script needs NumPy,
OpenCV, trimesh, Pillow and GStreamer with rawvideoparse, x264enc and mp4mux.
