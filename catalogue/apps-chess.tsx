import { SectionHead } from "../src/index";
import { screens } from "../src/apps/chess/index";
import { chessFixtures } from "./apps-fixtures/chess";
import { AppsWall } from "./apps-frame";

/* The eSlams Chess wall. Owned by the chess agent; the wall itself needs no edits. */
export function AppsChess() {
  return (
    <section className="catalogue-section" id="apps-chess">
      <SectionHead eyebrow="Apps · Chess" title="eSlams Chess" sub="Every screen and state, light and dark, 390 and 320 wide, 100% and 200% text." />
      <AppsWall id="apps-chess" title="eSlams Chess" screens={screens} fixtures={chessFixtures} />
    </section>
  );
}
