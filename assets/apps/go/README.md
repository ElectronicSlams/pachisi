# eSlams Go stones

`black.svg` and `white.svg` are original work drawn for this repository: one flat circle each, 18.5 units in a 40-unit box
with a 2.2-unit outline, in the Classic Light piece colours. No third-party art is used or adapted; the MIT stones in
`assets/go-stones-shudan/` are not used by the Go app.

The app draws the same geometry inline (`src/apps/go/stones.tsx`, `STONE_GEOMETRY`) and takes its colours from the theme's
piece tokens, so these files are the Classic Light rendering for use outside the app (store art, documents).
