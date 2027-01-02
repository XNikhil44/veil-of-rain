# Living Rain · First playtest

Invite 10–20 people to play for up to 20 minutes each. Split first sessions between Journey and Peaceful walk. Include keyboard, mouse and touch users. Ask for consent to take anonymous notes. Tell players that Journey includes stylized blood and that they can turn it off in Controls & sound. Start at a comfortable volume.

## Before giving hints

Ask the player to try the game and decide what to do. Avoid demonstrating the controls or mentioning meditation. Start the timer when the valley appears. If someone needs help, record where and when before you offer a hint. Let them stop whenever they like.

Copy one row per session. Use a dash for things you could not observe and N/A for combat in Peaceful.

| Session | Device, browser, audio | Mode | First bell without help, time | First guardian win, attempts | Voluntary rest, duration | First point of confusion |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | | | | | | |

## After the session

1. How did you decide where to go first?
2. What changed after you rang a bell? Which sound would you keep, lower or remove?
3. When did you want to stay still? What made you move again?
4. Did a deflection or a stone activation ever feel late or unclear? What did you expect to happen?
5. Would you reopen the game tomorrow? What would you do first?

For a second, guided pass, compare rain under shelter with rain on a bridge. Try a manual deflect in practice, switch modes and confirm the first save survives. On touch, check whether the right thumb covers the guard cue. Note any audio clicks, lost taps, menu overlap or freezes with the device, browser and exact steps.

Report counts with the number of players who attempted each activity. Separate prompted rests from spontaneous ones. Record return intent separately from actual next-day returns. No player results have been collected in this template.

## Echoes of Rain · 20-player pilot

Recruit 20 independent volunteers, with permission. Divide first sessions evenly between the two paths. Rotate the old and new builds for participants who agree to a second pass. Use separate profiles to avoid mixing saves. Keep the first pass unprompted. Do not rush a listening session. Ask what the player thinks caused the first defeat and whether they noticed a change after the first bell.

Use the following design targets to ask questions about the build. Leave unavailable observations blank. A percentage is meaningful only alongside the number of eligible players. Keep Journey and Peaceful results separate.

| Observation | Eligible group | Initial target |
| --- | --- | --- |
| Understand first objective unaided | All starters | 80% |
| Choose to continue for five minutes | All starters | 70% |
| Beat first guardian in three attempts | Journey players attempting a duel | 60–80% |
| Name the returning sound unaided | Players restoring a voice | 80% |
| Meditate without prompting | All starters | 40% |
| Would recommend to a friend | People answering | 50% |
| Actually return next day | Volunteers who agree to follow-up | 25% |

End with “If the game disappeared tomorrow, would you download it again? Why?” Treat silence or missing observations as unknown. The game does not send player activity to a server. No pilot observations are claimed.

## Falling Steel v0.6 checks

1. In 3D practice, dodge a red tackle sideways, then jump the low sweep. Repeat while holding guard. Record any cases where the warning was obscured.
2. Try a jump followed by Slash, Heavy or Dodge on separate attempts. Check the same actions on touch. Watch the feet on landing and after a reversal.
3. In a Warden duel, try a posture finish and a health finish. Check both takes with blood disabled and with reduced motion on. Note the frame of any lost grip or foot slide.
4. Turn the camera half a turn near the water with headphones at low volume. Listen for the change of side, the delay between a bamboo cut and its fall, and whether the rain masks a leap cue.
5. Record browser, device, frame rate and input method separately. Simulated fights cannot measure display latency or listening comfort.

## Pawprints in Rain v0.7 on physical devices

Use a fresh browser profile for each run. Test Safari on iPhone and Chrome on Android with a real touch screen. Include a desktop with keyboard and headphones. Record the model, OS, browser version, display refresh rate, audio output and power-saving mode. These checks remain open until performed on hardware.

