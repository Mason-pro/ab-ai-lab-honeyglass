# Honeyglass · live waves
The stadium-sized water surface is a vertex-displaced Three.js mesh. The shoreline, viewing angle and image plate come from Blender, with the original procedural scene and rig exporter in `blender/`. The linked sea shader is locally vendored and doesn't depend on a CDN.

- **Bass:** additional swell height and faster water motion.
- **Drums / kick:** adaptive onset detection triggers breaking fronts and sprays. A stable pulse adjusts how long swells travel; the break itself still starts on a detected hit.
- **Volume:** measured from audio waveform RMS, with a smooth release.
- **Keys / guitar:** independent species and growth rates when aligned stems are supplied.
- **Vocals / highs:** cloud illumination and moon flares. No full-screen flashing.
- **Mids:** kelp, cyan, ultraviolet and amber shift gradually in the water.
- **Fallback:** browsers without WebGL 2 retain the 2D wave effects; Reduced Motion leaves the still Blender scene and audio controls intact.

Run `node tests/pulse.test.mjs` to exercise cadence and smoothing; serve `public/` to test the display in a modern browser. The microphone and music are processed on-device. Stems must start together. A room mic or full mix is a frequency approximation, not source separation.
