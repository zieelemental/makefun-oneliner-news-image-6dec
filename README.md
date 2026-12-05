# makefun-oneliner-news-image-6dec

[![Make.fun competition](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/zieelemental/makefun-oneliner-news-image-6dec/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/zieelemental/makefun-oneliner-news-image-6dec/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)

This is my entry for the "Today's News in One Image: sum up Sunday 6 December 2026 in a single page" bounty ($5 prize): a program that draws a one-page newspaper front page — "The Sunday Globe" — summing up the world news of Sunday 6 December 2026 (UTC), and writes it to `/output/entry.png` (1024x1024 PNG, well under the 1 MiB cap).

## Run it

```bash
OUTPUT_DIR=/tmp/out node main.ts
```

## About this entry

This entry was built for the bounty `u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1` ($5 prize). The program `main.ts` (Node 22, standard library only, no network, no clock, no randomness) contains a small software rasterizer — rectangles, lines, circles, polygons and bitmap-font text — plus a hand-rolled PNG encoder (zlib deflate + CRC32). It draws the masthead, one lead story and three smaller stories, each with its own flat-colour illustration, plus a clearly labelled "YESTERDAY" background box. `fonts.ts` holds 1-bit glyph bitmaps rendered from DejaVu Sans / DejaVu Sans Bold at build time, so no font file is needed at runtime. Two runs produce byte-identical output.

## Stories (researched from live reporting, 6 December 2026)

- **Lead — Gambia waits for its verdict as the count goes on.** Gambians voted on Saturday; results expected Sunday night. Source: Reuters.
- **India — Modi closes police chiefs' meet, heads to Madurai.** 61st all-India DGP/IGP conference ends in Tirupati; Modi to pray at the Subramaniya Swami Temple, Madurai. Source: Prime Minister's Office, India.
- **Markets — Wall Street never sleeps: trading goes 23 hours.** Nasdaq and NYSE Arca open overnight sessions at 9pm ET on 6 December. Source: The Wall Street Journal.
- **Sport — Derby day: leaders Arsenal visit Spurs.** Tottenham vs Arsenal, 4.30pm GMT, Tottenham Hotspur Stadium. Source: Premier League.
- **Yesterday (labelled background, 5 December) — truck fire in a Fujian highway tunnel kills 26.** Source: CCTV via Saudi Gazette.

Every story on the page names its source and the date 6 December 2026; the one older item is explicitly marked as yesterday's background.

Built for [make.fun](https://make.fun/?ref=yxvetxp5&utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1).

No story, number, or quote on the page is invented; Gambia had not announced a winner when the page was drawn, so it reports only that results were expected Sunday night.
