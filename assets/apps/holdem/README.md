# eSlams Hold'em vector assets

Original work for this repository, drawn for the eSlams Hold'em app. No third-party art.

- `suit-spade.svg`, `suit-heart.svg`, `suit-diamond.svg`, `suit-club.svg`: the four suit outlines on a 24 by 24 grid, `currentColor` fill. Each suit has its own silhouette so suits read by shape alone. The same paths are drawn inline by `SuitMark` in `src/apps/holdem/cards.tsx`.
- `card-back.svg`: the face-down card, ruled like a scoresheet. The component draws it in CSS from the theme's `--app-holdem-back` tokens; this file is the Classic Light version for use outside the app.
