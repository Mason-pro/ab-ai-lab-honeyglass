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

## Shoreward surf
Wave crests move toward lower world-space depth, with linked foamy fronts and spray at the Blender shoreline. The response slider scales visual sensitivity only. In stem mode drums launch breakers, bass swells the water, vocals breathe in the clouds, guitar plucks send rings, and keys open glass blooms. The holiday boat is drawn from the provided visual reference; the original photo is not bundled.

Run `node tests/music.test.mjs` for quiet-hit detection, instrument independence, settling, and wave direction.

The Tropical Chrome look uses a fresh Blender plate with jade islands and palms, textured skies, and a still logo moon. The distant holiday boat is drawn in the scene. Rebuild the lagoon plate with `blender -b --python blender/lagoon.py` and re-export the JPEG to `public/assets/honeyglass-shore.jpg`; the camera rig remains unchanged.

The live lagoon adds Eastern Time in both modes, audio-reactive synth clouds and moon, lower-right breaking surf, and occasional dinosaurs and meteor showers driven by sustained musical energy and transients. Reduced motion keeps the lagoon still. To reproduce the lifted hill grade and isolated live moon from the Blender plate:

```sh
python blender/finish-plate.py public/assets/honeyglass-shore.jpg public/assets/lagoon-night.jpg public/assets/ab-ai-logo.png public/assets/ab-ai-moon.png
```
