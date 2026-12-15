# three.js news graphics (Ganesha Pay News)

`scenes.js` holds the 3D scenes used in News #1 v2: `open` (dotted world map, India→US arc, photo panel),
`trade` (sector containers along the arc, extruded "$500 BN"), `factory` (overlay: orders, jobs, signing pending),
`coins` (₹ coin stacks: 1 US$ = ₹91.99 today vs ₹96.83 in May), `behind` (overlay: trade deal / foreign money / cheaper oil),
`chip` (overlay: AI chip on a circuit board), `donut` (LTN Compute 85.96% L&T / 14.04% NVIDIA, ₹218.60 crore),
`vizag` (pin on Visakhapatnam, $15 billion AI hub). Land is drawn as dots only, without country borders.

Setup (in a scratch dir): `npm install three@0.170.0 topojson-client world-atlas d3-geo opentype.js`, copy fonts
(Manrope-ExtraBold/Bold/SemiBold.ttf) and `handshake.jpg` into `assets/`, then
`python3 -m http.server 8765 --bind 127.0.0.1` and `NODE_PATH=$(npm root -g) node render3d.js <scene> <outdir> [--times a,b]`.
Opaque scenes are written as JPG, overlays (transparent) as PNG, 30 fps, 1920x1080 (SwiftShader WebGL in headless Chromium).
