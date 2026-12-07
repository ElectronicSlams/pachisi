import { SectionHead } from "../src/index";
import { screens } from "../src/apps/go/index";
import { goFixtures } from "./apps-fixtures/go";
import { AppsWall } from "./apps-frame";

/* The eSlams Go wall. Owned by the go agent; the wall itself needs no edits. */
export function AppsGo() {
  return (
    <section className="catalogue-section" id="apps-go">
      <SectionHead eyebrow="Apps · Go" title="eSlams Go" sub="Every screen and state, light and dark, 390 and 320 wide, 100% and 200% text." />
      <AppsWall id="apps-go" title="eSlams Go" screens={screens} fixtures={goFixtures} />
    </section>
  );
}
