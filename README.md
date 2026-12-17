This page adapts the original [Nerfies template](https://github.com/nerfies/nerfies.github.io).

## License

The adapted website template is licensed under
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/)
## Rebuild the Desk2 viewer assets

From the website root, with Python, Node.js 18+ and Chrome installed, run
`python -m http.server 8000 --bind 127.0.0.1` in a separate terminal. Then run:

```sh
python -m pip install numpy trimesh==5.2.2
deps=$(mktemp -d)
npm install --prefix "$deps" gltfpack@0.22.0 puppeteer-core@23.11.1
PATH="$deps/node_modules/.bin:$PATH" python tools/export_desk2.py
NODE_PATH="$deps/node_modules" node tools/preview_desk2.cjs
```

The exporter defaults to `../omniposegs/outputs_tum/desk2/surface_mesh.ply`.
Pass another path as its argument to use a different Desk2 export. Check the
size on the load button against the printed decimal MB. The preview script
uses `CHROME` (default `/usr/bin/google-chrome`) and tests desktop and mobile
layouts. The bundled Meshopt decoder is from meshoptimizer 0.22.0.

To rebuild the Desk2 RGB video and poster from the matched frames in
`../omniposegs/outputs_tum/desk2_input`, install `av==19.1.0` and `Pillow`,
then run `python tools/export_desk2_rgb.py`. An optional argument overrides
the input directory containing `frames.csv` and `rgb/`.
