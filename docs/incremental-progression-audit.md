# Incremental progression audit

## Reference mechanic

The supplied breakdown describes the core incremental loop:

1. A low-cost first generator creates immediate passive production.
2. Generator prices compound (the reference uses roughly 15%).
3. Higher tiers create meaningful production jumps and longer-term targets.
4. Prestige resets the short-term economy in exchange for a permanent production bonus.
5. A deadline/recurring-cost variant adds pressure, but is not part of the first Quisqueya implementation.

This is a design translation, not a copy of Cookie Clicker content or theme.

## What Quisqueya already has

| Existing system | Current role | Incremental opportunity |
| --- | --- | --- |
| `src/campaign.js` | Six chapter unlocks and chapter rewards | Chapter completion can unlock radio-network generator tiers. |
| `src/arsenal.js` + `src/discos.js` | Six signal/disc abilities and collectible progression | Keep these as active-play rewards; do not replace them with passive income. |
| `src/main.js` `award()` / `collectItems()` | Score and collectible rewards during platforming | Optional conversion of selected active-play rewards into the meta currency, with clear balance rules. |
| `src/guardado.js` + `src/conuco.js` | Protected campaign save and recovery | Economy state should be added to the existing validated save schema, not stored in a second unprotected save. |
| Chapter clear flow in `checkGoal()` | Advances campaign and persists chapter completion | Natural point to unlock the next radio-network tier. |

The game already has progression and unlocks, but the reviewed source does not contain a generator shop, passive production loop, compounding generator prices, or prestige system.

## Implemented in this PR

`src/economia.js` adds a deterministic, dependency-free economy domain module:

- Six themed radio-network generators, unlocked by campaign chapter completion.
- 15% compounding generator prices.
- Passive production and a maximum eight-hour offline accrual window.
- An opt-in prestige reset after the six-chapter campaign and a lifetime-earnings threshold, granting +1% permanent production per legacy level.
- Defensive save normalization and explicit purchase failure reasons.

The module is intentionally pure: the caller controls persistence, clock updates, and UI. This keeps economy math independently testable and prevents background time from silently changing the active platforming simulation.

## Recommended integration points

1. **Chapter map / station selection:** add a dedicated Radio Network panel reachable from the station map. Display current Ondas, per-second production, generator counts, next costs, and locked-tier requirements. Do not hide chapter selection behind the shop.
2. **Chapter completion:** call `unlockChapter` after the existing chapter completion is committed. The newly earned tier should become visible on the map.
3. **Active play:** award a small, bounded amount of Ondas for meaningful play milestones (chapter completion, optional collectibles, boss victories). Avoid converting every score point 1:1; that would let score farming dominate the economy.
4. **Save/recovery:** extend `conuco.js` validation and the existing `guardado.js` backup flow with a versioned economy object. Do not introduce a parallel localStorage key.
5. **Prestige:** expose only after the full six-chapter campaign. Explain the reset before confirmation, preserve campaign unlocks and museum access, and reset only the incremental generator layer.
6. **Balance/telemetry:** add a debug balance view showing time-to-first-generator, time-to-next-tier, production share by generator, and prestige time. Tune rates from measured play sessions, not intuition alone.

## Deliberately not included yet

This PR does **not** wire the economy into `main.js`, add the map/shop UI, or modify the current save schema. Those require a follow-up integration pass and playtesting. The module and unit tests are the isolated mechanic foundation; they are not evidence that the feature is playable in the shipped game.

The reference's recurring-bill/deadline mechanic is also deferred. It would be a poor fit as a global tax on a historical platform campaign; if explored, it should be an optional challenge mode with clear warnings and no effect on the main story.
