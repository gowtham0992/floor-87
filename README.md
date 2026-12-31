# Floor 87

[Play Floor 87](https://gowtham0992.github.io/floor-87/) · [MIT license](LICENSE)

![Gameplay from Floor 87](preview.jpg)

A short first-person heist about escaping a city that folds through itself. Break into the archive, steal a whole floor and steer it into another tower. The last jump replays the first two seconds of your path from outside the window. The route is a directed sprint with timed choices. It lasts about 59 seconds.

## Play

Use a WebGL 2 browser. Drag the opening scene left or right to inspect the bend. Choose Enter dream to run, or Watch run for a complete guided take.

- Press Space or tap when the bend cue appears. An emergency fold after a miss costs a strike.
- Steer with A and D, arrow keys, touch buttons or a drag. Move through the open gap between security lasers. The neutral position carries forward until you steer again.
- Answer the phone with Space or a tap when prompted. An early answer opens the right bay and a late answer the left. Steer the room until the bay lights turn green. A missed approach costs a strike. Missing the call ends the run.
- Press Escape to pause or M to mute. Low motion removes extra roll, shake and head movement. The path itself still turns. Three strikes end the heist.

## Run locally

Use Node 22 with npm ci --no-bin-links on drives without symlink support. Run npm test, npm run build and npm start. The build writes a portable HTML edition and a ZIP for static hosting. The review page is a separate local tool. Run node tools/review.mjs to scrub the flight on port 4388.

## The illusion

A 120 Hz simulation defines the bends along a 372-metre spline. The CPU and GPU read the same positions and tangent frames at 25 cm intervals. Floors, lighting strips, conference rooms, desks and segmented glass are meshes that follow the curve, with a separate shader for distant tower motion. A reflected camera supplies a lower-resolution view for wet stone. Fracture fragments, loose documents, glare and procedural impact sounds respond to movement.

The glove, masked runner and sedan were made from original image references in Tripo and optimized in Blender. The optimized meshes ship with the game. The loading image, distant skyline plates and material maps were made with the built-in image generator. Their prompts are in art/. The original instrumental score and the sound of the floor tearing free were generated with OpenAI Sound. The live game mixes it with Web Audio. The printed city textures and background plates provide distant detail. The city is not an open world or a structural physics simulation.

## The stolen floor

The vault leads to a separate real-time set. A 44-metre office slice flies 95 metres between towers. A brief exterior view shows the gap before the player resumes steering in first person. A vertex shader bends the destination and separates storeys around the receiving bay. The distant office workers are part of a generated facade texture. The phone, water droplets, debris, desk and chair use procedural geometry and choreographed motion.

During the escape, each car samples the road at two axle positions so its body stays rigid as the street curls. The road shader uses the same lane positions for tyre shadows and light pools. A second set of offices hangs upside down. The masked runner uses a 16-bone rig with vertex weights computed from the rest pose. The window crossing uses an airborne pose and the reverse angle shows a running cycle. The game stores the first two seconds of steering in memory for this run only and plays it from the other perspective at the end. The final shot holds briefly before the results screen.

## Checks

The deterministic tests cover the winning run, trigger handling, misses, unanswered calls, docking in both directions, path continuity and recording the opening for the replay. Scene tests verify the runner weights, weather and camera. Open /?qa on the local review server to draw representative shots over three setup and teardown cycles, including a narrow low-motion pass. Use /?heist, /?tall, /?road and /?echo on the review server for shot sheets. The guided player uses the same timing and controls as the interactive run. Add ?stats to see frame and geometry counters. The local recording tool takes input only from the game canvas and master audio bus. It is excluded from the web build.

## License

Original project code is available under the [MIT license](LICENSE). Three.js is distributed with its own license in the web package. Generated artwork, models and audio are credited above. The code license does not grant separate rights over third-party material.
