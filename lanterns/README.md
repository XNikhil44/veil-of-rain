# Veil of Rain · The Three Bells

A short, single-player 3D game about walking a forest trail in the rain. A traveller in a straw hat has three bells to ring before dawn. This edition lives entirely in `lanterns/` and can coexist with other implementations in the repository.

![A traveller and a lantern-lit gate in Cedar Hollow](assets/forest.png)

## Play

Download the repository with **Code → Download ZIP** and extract it. Open **lanterns/index.html** in a modern desktop browser. The first load prepares the forest and may take a few seconds. Clicking a mode starts the sound. Headphones bring out the water and footsteps.

- **Begin journey** follows the lanterns north through three encounters. Ring each bell to call the spirits. Win a duel, face a pair, and release the Bell Warden.
- **Peaceful walk** offers the same path and ending without combat. Sit on either bridge to hear the river. Sit in the bamboo grove to hear the canes knock in the wind.

| Action | Keyboard or mouse |
| --- | --- |
| Move | WASD or arrow keys |
| Ring a nearby bell | E |
| Sit and listen on the path | R, then R or move to stand |
| Slash toward the nearest spirit | J or left click, hold to chain |
| Dodge | Space with a direction |
| Parry | K or right click |
| Pause, sound levels and motion settings | Esc |
| Toggle HUD or mute | H or M |

Touch devices have a movement pad and action buttons. Landscape orientation gives the widest view.

The bright arc grows toward the edge of a spirit's attack. Parry just before the arcs meet to stagger the attacker and restore health. The Warden's full circle strikes behind it too. Retreat, dodge or time a parry. The third slash in a chain hits all around you.

Each cleared bell restores health. **Continue** resumes from the most recent checkpoint in this browser. The two modes share one slot. Browsers that restrict local storage on file URLs may keep progress only while the tab stays open.

## Build and test

There are no package downloads, account requirements or external services. To serve the source over HTTP, run `python -m http.server 8000` in this directory and open [localhost](http://localhost:8000/). Local hosting is optional.

With Node.js 20 or newer, run these commands inside `lanterns/`.

```sh
node --test tests/journey.test.cjs
node build.cjs
```

The build writes a self-contained **Veil-of-Rain.html** to the current directory. Supply an unused output filename to build another copy. The tests cover both endings, bridge bounds, combat timing, checkpoint retries, listening, encounter locking and depth ordering.

## Implementation

- `src/world.js` projects 3D triangles into a low-resolution colour and depth buffer. It builds the static scenery from seeded geometry once at startup.
- `src/render.js` draws moving meshes, gates, lighting, mist and rain. The camera has a fixed three-quarter angle.
- `src/game.js` runs combat and movement at 60 simulation steps per second.
- `src/app.js` handles the menus, keyboard, mouse, touch, camera and local saves.
- `src/sound.js` synthesizes spatial effects with Web Audio. The original stereo rain ambience in `assets/rain.mp3` was generated with Sound and edited into a 30-second loop.

The artwork and encounters are original. This is a small, self-contained chapter with a fixed route and a final encounter.
