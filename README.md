# Veil of Rain · Cloudbreak v1.2.4

The valley has gone quiet. Only the rain is left. Five guardians hold the sounds of the forest, and you can bring them back with a sword or with a little patience.

![The traveller and fox at the Reed Moon gate](assets/reed.jpg)

## [Play v1.2.4 in your browser](https://veil-of-rain-nikhil.snowynightingale512.chatgpt.site)

## 1.2.4 · Shelter and sound

- Enter Reed House during rain or snow: the precipitation and outdoor cloth movement ease away at the door rather than switching abruptly. Outdoor motes and precipitation skip their draw loops in the sheltered third-person view.
- Rain remains audible inside, with softer high frequencies and attenuated outdoor wind and stream beds. The original stereo field, mixer controls and sword cues remain intact.
- Indoor jumping lands on wood; the fox has a light wooden paw cue. Indoor footsteps leave no water ripples, and the fox leaves no snow prints on the house floor.
- The map, save format, enemy timings and deflect window are unchanged. See [PLAYTEST.md](PLAYTEST.md) for regression checks.

## 1.2.3 · Frame pacing and collision performance

- Reed Moon uses a compact spatial grid for bell, torii, lantern and bamboo collision probes. Camera, movement and fox checks retain the same narrow-phase collision rules, including cut stumps.
- Reuse identical camera boom probes instead of repeating them when the shoulder angle has not changed. Canvas fallback precomputes static terrain shading and avoids painting hidden mountain ridge pixels.
- Adaptive rendering retains separate Canvas and WebGL quality floors, discards long frame gaps and resets its sample streak when the scene/renderer changes. Combat simulation, parry windows, audio, palette and saved progress are unchanged.
- Reproduce the collision and camera benchmark with `node tests/performance.cjs`; see [PLAYTEST.md](PLAYTEST.md) for measurements and remaining hardware checks.

## 1.2.2 · World and camera polish

- Bell frames, lanterns, torii posts and standing bamboo in Reed Moon are solid. Walk around them, or cut bamboo and jump over low stumps. Ring bells from beside the frame with **E / Use**.
- The third-person camera retracts before reaching a solid landmark and returns gently to its usual distance when the path clears. Precise scenery geometry stays opaque rather than melting into the reveal pattern. Rain Script retains more original colour, with less print over nearby character silhouettes on WebGL.
- The fox keeps its actor shading when it crosses in front of the camera. It tries to pass on the dry side of a solid obstacle without teleporting through it. Its paw cycle and sounds follow actual distance moved.
- No changes to story saves, deflect timing, combat damage, or the rain and nature mix.

## 1.2.1 · Crossing the gap

- **Grapple** with **E / Hook**. The traveller loads the line, pulls from the wrist, tucks the legs and reels the hook in before landing. The flight time varies with distance.
- **Silent takedowns** use a shoulder step, a continuous draw cut and a stagger into a kneel. The camera briefly moves to the side to show both characters. Reduce motion keeps the camera steady for both actions.
- **Clarity** improves in portrait mode. The 3D canvas now uses its longer side vertically. Lighter ink hatching and fewer rain streaks on small screens help keep the blade visible.
- **Sound Garden → Mix → Headphone check** samples a longer window to catch soft cues at lower frame rates. The result describes the signal inside the browser. Check the left and right sides by ear at a comfortable volume.

## 1.2 · Cloudbreak

An answer arrives on a kite. Above the valley, a girl is still counting the people she pulled out of the flood. One name has vanished from the register.

- Choose **Cloudbreak** to use your Journey save. If you finished The Last Post, revisit First Snow and choose **Follow the kite**. Your earlier choice changes the opening. Either campaign can also enter from **I → Visit Cloudbreak**.
- Take the sky hook with **E / Use** at Kite Landing. Approach a gold ring and press **E / Hook** on solid ground. Follow the compass across two chasms or ask your fox to **Find a trail**. There are four two-way crossings, including two to hidden islands. The five land masses cover a span of 185 m north to south and 160 m east to west, including the gaps.
- In Journey, press **C / Sneak**, approach a patrolling sentry from behind and press **J / Slash** when the silent takedown prompt appears. A full alert starts a duel. You can also slip around the patrol. The two bosses are immune to stealth kills.
- Deflect Iori’s quick follow-ups at Storm Loom to unlock Split Sky. At Chime Court, move clear of Tsuru’s staggered bell strikes. Peaceful walk replaces both fights with questions about the people on the line.
- Both hidden memories unlock a third choice at Rain Archive. Fold the page to keep exploring before you choose. Rest stops and cleared patrols are saved independently from The Last Post.
- Rain Script retains more colour and shadow detail, with a lighter print pattern and less grain. WebGL scales up to 1600 × 900 when the display and frame budget allow. **1** toggles the print. Approach a ravine to hear the water beneath the wind.

