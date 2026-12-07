import { SectionHead } from "../src/index";
import { screens } from "../src/apps/rps/index";
import { rpsFixtures } from "./apps-fixtures/rps";
import { AppsWall } from "./apps-frame";

/* The eSlams Rock Paper Scissors wall. Owned by the rps agent; the wall itself needs no edits. */
export function AppsRps() {
  return (
    <section className="catalogue-section" id="apps-rps">
      <SectionHead eyebrow="Apps · Rock Paper Scissors" title="eSlams Rock Paper Scissors" sub="Every screen and state, light and dark, 390 and 320 wide, 100% and 200% text." />
      <AppsWall id="apps-rps" title="eSlams Rock Paper Scissors" screens={screens} fixtures={rpsFixtures} />
    </section>
  );
}