1. Enable **Show device FPS and frame times** in Controls & sound. In **Fox trail · 3D**, allow 15 seconds for warm-up. Note FPS, p95 frame time and render size during rain, a sprint and a duel. The local display samples up to 120 animation frame intervals. It cannot measure end-to-end touch latency.
2. Use the stick, turn the camera, open Fox and try Stay and Whistle. Rotate the device with the panel open. Verify that each collected sound and the close control are reachable. Pick up a sound and reopen the game to check the save.
3. With low-volume headphones, compare paw steps, the cone landing, the two scratches and the fox breathing against the rain. Try again on the speaker. Confirm that muted play still shows the glint and that Reduce motion avoids the close camera move.
4. In practice, hold movement while jumping and tackling, then guard and release. Interrupt a held input by switching apps. Confirm movement and guard release on return. Repeat after ten minutes and note any heat-related slowdown. For input latency use a high-speed recording of the finger and screen together and record the capture frame rate.

## The Sixth Voice v0.8

1. Start the prologue and try the two knocks with and without audio. Try leaving before the last page. Confirm that the thread only persists after completing the scene. Rotate a phone while choosing.
2. Restore the bells in a different order on each path. Check the named speaker, ordinal, and reply after returning to a keeper. Collect all five letters. Look at the beam at Reed House.
3. Whistle, then sit together. Interrupt the first attempt. After eight continuous seconds, open Breathing room and complete the scene. Check that approaching the fox is still possible around the river and in Reed Moon.
4. Spend Moon Arc in a campaign duel. Compare a manual deflection with automatic assistance. Confirm the cooldown refresh occurs once, with no change to the parry window or practice fights.
5. Compare both endings using separate saves. Check the fox name, response, the two cups and the lanterns. Test that a replay cannot award bond twice. Ask players which detail they remembered and whether the audio gave them enough time to read.

## Rain Script v0.9

On 28 December 2026 the build passed 97 automated tests. The bundled integration harness covers keyboard and mouse actions, touch simulation in two orientations, save isolation, story and the ink lesson. Desktop cloud Chrome showed the 3D duel, movement objective and return to the title. Physical phone and independent human playtests remain open.

### Render workload

Run `node tests/frames.cjs` and `node tests/frames.cjs --ink` with Node 24 and `@napi-rs/canvas`. To compare an earlier checkout, run the same benchmark script by absolute path from that checkout. One sequential run in the same workspace gave these times in ms, with the median followed by p95.

| Software 3D at 540 × 304 | 0.8.1 | 0.9 standard | 0.9 ink |
|---|---:|---:|---:|
| Walk | 35.18 / 43.98 | 17.97 / 22.08 | 22.29 / 30.04 |
| Practice duel | 10.77 / 33.91 | 7.93 / 16.35 | 12.55 / 24.31 |

Each scene renders 26 warm-up frames then 100 timed frames with two simulation steps per frame. These are render-call costs. The measurements exclude simulation, display scheduling, browser UI, audio and input latency. Timing varies with host load. In this run the ink duel had higher median cost than the original and lower p95.

### On a phone

1. Enable the frame display. Compare 30 seconds of the ink lesson with regular practice. Pause after each and record the renderer, resolution, FPS, p95 and frames over 50 ms. Keep model, OS, browser, orientation and thermal state with the results. The game keeps this report in memory only.
2. Move, touch the stick with a second finger, release that second finger, then turn the screen. Check that the first finger controls movement and releases cleanly. Guard while moving. Interrupt a press by switching apps.
3. Ask a first-time player to complete the seal without coaching. Note when they notice the wash and the planned move. Compare muted, headphone and reduced motion runs. Record missed deflect cues and whether the blade masks the rain.

## Rain Script v1.0

28 December 2026. All 100 tests passed with Node 24. The bundled integration harness passed the default, touch, story, ink and both Garden runs. It uses a simulated DOM, native Canvas and stubbed audio. The new cases cover blade velocity through contact, guard cancellation with and without stamina, turn recovery, wallpaper changes, rendered frame changes, audio fallback, zero-volume recovery, campaign isolation and saved ink choices.

Cloud Chrome showed the 3D Journey on launch and accepted movement, guard, dodge and slash in the preview. The Garden meter registered non-zero samples on Lotus Drift and Snow Lanterns. Switching scenes, mute, unmute and hiding and restoring the dock worked. The meter is upstream of device volume.

### Still to check on hardware

