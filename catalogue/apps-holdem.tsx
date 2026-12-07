import { SectionHead } from "../src/index";
import { screens } from "../src/apps/holdem/index";
import { holdemFixtures } from "./apps-fixtures/holdem";
import { AppsWall } from "./apps-frame";

/* The eSlams Hold'em wall. Owned by the holdem agent; the wall itself needs no edits. */
export function AppsHoldem() {
  return (
    <section className="catalogue-section" id="apps-holdem">
      <SectionHead eyebrow="Apps · Hold'em" title="eSlams Hold'em" sub="Every screen and state, light and dark, 390 and 320 wide, 100% and 200% text." />
      <AppsWall id="apps-holdem" title="eSlams Hold'em" screens={screens} fixtures={holdemFixtures} />
    </section>
  );
}
