# Veil of Rain · Crimson Rain

An original single-player 3D exploration and swordfighting game. Cross two rivers, wander through cedar and bamboo groves, and wake five bells in any order. The game runs locally in your browser.

![Steel meets steel at Foxfire Court](assets/crimson.png)

## Start playing

Download the repository with **Code → Download ZIP**, extract it, then open **index.html** from the repository root in a modern desktop browser. Wait for the terrain to load. Pick a mode to enable sound. No server or package installation is needed.

- **Parry practice** starts a harmless duel. Watch the moving arc. When it turns cyan, tap K once. A bright spark at the point where the blades meet confirms the deflection. Tap J to counter. E ends practice. To practise strict timing, turn off auto-parry in the pause menu.
- **Begin journey** opens the valley. Interact with a bell to begin a duel. Guardians choose from different move pools and accelerate below half health. You can explore freely between fights. Wake all five bells to reach the ending, then keep exploring or rematch a guardian.
- **Peaceful walk** has the same valley, springs and bells without enemies. Press R near a bridge for the stream or in the central bamboo grove for leaves and wood sounds. Movement stands you up.

| Action | Input |
| --- | --- |
| Walk | WASD or arrow keys |
| Use bell, spring, training post or charm | E |
| Slash, combo or riposte | Tap J or left mouse once per strike |
| Dodge | Direction + Space |
| Deflect or block | Tap K or right mouse to deflect, hold to block |
| Rainstep | F or the Step touch button |
| Moon Arc | L or the Arc touch button |
| Finish a staggered guardian | J or left mouse at close range |
| Drink healing tea | Q |
| Open map and inventory | I or Tab |
| Listen | R |
| Toggle HUD or mute | H or M |
| Pause, controls and mixer | Esc |

Touch devices have a movement pad and action buttons. Landscape orientation gives the widest view.

## Combat

**Blood effects** start enabled during the journey. Disable them in **Controls & sound** or the **Esc** menu. The setting persists locally. Successful hits scatter red droplets. Both finishers show a close-up of the blade entering and withdrawing, with an armour split, a stained edge and blood on the paving. Peaceful walk and parry practice are blood-free. Reduce motion stops the camera orbit and zoom.

**Auto-parry** starts enabled. When you are free to defend and have at least 17 stamina, it catches a blade at impact. It spends 17 stamina and gives a weaker counter. Either kind of deflection puts assistance on a 2.1-second cooldown. You can always attempt a manual deflection when your guard is available. Esc opens the toggle, and the game remembers your choice locally.

**Manual timing** rewards a last-moment tap with a longer counter window, 26 stamina and more pressure on the enemy. The base parry window lasts 150 ms from the press. Parry cancels a normal slash, but cannot cancel a dodge, stun or drink. Missed parries have a 340 ms cooldown measured from the press. A successful parry staggers the enemy and opens a short riposte window. Dodge **red shockwaves**. They cannot be deflected.

A three-hit chain uses 12 stamina per strike. Dodge costs 26 and protects for 218 ms. Stamina recovers after a short break. The attack and dodge buffer keeps a tap for up to 125 ms during recovery. Parry is never queued. The combat simulation steps at 120 Hz and advances to the input event timestamp before processing the button. Display refresh rate, rendering cost and hardware still affect responsiveness.

**Posture** appears as a thin gold bar under each fighter's meters. Blocking protects health but puts pressure on your stance. At full pressure you stagger. Attacking and deflecting build enemy posture. If their posture breaks, close the distance and press J within 2.15 seconds for a vault finisher. Depleting their health triggers a grounded thrust automatically. Victory saves after the camera sequence. Practice spirits cannot be finished.

**Enemy decisions** depend on range, the previous attack and the individual move pool. Guardians can sidestep into a reply, or brace and turn an ordinary slash into a counter. The wind-up stays committed once it begins. A well-timed dodge opens a bonus riposte. Tap J to take it.

| Combat art | Effect | Stamina | Cooldown |
| --- | --- | --- | --- |
| Rainstep | Lunge through a defensive stance and stagger the guardian | 23 | 3.4 s |
| Moon Arc | Wide cut with high posture damage that catches sidesteps and interrupts the landing | 30 | 5.2 s |

| Bell | Guardian | Attack pool |
| --- | --- | --- |
| Cedar Hollow | Ash Ronin | Cuts, quick strikes and delayed heavy swings |
| Foxfire Court | Lady of Embers | Rushes, cuts and quick strikes |
| Mirror Ford | Reed Dancer | Sweeps, quick strikes, rushes and cuts |
| Moss Abbey | Mountain Monk | Heavy blows, cuts and red shockwaves |
| Moonfall | Bell Warden | All six attacks |

## Map, inventory and saves

Select a map symbol to guide the compass. Select it again to clear it. Cross either river at one of three bridges. Blue stars mark charms. Choose one collected charm in the pack outside combat. The Moonstone adds 35 ms to the parry window. Other charms affect dodge cost, riposte damage, stamina recovery and health on parry.

Tea restores 46 health. Springs and victories refill all three drinks. The game stores one local checkpoint for both modes. Clearing a bell, collecting or equipping a charm, and resting at a spring update the save. **Continue** starts at the last completed bell or spring with the saved inventory. The new valley uses its own save key. Earlier Three Bells saves stay separate. File URLs may have different storage depending on the browser and path.

## Animation and modelling

The [motion studio](forge/README.md) includes a Godot 4.8 scene for replaying, slowing and stepping through the two finishers. Blender 4.3.2 produces the original masks, armour, headgear and katana. The browser renderer uses the exported geometry and samples of twelve cubic Godot animation tracks. The game runs without either editor.

## Build and test

With Node.js 20 or newer, run these commands from the repository root.

```sh
node --test tests/journey.test.cjs
node build.cjs
```

The build bundles source, CSS and all three ambient tracks into **Veil-of-Rain.html**. Supply an unused output path to create a second copy. For optional local hosting run `python -m http.server 8000` in this directory and open [localhost](http://localhost:8000/).

- `src/valley.js` defines locations, routes, charms and guardian moves.
- `src/world.js` bakes seeded 3D terrain into colour and depth buffers.
- `src/game.js` simulates combat, navigation and checkpoints.
- `src/rig.js` poses the 3D limbs, scarf, hands and blades. `src/render.js` draws the world, contact sparks and weather.
- `src/cinema.js` stages the two finishing sequences with a moving perspective camera. Reduce motion holds the camera still.
- `src/app.js` handles input, camera, menus and local storage. `src/pack.js` draws the map.
- `src/sound.js` mixes positional effects with stereo rain, stream and grove recordings generated with Sound, edited into loops of 30, 20 and 20 seconds.

The valley is a compact, continuous open area with a three-quarter exploration camera and perspective finishers. The game is designed around short duels and quiet stretches between them.
