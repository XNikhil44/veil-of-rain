# Veil of Rain · Motion Studio

Open `project.godot` in Godot 4.8 and press **F5**. The native scene is a workbench for the two finishers. It shows the original equipment, two articulated performers and the moving camera on a simple shrine stage. The browser game adds cloth, guardian variations, blood, sparks, the valley and sound.

| Key | Action |
| --- | --- |
| 1 or 2 | Grounded thrust or vault |
| Space | Pause or resume |
| Left or right | Move by 1/120 second |
| S | Switch between normal and quarter speed |
| R | Replay the current take |

## Editing the animation

Change the control points in `motion.gd`. Each row contains time and three channel values. Gameplay uses normalized time so changing the poses preserves combat timing. The two cinematic takes use seconds. Both run for 2.44 seconds. The lead track stores both ankle positions along the court and the front toe lift. The settle track controls weapon release, blade return and hand relaxation. The flight track drives the two knee lifts and torso pitch during a gameplay jump. The pet track controls knee bend, upper body pitch and the stroke along the fox’s head. The toss track positions the throwing hand and the cone until release at 0.28 seconds. Try these two interactions in the browser via Fox trail → Fox. The motion bench plays the finisher curves directly. To test and regenerate the browser samples run these commands from this directory.

```sh
godot --headless --script check.gd
godot --headless --script bake.gd
```

## Editing the armour

The studio archive includes `Shrine-Armour.blend`. It has two display mannequins and six shared equipment meshes. The body joints, cloth and sword grip are animated in code. To generate fresh mannequins from the repository, run the following command in this directory with Blender 4.3.2 available on your path. Choose a new filename to keep existing edits.

```sh
blender -b --python-exit-code 1 -P smith.py -- Fresh-Armour.blend
```

To customize the set, use **Edit Mode** on the named mesh data blocks and keep the existing material slot order. Apply any mesh modifiers before saving. The exporter reads local vertices, so moving the display mannequins has no effect. Slot 12 takes each guardian's garment colour. Export from the saved file with this command, adjusting the filename if needed.

```sh
blender -b Shrine-Armour.blend --python-exit-code 1 -P export_kit.py
```

Each generation command replaces its corresponding JS data file in this directory. Copy `armour.js` and `moves.js` into the repository’s `forge/` directory if working from the separate studio archive. Reopen the scene to reload. Launch `index.html` from the repository root to see the new assets in game. The single-file release needs to be rebuilt with `node build.cjs` from the game directory.
