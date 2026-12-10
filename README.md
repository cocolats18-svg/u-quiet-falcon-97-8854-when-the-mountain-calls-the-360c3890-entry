# When the Mountain Calls: The ASCII Roguelike

An original browser ASCII roguelike: a seeded mountain pass of nine connected regions, one @ adventurer on keyboard turns, one quest per seed (recover a relic, break a curse, or drive out a beast), a true clue pointing the way, gear that gates the danger (rope for the chasm, lantern for the dark cave, charm for the beast), a pass that changes behind you on the way back, and death ending the run with its outcome reported.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no network request, no build step:

```sh
node serve.ts
# then open http://localhost:8080
```

Arrows / WASD move, `.` waits, `R` rests (+1 HP). Bump a creature to meet it: fight, sneak, use gear, or retreat — each choice costs something different. Pick up gear, reach the quest site, then walk back to the Trailhead. The pass will have changed behind you.

Screenshot scenes (real runs of the game, staged by URL): `?seed=20261211&scene=cover|encounter|return|end`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored make.fun library.

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/cocolats18-svg/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/cocolats18-svg/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
