# Veil of Rain · The Five Bells

An original single-player 3D exploration and swordfighting game. Cross two rivers, wander through cedar and bamboo groves, and wake five bells in any order. Everything runs locally inside `lanterns/`.

![A perfect parry against the Ash Ronin](assets/parry.png)

## Start playing

Download the repository with **Code → Download ZIP**, extract it, then open **lanterns/index.html** in a modern desktop browser. Wait for the terrain to load. Pick a mode to enable sound. No server or package installation is needed.

- **Parry practice** starts a harmless duel. Watch the moving arc. When it turns cyan, tap K once. A bright spark at the point where the blades meet confirms the deflection. Tap J to counter. E ends practice.
- **Begin journey** opens the valley. Interact with a bell to begin a duel. Bosses have different attack sequences and accelerate below half health. You can explore freely between fights. Wake all five bells to reach the ending, then keep exploring or rematch a guardian.
- **Peaceful walk** has the same valley, springs and bells without enemies. Press R near a bridge for the stream or in the central bamboo grove for leaves and wood sounds. Movement stands you up.

| Action | Input |
| --- | --- |
| Walk | WASD or arrow keys |
| Use bell, spring, training post or charm | E |
| Slash, combo or riposte | Tap J or left mouse once per strike |
| Dodge | Direction + Space |
| Deflect an incoming blade | Tap K or right mouse |
| Drink healing tea | Q |
| Open map and inventory | I or Tab |
| Listen | R |
| Toggle HUD or mute | H or M |
| Pause, controls and mixer | Esc |

Touch devices have a movement pad and action buttons. Landscape orientation gives the widest view.

## Combat

The base parry window lasts 150 ms from the press. Parry cancels a normal slash, but cannot cancel a dodge, stun or drink. Missed parries have a 470 ms cooldown measured from the press. A successful parry staggers the enemy and opens a short riposte window. Dodge **red shockwaves**. They cannot be deflected.

A three-hit chain uses 12 stamina per strike. Dodge costs 26 and protects for 218 ms. Stamina recovers after a short break. The attack and dodge buffer keeps a tap for up to 125 ms during recovery. Parry is never queued. The combat simulation steps at 120 Hz and advances to the input event timestamp before processing the button. Display refresh rate, rendering cost and hardware still affect responsiveness.

| Bell | Guardian | Tell |
| --- | --- | --- |
| Cedar Hollow | Ash Ronin | Two cuts and a delayed heavy swing |
| Foxfire Court | Lady of Embers | Rush followed by quick strikes |
| Mirror Ford | Reed Dancer | Wide sweep and sudden rush |
| Moss Abbey | Mountain Monk | Heavy blows and a red shockwave |
| Moonfall | Bell Warden | Alternates between all six attacks |

## Map, inventory and saves

Select a map symbol to guide the compass. Select it again to clear it. Cross either river at one of three bridges. Blue stars mark charms. Choose one collected charm in the pack outside combat. The Moonstone adds 35 ms to the parry window. Other charms affect dodge cost, riposte damage, stamina recovery and health on parry.

Tea restores 46 health. Springs and victories refill all three drinks. The game stores one local checkpoint for both modes. Clearing a bell, collecting or equipping a charm, and resting at a spring update the save. **Continue** starts at the last completed bell or spring with the saved inventory. The new valley uses its own save key. Earlier Three Bells saves stay separate. File URLs may have different storage depending on the browser and path.

## Build and test

With Node.js 20 or newer, run these commands inside `lanterns/`.

```sh
node --test tests/journey.test.cjs
node build.cjs
```

The build bundles source, CSS and all three ambient tracks into **Veil-of-Rain.html**. Supply an unused output path to create a second copy. For optional local hosting run `python -m http.server 8000` in this directory and open [localhost](http://localhost:8000/).

- `src/valley.js` defines locations, routes, charms and guardian moves.
- `src/world.js` bakes seeded 3D terrain into colour and depth buffers.
- `src/game.js` simulates combat, navigation and checkpoints.
- `src/render.js` projects character meshes, weapon arcs, contact sparks and weather.
- `src/app.js` handles input, camera, menus and local storage. `src/pack.js` draws the map.
- `src/sound.js` mixes positional effects with stereo rain, stream and grove recordings generated with Sound, edited into loops of 30, 20 and 20 seconds.

The valley is a compact, continuous open area with a fixed three-quarter camera. The game is designed around short duels and quiet stretches between them.