- Try a cold launch on iOS Safari and Android Chrome. Check a locked screen and a tab switch. If audio needs a new gesture, use Play sound. Listen for pops at the loop boundary and check that the mix stays gentle with headphones.
- Change scenes in portrait and landscape. Confirm touch ripples line up after zoom and full screen. Check that a tap restores the controls.
- Use the phone checklist above to measure performance and ask independent players to try the first bell. No physical phone, headphone listening test or external playtest is included in these results.

## Mobile and audio v1.0.1

28 December 2026. All 104 Node tests passed with FFmpeg installed. The bundled harness passed default, story, ink, touch, timing, Garden and touch Garden runs.

- **Audio**. The three decoded stereo sources had peaks of −5.26 dBFS for rain, −3.46 for brook and +1.67 for grove in floating-point samples. After processing, each peaked near −11.4 dBFS before mixing. The cloud Chrome preview measured left and right separately after the output limiter. The test lowers the ambience while the cues play. The result describes the browser signal. Direct local media playback bypasses decoded-buffer processing.
- **Timing**. With an identical guard and impact, 500 ms of wall time previously advanced 43 to 46 simulation steps depending on frame spacing. Now each run at 10, 20, 30, 60 and 120 Hz advances 44 steps with 433 ms of counter time left. Reproduce with `node tests/browser.cjs Veil-of-Rain.html --timing`.
- **Combat**. Cloud desktop Chrome showed an initial 38 FPS sample followed by 57 FPS with a 17 ms p95 frame interval and one frame over 50 ms in the last 120 frames. This used Canvas + Ink at 446 × 306. Performance varies by device.
- **Layout**. A preview-only touch layout in Chrome covered 390 × 844, 844 × 390 and 320 × 568. A portrait HUD overlap and a keyboard-only practice hint were corrected. Simulated pointer tests exercise camera changes during movement, multiple touches, cancellation, rotation and aerial actions.

Physical Android and iOS performance, Bluetooth delay and actual headphone playback remain unverified. To finish those checks, use the phone checklist above, listen for left then right under **Sound Garden → Mix → Headphone check**, then enable **Show device FPS and frame times** and pause after a minute of Parry practice. The measurements stay on the device.

## The Last Post v1.1

Run `node --test tests/*.test.cjs` and build a fresh offline page with `node build.cjs /tmp/last-post.html`. Run `node tests/browser.cjs /tmp/last-post.html --post` with and without `--touch`. The latter exercises the portrait layout in a simulated environment. The browser harness uses a native canvas with a simulated DOM and audio.

- Check the new title shortcut and the walking entrance past the Warden. Open the mailbag and fold the first page. Reading it later should still start at page one.
- Try each outer bridge. Cross to Rope House and open the centre span. Confirm the shortcut stays open after Continue. Try a map marker on the other bank before and after unlocking it.
- Follow the fox to both memories. On the second trip check the bend at the bridge exit and listen for scratches. Check that finding silk and the wooden tag leaves the original six keepsakes alone.
- In Journey, lose a duel, retry, and clear both fights. Check for Sayo’s second strike and the Collector’s delayed ring. Check your original valley and Warden victories are unchanged.
- In Peaceful walk, try the wrong answer before the right one. Attempt the tower early. Return with both seals and the key. Use separate test saves to compare the final choices. Revisit the tower to verify the reward is granted only once.

The automated story tests use fixed movement inputs, controlled enemy health for finisher coverage and saved game fixtures. They do not measure hardware latency or how difficult these fights feel to players.

## Cloudbreak v1.2

Run `node --test tests/*.test.cjs`, then build a fresh bundle with `node build.cjs /tmp/cloudbreak.html`. Run `node tests/browser.cjs /tmp/cloudbreak.html --ridge` with and without `--touch`. This uses the native canvas, simulated DOM, touch profile and audio. Physical phones, headphones and player difficulty require separate checks.

