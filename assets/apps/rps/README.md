# Rock Paper Scissors picks

Original vector work drawn for this repo (pachisi) in December 2026: `rock.svg`, `paper.svg`, `scissors.svg` and `sealed.svg`. No third-party art, fonts or emoji sets were used or traced.

The three picks are hands seen from the front on a 24 by 24 grid: a compact fist (rock), a tall open hand with four fingers and a thumb (paper), and two fingers raised in a V over a fist (scissors). They are told apart by silhouette alone, so they work at 24 px and in one colour. `sealed.svg` is the back of a pick that has been made but not yet shown.

The same path data lives in `src/apps/rps/glyphs.tsx` (`RPS_GLYPH_PATHS`), which the app components draw inline and colour from the theme tokens; `tests/apps-rps.test.tsx` checks the two stay identical. In the files here, `currentColor` is the line and `--app-rps-glyph-fill` (default off-white) the inside.