## 1.1 · The Last Post

A letter survived the flood without a single drop of water inside. The fox knows how to open it. Your job is to find out who was supposed to receive it.

- Choose **The Last Post** on the title screen to enter with your Journey save. You can also walk north past the Warden’s court in Reed Moon, or open **Map (I) → Visit The Last Post** on either campaign. Use **G** to return to the original valley.
- Press **E / Use** at the red box. Advance with **E**, choose answers with **1–3** or tap the text buttons. Fold an unfinished letter with **Esc**. The story waits while you read.
- The new trail runs 95 metres north and reaches 86 metres across at its widest point. Take either bridge over the gorge. Find the stamp in Ash Orchard and the address at Rain Mill in either order. Reach Rope House from the far bank to lower a third bridge. Tap any of the eight map markers to guide the compass.
- In Journey, Sayo can follow up an attack as her health falls. The Toll Collector marks the ground under you before a delayed strike. In Peaceful walk, listen for the knocks and read the address to pass both encounters without combat.
- Check Dye Yard and Fox Grave for two optional memories before making your last choice. After you open the mailbag, **Fox → Find a trail** leads you to the closest missing memory. The tower has two endings by default and a third if you found both memories. Your decision stays with that save. Your fox wears a small keepsake afterwards.
- A completed stop saves progress, refills tea and becomes a place to rest. **Continue** resumes at the most recent stop if you saved on the northern trail. Journey and Peaceful walk have separate progress.

## 1.0.1 · Mobile controls and headphone check

