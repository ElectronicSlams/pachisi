# eSlams Chess pieces

Twelve original vector chess pieces, `w` (white) and `b` (black) times K, Q, R, B, N, P. They are original work drawn for the eSlams Chess app design of December 2026 and for this repository. No third-party piece set was used or traced.

Each file is one body path and one detail path on a 48 by 48 grid. Colours come from the app tokens (`--app-piece-light`, `--app-piece-light-line`, `--app-piece-dark`, `--app-piece-dark-line`, `--app-piece-dark-detail`) with Classic Light values as fallbacks, so the files render on their own and follow the theme when inlined.

The same paths are exported in code as `CHESS_PIECE_PATHS` and drawn by `ChessPiece` in `src/apps/chess/pieces.tsx`, which also sets a heavier outline at small sizes (captured rows, about 18 px). See `docs/apps/chess.md`.
