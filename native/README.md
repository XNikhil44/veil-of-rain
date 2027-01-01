# Veil of Rain · Cedar Hollow

A standalone Godot 4.8 game for desktop. Cross the cedar bridge, listen to the rain, and wake a single shrine bell. You can take the path in peace or duel the Ash Ronin.

## Play on Windows

1. Extract the entire branch ZIP, or check out `godot-development`.
2. In the standard Godot 4.8 Project Manager, choose **Import** and select **native/project.godot**. The other project in `forge/` is the animation studio.
3. Open the project, wait for the audio import, then press **F5**. The project uses GDScript and the Compatibility renderer. It needs no npm packages or .NET runtime.

Choose **1** for Begin journey or **2** for Peaceful walk. Walk north over the red bridge. Approach the bell and press **E**. In a duel, stand within sword reach. Tap **K** as the gold meter turns blue, then **J** to counter. Three counters and a regular cut can defeat the guardian. Health and stamina reset on retry.

| Action | Input |
| --- | --- |
| Move | WASD or arrows |
| Ring bell, challenge or retreat from a duel | E |
| Listen in the garden, stand | R or move to stand |
| Strike or counter | J or left mouse |
| Timed parry | K or right mouse |
| Dodge during a duel | Direction and Space, or Space to step back |
| Pause and mix sound | Esc |
| Mute or unmute | M |

## Scope

This first native chapter includes one area, one guardian, peaceful play, retries, rematches and free exploration. There is no permanent save yet. Returning to the title starts over. The five-bell browser game, its local storage and the motion studio are independent. Other regions, inventory, finishers, assisted guard and touch input are still exclusive to the browser game.

## Development

Run from the repository root with a Godot 4.8 executable on your PATH.

```sh
godot --headless --path native --import
godot --headless --path native --fixed-fps 120 --script tests/check.gd
godot --path native
```

The first command imports the audio on a fresh clone. The second drives the scene with keyboard inputs and checks collisions, timing, stamina, pause, retry and both endings. For a visual playtest, cross the bridge in each direction, look for camera obstructions, listen for the change in footing and verify the parry meter against the sword swing.

- `CedarHollow.tscn` connects the garden, camera, sound and interface.
- `game/session.gd` handles input, physics at 120 Hz, character movement and mode changes.
- `game/duel.gd` is independent of rendering. It owns the attack patterns, stamina, 150 ms parry and dodge timing.
- `game/garden.gd` builds deterministic scenery with batched meshes and collision shapes.
- `game/sound.gd` mixes three stereo beds and precomputes short effects.
- `art/warrior.gd` joins the equipment with articulated limbs and samples the animation curves.

The native folder is self-contained. Its MP3s come from the repository's assets folder and use looping Godot imports. The motion curves come from `forge/motion.gd`. To refresh the mesh data after a Blender export, copy the JSON object after `const armour=` in `forge/armour.js` into the DATA constant in `native/art/kit.gd`, leaving off the trailing semicolon. The browser game never reads from this folder.