- Check the title entry, both save slots, the First Snow transition and Continue. After taking the hook, confirm the compass switches from Kite Landing to Storm Loom without selecting a marker.
- Try to jump a gap and use a locked ring. Traverse all four links in both directions, including the hidden islands. Call the fox on arrival and verify it appears on the correct bank.
- Test sight and noise from opposite sides of the sentry. Let the alert drain, sneak up and strike. Reload to verify the sentry stays gone. Try a frontal approach in another save.
- Check Iori’s follow-ups, Tsuru’s delayed rings and the three outcomes at Rain Archive. The automated finisher tests set enemy health low to isolate the transition after a winning hit.
- Compare Rain Script on and off with **1** in the same position. Check dark clothing, sunlit grass, red cloth and cyan timing cues. The palette test checks highlight separation and limits dark stamp contrast on canvas.

## World and camera polish · v1.2.2

Automated checks: the five new world-polish cases cover large movement impulses at bell and torii posts, standing bamboo and jumpable stumps, fox obstacle avoidance, camera retraction/recovery and the close-shoulder fallback. Existing fox guidance tests include collecting all six keepsakes continuously and crossing the lake perimeter without getting stuck.
 
Run `node --test tests/*.test.cjs` and build with `node build.cjs Veil-of-Rain.html`. The browser harness covers desk/touch inputs, the Cloudbreak hook and stealth animations, Last Post, story, Sound Garden and deflect timing. The harness simulates inputs and audio routing; it is not physical phone/headphone testing. Inspect the gate, grove bell and close obstacle camera on a real GPU as well. For steps, walk toward a stem, cut, jump over the stump, approach the lantern beside the bell and circle the fox while it follows. Listen for footfalls only during actual movement.

Known limits: the added collision volumes cover Reed Moon bells, torii, lanterns and upright bamboo/stumps, not every tree, rock, leaf or moving fallen branch in the entire valley. A close obstruction can cause a temporary shoulder shift. Hardware frame pacing, audio latency and real-device listening still need human testing.


## Frame pacing and collision performance · v1.2.3

Same execution environment, Node.js 24, CPU-only scripted workloads (not real device FPS). Compared v1.2.2 with v1.2.3, using `node tests/performance.cjs`:

| Workload | v1.2.2 median | v1.2.3 median |
| --- | ---: | ---: |
| 24,000 collision probes | 37.62 ms | 16.61 ms |
| 540 camera updates | 112.39 ms | 30.42 ms |

All 24,000 probe values produce the identical SHA-256 digest. The existing Canvas Ink workload (`node tests/frames.cjs --ink`, 540×304) had walk p50/p95 27.68/48.92 ms before vs 27.27/54.73 ms after, and dojo 16.01/26.63 ms before vs 15.01/24.00 ms after. These are single-run measurements and walk tail latency remains variable; do not extrapolate to GPU or phone FPS.

Regression checks compare indexed stems to the full-scan path, including cut heights and cell boundaries; exercise adaptive quality floors, scene transitions and recovery; and retain all earlier world, fox, combat and audio tests. Physical validation remains open: check actual Android/iOS frame pacing and heat, landscape/portrait transitions, and parry audio latency using headphones. No new map or combat damage/timing changes in this patch.

## Shelter and sound · v1.2.4

- In the original valley, activate Reed House and walk through the main shoji in Drizzle or Storm. The existing cutaway transition now also controls precipitation opacity and wind on the traveller's cloth. At full cover, the third-person effect renderer skips its outside motes and rain/snow loops. Walk back onto the path and check that effects return gradually.
- Jump and land in the dining room in Storm: expect a wooden landing instead of a muddy footfall. In Snow, the fox's indoor paw cue is wood, and its prints and the traveller's outdoor ripples do not appear on the house floor.
- With headphones, compare the rain, water and wind just outside and inside. The audio target curves are continuous and leave a quiet exterior rain bed under the roof. Check that tea, shoji and other local cues remain clear. The direct-media fallback uses the shelter gain targets without claiming low-pass filtering where Web Audio is unavailable.
- Verified with Node 24: 133 unit/regression tests, including the shelter transition, indoor ground effects and stereo gain curves. Portable build succeeded. Canvas/DOM harness passed deflect timing at simulated 10, 20, 30, 60 and 120 Hz, touch rotation during grapple and takedown, and Sound Garden wallpapers, mute recovery and save isolation. Physical phone/headphone listening and hardware frame pacing remain to be tested.