- Choose **Sound Garden → Mix → Headphone check** at low volume. Listen for one soft sound on the left, then one on the right. This checks the browser’s output before it reaches the device. No microphone is used.
- A shared stereo envelope reduces sudden peaks in decoded rain, brook and grove recordings. Water ripples follow the water slider. A quiet wildlife or chimes mix keeps its settings when you unmute.
- Guard, Dodge and Slash stay on the bottom row as skills appear. Changing cameras keeps the stick engaged. Slow motion now changes on simulation steps so the same parry leaves the same counter time across tested display intervals.
- See [test results](PLAYTEST.md#mobile-and-audio-v101) for coverage and limits.

## Rain Script · 1.0

**Sound paints the valley.** Each 3D frame is printed with five tiny carved marks that change density in the light. The traveller's footsteps, the fox's paws and the clash of steel wash colour back into that print. The same events drive the ASMR mix and the moving pools of colour. The marks still work when muted.

- Start **Ink duel**. Take a step, tap **K / Guard** on cyan, then press **J / Slash** to answer the blade. Finish the seal to bring the scene back into colour. Try again without taking damage. **E / Leave** returns to the title without changing the campaign.
- Journey and Peaceful walk open in 3D with Rain Script by default. Press **1** to toggle the print or **Y** for the classic valley camera. On touch, change **Rain Script** in **Controls & sound** or Pause. A previously saved choice to disable ink is respected. Listen near your fox or try a storm at Reed Moon. The preference is independent of campaign saves. Story scenes and the classic camera retain their own art direction.
- A manual deflect or perfect evade lets you see the enemy's planned attack during recovery. An enemy can still react defensively. Once the wind-up starts, follow the attack arc. Keep the manual deflect for the seal, even if auto-parry is enabled.
- Movement carries through a dodge, camera rotation eases into lock-on, and a jump tapped in the last 90 ms of descent can launch on landing. Late guard input waits for the end of short recovery. The base 150 ms deflect window and 120 Hz simulation are unchanged.
- The software renderer fades distant scenery earlier and skips hidden cells and dry water rows. WebGL uses a bounded nearest-light pass. Turn on **Show device FPS and frame times**, play for a few seconds, then pause for a local performance sample. See [test results and physical device checklist](PLAYTEST.md#rain-script-v10).
- A sidestep can replace a raised guard if you have enough stamina. This spends the usual dodge cost and keeps the guard cooldown. Try **K**, then **A + Space** in Parry practice. Enemy steps now follow the ground distance travelled.
- Turning and stopping shift the upper body over the feet. The sword continues through contact smoothly, with a fine leading edge on the slash, shorter sparks as they cool, scarf stitching and rain falling from the hat.

## Sound Garden

Open **Sound Garden** on the title screen. Tap the water in **Lotus Drift** to send ripples between the koi. Use the arrows to visit **Snow Lanterns**, where snow falls across the moonlit gate. Four 3D vistas are also available. **Wallpaper** or **H** hides the controls and requests full screen when supported. Tap the scene to bring the controls back. This is an in-browser wallpaper. Keep the tab visible for audio.

- **Mix** or **V** opens weather, light, season, framing and seven sound layers. The Garden remembers its own scene and mix. Master volume and mute are shared with the game.
- **Live** means the audio meter is picking up a signal after the limiter. **M** toggles mute. If you see **Play sound**, tap it to resume audio or recover from zero volume. If the mix has no active layers, this restores the water layer. Also check the browser tab and device volume.
- The portable build decodes the three recordings into looping Web Audio sources. **Soft ambience** indicates a filtered noise substitute when a track cannot decode. Opening unpacked files locally uses direct media playback.

## Reed House and winter light · 0.8.1

- Select **Reed House** for a visit using the peaceful slot. In your main journey, light the camp to the right of the starting path with **E / Use**. Walk north through the sliding screens. The doors open from either side and wait until you leave.
- Downstairs, pour tea in the dining room or read a letter in the study. Take the cedar stairs on the right, walking north. Upstairs, visit the bath, head south into the hall, then try the bedroom or the wind chime. **E / Use** interacts, **R** stands up. Walk south down the stairs to return.
- The fox settles its paws during petting and feeding. Its tail keeps a continuous rhythm during mood changes. Buffered dodges preserve the direction of the tap. A guard tap can queue during the last 65 ms of attack lock or a dodge.
- In **Reed Moon**, cycle **N** to snow. Walk across the frozen lake to the bell. Expect longer braking, small bursts of powder and a softer sound over ice. Dusk and rain restore swimming.
- The custom WebGL renderer uses a procedural sky, material highlights, a clipped reflection, filtered sunlight, screen-space contact shading, half-resolution mist and a film curve. The canvas fallback uses simpler shading and reflections. During sustained slow frames the game lowers the internal resolution while retaining 120 Hz simulation steps.

## The Sixth Voice

Start **The Sixth Voice** to use your Journey save with story scenes enabled. A white fox knocks twice on a loose board. Knock back, choose a thread, then follow the bells. Read at your own pace with **E**, choose with **1** or **2** and leave with **Esc**. The same controls are available as buttons. **Listen again** repeats the page’s sound. Dialogue is written and all choices work muted.

For a combat-free story, start **Peaceful walk** and open **Story**. Select **Two knocks** and enable **Show scenes after each bell** for automatic scenes. The Chronicle keeps ten memories on each save. Leave an unfinished memory to restart it later. Complete its last page to save your answer. Replays keep that answer and give no extra rewards.

- **Five bells** can be restored in any order. Each returns a different keeper’s voice. After answering, follow the compass from Story to collect a personal letter. If the keeper also offers a duel, interact a second time to start it. Letters hang at the lit Reed House.
- **Three shared memories** unlock by spending time with the fox. Sit close together with **R** or **Listen** for eight uninterrupted seconds. Complete a cone return and pet the fox. Bring a pocket sound to a lit Reed House. Open each memory via **Story** or **Fox → Shared memories** to earn a bond point, up to six.
- **Shared breath** unlocks through Breathing room. In Journey, the first manual deflection while a sword art is recovering refreshes both arts. This can trigger once per duel. Automatic deflections, practice and boss trials are excluded. The guard window stays the same.
- **Two endings** are chosen at Reed House after all five bells. The epilogue recalls your companion’s name and the time you spent together. New Game+ preserves the prologue and personal memories, resets bell replies and the ending, and backs up the previous Journey.

## Pawprints in Rain

Choose **Fox trail** to resume Peaceful walk with a trail already picked. Follow the little paw prints. If you stop, the fox turns and waits. Listen for two scratches, then walk up to the glint and press **E** or **Use**. Open **Fox** with **Z** and choose **Find a trail** for the next one.

- Four keepsakes are in the valley and two are in Reed Moon. Travel with **G**. Select a collected keepsake in **Fox & home** to hear it again. Each path saves its collection separately.
- Choose **Stay**, then press **O** or select **Whistle** to call the fox back. Try **Toss cone** on open ground. Watch the ears and tail as the fox picks it up and carries it back. The return count persists.
- Try **Pet** or **Feed berry** while standing still. The traveller kneels and reaches for the fox. Move to interrupt. Reduce motion keeps the camera at its usual distance.
- Approach deer slowly with **C**. Running scatters nearby birds. Watch for moths after dusk and listen for wet paw steps, wings and the fox breathing between showers.

**Try combat** in Parry practice. Let the first two cuts pass, watch the return, then deflect the falling blade on cyan. Sidestep the red shoulder tackle or clear it at the top of your jump. The next low sweep gives you a chance to jump and counter. The practice spirit cannot kill you.

| In combat | Keyboard | Touch |
| --- | --- | --- |
| Jump over a low sweep | U | Jump |
| Descending slash | U then J | Jump then Slash |
| Shoulder tackle | U then T | Jump then Heavy |
| Change direction in mid-air | U then direction + Space | Jump then stick + Dodge |

Each combat jump costs 14 stamina. Choose one air move per jump and allow for its usual stamina cost. A tackle pushes and strains the guard. It deals posture damage only. High cuts still connect, and a jump pressed at the last instant may be too low. A red tackle cannot be deflected. Its two low knocks sound different from the rising whistle of a plunge.

### What changed

- **v0.8** adds playable story scenes, shared memories, keeper replies, an optional combat reward and two playable epilogues.
- **v0.7** adds wildlife that reacts to movement and weather, fox commands, sound collecting and two Godot interaction tracks. Fighters transfer weight onto the lead leg and unwind during recovery. The new optional frame counter is in Controls & sound.
- **v0.5.1 fixes** are included here. The duel camera eases through changes of direction and distance. Stereo cues rotate with the camera, soften behind you and fall off with distance. Crossed attacks now check both sword edges during the last 49 ms of their wind-ups. A clash stops both swings and costs both fighters posture. Only a timed guard earns a manual deflection.
- **v0.6** adds jumps in both regions, attack and dodge options in the air, guardian leaps and a new practice sequence. Foot plants, terrain height, landing compression and trailing cloth drive the rig. Sliced bamboo tips, bounces and makes a sound where it falls. Both finishing takes use new footwork, a weapon drop, a kneeling reaction and a return to the scabbard.

Choose **Code → Download ZIP** on the main branch. Extract the ZIP and open **index.html**. All graphics, scripts and ambience are included.

- **Warden duel** starts a rainy, full-health rematch with a temporary character. Retry or return to the title without changing either campaign save.
- **Parry practice** starts a harmless sparring session. Tap K on cyan, then J to counter. A double cut can come back after the first deflection. Counter immediately to interrupt the reply or wait and deflect the second beat. Space alone retreats, while a movement key plus Space dodges in that direction.
- **Reed Moon** starts facing a small stand of bamboo. Press J or tap Slash at the gate. More stems grow around the western grove. Cuts persist for that visit. Leave and return to reset them. Peaceful walk leaves them undisturbed.

The sword path now drives the short edge trail, grip, elbow reach and shoulder rotation. Both fighters align to a common contact point on a deflection. The software renderer draws directly to the pixel canvas. WebGL culls groups of scenery outside the camera and can reuse water reflections between stationary frames.

Choose **Reed Moon** to visit the lakeside district in your Journey slot. From Journey or Peaceful walk, press **G** or use **Valley → Visit Reed Moon** outside combat. Return with G or interact at the entrance. Your current weapon, stance, charms, tea and campaign progress travel with you. Continue returns to the district entrance if you last saved there. The original valley checkpoint stays available.

- Swim to the island, walk west to the bamboo grove and climb the wooden stairs in the eastern village. Run and jump between roof ridges to reach the northeast bell. Use **E** to ring each bell. The three bells together add four stamina per second in both areas of the current slot.
- The **Warden of the Reeds** offers an optional duel on the north bank in Journey. Watch for a second cut below half health. The original five guardian victories remain separate. Peaceful walk has no Warden duel.
- Press **Y** to switch between the original view and third-person exploration in the main valley, including guardian fights. In Reed Moon, Y switches between follow and elevated views. Drag to look around. In combat, hold the middle mouse button to orbit. Left mouse attacks on press while locked on. Use the wheel to zoom. The compass and movement turn with the camera.
- In Reed Moon, use **Shift** to run, **U** to jump, **N** for dusk, rain or snow and **I** for the district map. On touch, push the stick to its edge to run. The Valley panel has weather and return controls. **Space** remains dodge and **L** stays Moon Arc across both areas.
- The 3D camera uses WebGL 2 when available. The software renderer has simpler water, lighting and grass. Low-power devices may run more smoothly in the original view. The new map has a boundary and some decorative objects are passable.

## Other ways to play

- **Sound Garden** unlocks all audio layers for a listening session. Press **V** or tap **Mix**. Try Red bridge, Night and Drizzle, then set the seven sliders by ear. You can also choose Maple pond, Bamboo pool or Bell court. This mode never writes campaign progress.
- **Peaceful walk** starts with the white fox. Follow the compass to a keeper, press **E** for a clue and solve the local puzzle. Hold **B** or the touch Echo button to reveal the source of a sound. Use the visual clues if you play muted. Then return to the marked bell. Each sound has its own seal. You can explore in any order.
- **Journey** takes you to a bell for a duel. After you win, the sound and its combat benefit stay with you. You can rematch a guardian. A keeper also offers an optional echo duel on a second interaction.
- **Parry practice** puts you in a harmless fight. Tap **K** when the arc turns cyan, then **J** when the blades spark. Press **E** to leave.

## The five lost sounds

| Guardian | Sound restored | Journey reward | Peaceful keeper |
| --- | --- | --- | --- |
| Ash Ronin | Wind and leaves | Dodge costs 3 less stamina | Mio in Crimson Forest |
| Lady of Embers | Crackling hearths | 6% more strike damage | Ren in Forgotten Village |
| Reed Dancer | Running water | Tea heals 56 instead of 46 | Sora at Moonlight Lake |
| Mountain Monk | Chimes | Manual deflection heals 3 | Jun at Black Cathedral |
| Bell Warden | Birds, frogs and crickets | 6 extra stamina per second | Hana on Snow Mountain |

Look for water near rivers or springs and listen for crackles beside a lit fire. Birds are active during the day, crickets at night. The weather changes about every 53 seconds and a day takes six minutes. Use **Valley → Sound & sky** to hold the weather or light, choose a season or open a meditation scene. Reduce motion also disables lightning flashes and parry slow motion.

The fox follows you, seeks nearby shelter in rain, leads you towards unread letters and lies down beside you during meditation. It gains three tails when the fifth voice returns. Visit Bamboo Sanctuary, the Underground Shrine, Spirit Garden and Ashen Battlefield for the remaining stories. **Valley → Chronicle** tracks voices, stories and achievements.

After all five bells, keep exploring and return to the camp at **Reed House** near the starting point. Press **E** there to choose an ending. Keeping the hearth lights all four camps. Releasing the bells brings wandering lights to the whole valley. The choice persists in that save.

## A walk with the fox

The first five keepers restore the five voices in Peaceful walk. The remaining four puzzles are optional in either campaign. A solved site blooms and stays restored. Unfinished puzzles restart on reload.

| Place | What to look for |
| --- | --- |
| Crimson Forest | Follow each new gust through the ribbons. |
| Forgotten Village | Each fire switch also flips adjacent hearths. Light all three. |
| Moonlight Lake | Align the mirrors with the arrows reflected below them. |
| Black Cathedral | Listen to the keeper and replay the four pitches. The pitch names are also visible. |
| Snow Mountain | Follow paw prints to the next call. |
| Bamboo Sanctuary | Turn pipes north. Each turn rotates the next pipe too. |
| Underground Shrine | Hold Echo to locate the hollow gate. The echo interval narrows as you approach. |
| Spirit Garden | Bring each lost light back to the centre. |
| Ashen Battlefield | Put the three memories in order by time of day. |

Try Echo in the western lowlands during rain or on the snowy eastern heights. Listen for a whisper and use the passage while holding Echo. During a duel, the same control highlights a moving rival. The wave shows direction and distance even with sound off.

**Valley → Fox & home** lets you name the fox. Pet it, feed it berries found with letters, play at a lit campfire or sleep until dawn at home. Six bonds reveal three memories. At a lit Reed House, choose a table position, blade display, lantern colour, flowers, fox bed and letter display. These are preset placements.

**Sound Garden → Mix → Focus, camera & saved mixes** includes three mix slots, framing options, 25- and 50-minute sessions, a five-minute break, sleep timers and wallpaper mode. A completed focus or study session unlocks the Jade robe. Press H or tap the scene to restore the UI. Keep the tab active for playback. Timers use wall time and check for completion when frames resume.

## Controls

| Action | Input |
| --- | --- |
| Walk or run | WASD or arrows, hold Shift to run outside combat |
| Hold Echo Sense | B |
| Jump in exploration or combat | U |
| Heavy attack | T |
| Sneak or switch stance | C or X |
| Open Valley settings, Chronicle and trials | V |
| Freeze a photo and save a PNG | P, then Save PNG |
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

**Valley → Blade** lets you select Gentle, Wanderer or Relentless between fights. Press X to cycle stances. Reed moves quickly. Stone takes longer to recover and rewards heavy strikes against vulnerable enemies. Mist extends a perfect dodge counter. Moon rewards a precise 105 ms deflect. A missed heavy briefly locks guard and dodge.

Find two, three, four or five letters to unlock the ōdachi, twin blades, spear and tantō in order. Their strengths are posture pressure, quick combos, spacing and manual counters. Sneaking before an encounter gives an opening, especially in heavy rain. Robes unlock at one, three and five bells.

Repeated swings can draw a guard and a fast reply. Look for a real opening. Ash Ronin chains draws. Lady of Embers leaves fire trails, then trades them for irregular strikes in dim light. Reed Dancer threatens the flanks, Mountain Monk marks the ground and Bell Warden combines echoes with follow-ups. Move out of marked circles before their inner rings reach the edge. [Read the v0.3 combat audit](COMBAT.md).

![A duel at Foxfire Court](assets/crimson.png)

**Blood effects** start enabled during the journey. Disable them in **Controls & sound** or the **Esc** menu. The setting persists locally. Successful hits scatter red droplets. Both finishers show a close-up of the blade entering and withdrawing, with an armour split, a stained edge and blood on the paving. Peaceful walk and parry practice are blood-free. Reduce motion stops the camera orbit and zoom.

**Auto-parry** starts off for new settings. Existing preferences carry over. When you are free to defend and have at least 17 stamina, it catches a blade at impact. It spends 17 stamina and gives a weaker counter. Either kind of deflection puts assistance on a 2.1-second cooldown. You can always attempt a manual deflection when your guard is available. Esc opens the toggle, and the game remembers your choice locally.

**Manual timing** rewards a last-moment tap with a longer counter window, 26 stamina and more pressure on the enemy. Outside Moon stance the base parry window lasts 150 ms from the press. Parry cancels a normal slash, but cannot cancel a dodge, stun or drink. Missed parries have a 340 ms cooldown measured from the press. A successful parry staggers the enemy and opens a short riposte window. Dodge **red shockwaves**. They cannot be deflected.

A normal katana chain costs 12 stamina per strike. A heavy attack costs 24. Dodge costs 26 before bonuses and protects for 218 ms. Stamina recovers after a short break. The attack and dodge buffer keeps a tap for up to 125 ms during recovery. A guard tap in the last 65 ms of a dodge can carry into recovery. The parry window begins only once the dodge ends. A neutral dodge retreats from the current opponent. The combat simulation steps at 120 Hz and advances to the input event timestamp before processing the button. Display refresh rate, rendering cost and hardware still affect responsiveness.

**Posture** appears as a thin gold bar under each fighter's meters. Blocking protects health but puts pressure on your stance. At full pressure you stagger. Attacking and deflecting build enemy posture. If their posture breaks, close the distance and press J within 2.15 seconds for a vault finisher. Depleting their health triggers a grounded thrust automatically. Victory saves after the camera sequence. Practice spirits cannot be finished.

**Enemy decisions** depend on range, the previous attack and the individual move pool. All five can commit to a plunge or tackle after their opener. Guardians can hop away, sidestep into a reply, or brace and turn an ordinary slash into a counter. The wind-up stays committed once it begins. A well-timed dodge opens a bonus riposte. Tap J to take it.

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
| Moonfall | Bell Warden | All six original attacks plus leap and tackle |

## Map, inventory and saves

Select a map symbol to guide the compass. Select it again to clear it. Cross either river at one of three bridges. Blue stars mark charms. Choose one collected charm in the pack outside combat. The Moonstone adds 35 ms to the parry window. Other charms affect dodge cost, riposte damage, stamina recovery and health on parry.

Press E at a camp to light the fire, refill health and tea and mark a checkpoint. The first camp also restores Reed House. Bells, springs and optional duel victories set respawn points. Collecting letters or charms and changing gear also saves progress.

Journey and Peaceful walk have **separate local saves**. Continue opens the last saved mode. When available, the old shared valley checkpoint is copied to the matching empty slot. The original key remains intact. A different browser, profile or local file path may have different storage. Keep the original file if you need its save. There is no cloud sync.

After five Journey victories, open Blade for **Boss Rush** or **No-hit rush**. One wound ends a no-hit attempt. Trials do not replace your checkpoint. **New Game+** asks for confirmation before replacing Journey and keeps letters, charms and weapon progress. It raises enemy health, resets the bells, outfits and ending, and leaves Peaceful walk intact. A pre-cycle backup is stored under `veil.bells.previousJourney` when local storage is available.

## Release scope

Nine regions share a single continuous valley. The underground shrine is an outdoor cave landmark. The nine optional echoes reuse the five guardian rigs with different attack pools. Sneaking grants an opening in a duel. Cloth and wind use procedural animation. Real-device performance, audio balance and player pacing still need [playtesting](PLAYTEST.md).

## Animation and modelling

The [motion studio](forge/README.md) includes a Godot 4.8 scene for replaying, slowing and stepping through the two finishers. Blender 4.3.2 produces the original masks, armour, headgear and katana. Foot placement and swing weight respond to travel speed, direction and landing. The browser renderer uses the exported geometry and samples of seventeen cubic Godot animation tracks. The game runs without either editor.

## Build and test

With Node.js 20 or newer, run these commands from the repository root.

```sh
node --test tests/*.test.cjs
node build.cjs
```

The build bundles source, CSS and all three ambient tracks into **Veil-of-Rain.html**. Supply an unused output path to create a second copy. For optional local hosting run `python -m http.server 8000` in this directory and open [localhost](http://localhost:8000/).

The optional integration check uses Node.js 24 and `@napi-rs/canvas`. After building, run `node tests/browser.cjs Veil-of-Rain.html` with that package installed. Repeat with `--touch` to exercise portrait and landscape touch handlers, including simultaneous guard presses and pointer cancellation. Use `--motion --touch` to rotate the simulated screen mid-grapple and mid-takedown, then check that the stick responds on landing. Use `--story` to check the prologue, fifth bell transition, epilogue and save migration. Use `--timing` to compare a counter across five frame rates. The recorded audio checks use FFmpeg if installed. Use `--garden` and `--garden --touch` for the six wallpapers, sound recovery and preference isolation. Use `--ink` to exercise Rain Script, input release and the performance report. It executes the bundled scripts using a native canvas, a simulated DOM and stubbed Web Audio. It cannot assess sound quality, browser layout or touch latency.

- `src/story.js` defines dialogue, unlocks, replies and bond progression. `src/theatre.js` stages the animated memories in a separate 3D scene.
- `src/living.js` manages the sky, stories and puzzles. `src/wild.js` manages animal behaviour, dry paths, fox commands and keepsakes. `src/places.js` and `src/weather.js` draw their models and effects.
- `src/panel.js` controls preferences and trials. `src/vista.js` renders the four perspective meditation scenes. `src/garden.js` draws the koi pond and snow lanterns.
- `src/valley.js` defines locations, routes, charms and guardian moves.
- `src/world.js` bakes seeded 3D terrain into colour and depth buffers.
- `src/game.js` simulates combat, navigation and checkpoints.
- `src/rig.js` poses the 3D limbs, scarf, hands and blades. `src/render.js` draws the world, contact sparks and weather.
- `src/cinema.js` stages the two finishing sequences with a moving perspective camera. Reduce motion holds the camera still.
- `src/app.js` handles input, camera, menus and local storage. `src/pack.js` draws the map.
- `src/sound.js` mixes positional effects with stereo rain, stream and grove recordings generated with Sound, remixed from the earlier recordings into staggered loops of 76, 61 and 66 seconds.

The valley is a compact, continuous open area with a three-quarter exploration camera and perspective finishers. The game is designed around short duels and quiet stretches between them.


The 3D renderer shares the main hero rig, fixed simulation and audio engine. The district geometry and collisions use `src/reed.js`. Camera and mesh generation live in `src/perspective.js` and `src/terrain.js`. The two draw paths use `src/shaders.js` and `src/raster.js`, with screen effects in `src/effects.js`.
