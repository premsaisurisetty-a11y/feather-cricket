# Player appearance mapping

The isolated [appearance snapshot](../../../experiments/production-character-showcase/public/models/appearances.json) derives from the existing [club definitions](../../../src/core/teams/clubs.ts). The stable club and player IDs are copied along with species, jersey number, role, starter flag, captain flag, keeper flag, crest and home/away kit. Each squad has 15 existing players, including 11 starters and four reserves. The snapshot excludes all ratings.

The franchise and species selectors resolve the same catalog entry. Player selections update the card and the number and captain marker on the ten new designs. The two approved pilots retain their original embedded insignia and the sidebar supplies their selected player identity. Role gear can show wicketkeeping gloves for the designated keeper. All 180 configurations reuse the twelve species.

```sh
npx --no-install rolldown experiments/production-character-showcase/source/appearances.ts --platform node --format esm --no-codeSplitting --file /tmp/feather-appearances.mjs
node /tmp/feather-appearances.mjs > experiments/production-character-showcase/public/models/appearances.json
```
