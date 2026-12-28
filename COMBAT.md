# Combat audit · Echoes of Rain

These are deterministic simulations. No human players took part. Every cell is 400 fresh duels using the katana, Wanderer and manual guard. A win means the guaranteed finisher has started. No timeouts occurred.

| Guardian | v0.2 J only, Reed / Stone | v0.3 J only, Reed / Stone | v0.3 variable defence, Reed / Stone |
| --- | --- | --- | --- |
| Ash Ronin | 388 / 400 | 34 / 22 | 400 / 400 |
| Lady of Embers | 174 / 398 | 0 / 0 | 386 / 391 |
| Reed Dancer | 49 / 393 | 0 / 0 | 399 / 400 |
| Mountain Monk | 0 / 299 | 0 / 0 | 355 / 373 |
| Bell Warden | 0 / 40 | 0 / 0 | 336 / 360 |

The original 4,000 fights and 2,000 experimental Stone fights reproduced byte for byte at revision 4647153a. The experiment's flat 1.10 multiplier was discarded. Ordinary hits against a committed wind-up now have reduced impact. Repeating exposed attacks invites a visible guard and reply. A well-timed heavy, a flank or a manual counter creates a stronger opening. Parry practice is safe.

## Repeat the checks

Run each command from the repository root with Node 24.

```sh
node tests/stance-benchmark.cjs > spam.csv
node tests/stance-benchmark.cjs --react > react.csv
node tests/stance-benchmark.cjs --jitter > variable.csv
```

Each invocation uses the same 100 seeds, 1.90 and 2.65 metre offsets, two stances, five guardians and two tap periods of 30 or 40 ticks. Simulation runs at 120 Hz. Every duel starts independently. Seeds repeat across conditions.

- **Repeat J** won 56 of 4,000 updated duels, down from 2,141. No movement, tea, skills or defences are requested.
- **Timed defence** won 4,000 of 4,000. It can inspect enemy state directly and attempts a guard or a lateral dodge against shockwaves with about 92 ms left. It counters openings and avoids attacking into a visible guard or wind-up.
- **Variable defence** won 3,800 of 4,000. A separate seeded random stream selects a lead between −40 and +200 ms per attack. A negative lead skips the defence. Attack choices are the same as timed defence.

These bots read the simulation and never need to recognize a visual cue. The test cannot estimate player win rates, enjoyment, input lag or whether every weapon is balanced. In particular, zero J-only wins after the first boss and the strong reactive scores warrant checking how easy the first defensive lesson is to understand. See [the player protocol](PLAYTEST.md).

## v1.0 movement and blade contact

An eligible dodge can replace a raised guard. Existing dodge costs, recovery, air limits and the guard cooldown still apply. An unaffordable dodge leaves the guard in place. The normal deflection window remains 150 ms.

The blade uses two cubic curves meeting at the authored contact pose. Their tangents match on both sides of impact. The simulation also drives shoulder balance and enemy footfalls from displacement. Run `node --test tests/ink.test.cjs` for the transition and contact checks. The earlier win rates above refer to their original revisions.
