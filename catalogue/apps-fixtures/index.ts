/* Every app's screens with its fixtures, for the walls and tests/apps-copy.test.tsx. */
import type { ScreenRegistry } from "../../src/apps/kit/screens";
import { screens as chessScreens } from "../../src/apps/chess/index";
import { screens as rpsScreens } from "../../src/apps/rps/index";
import { screens as holdemScreens } from "../../src/apps/holdem/index";
import { screens as goScreens } from "../../src/apps/go/index";
import { chessFixtures } from "./chess";
import { rpsFixtures } from "./rps";
import { holdemFixtures } from "./holdem";
import { goFixtures } from "./go";
import { kitFixtures, kitScreens } from "./kit";
import type { FixtureSet } from "./types";

export type AppWallEntry = { readonly id: "kit" | "chess" | "rps" | "holdem" | "go"; readonly title: string; readonly screens: ScreenRegistry; readonly fixtures: FixtureSet };

export const APP_WALLS: readonly AppWallEntry[] = [
  { id: "kit", title: "Kit sample screens", screens: kitScreens, fixtures: kitFixtures },
  { id: "chess", title: "eSlams Chess", screens: chessScreens, fixtures: chessFixtures },
  { id: "rps", title: "eSlams Rock Paper Scissors", screens: rpsScreens, fixtures: rpsFixtures },
  { id: "holdem", title: "eSlams Hold'em", screens: holdemScreens, fixtures: holdemFixtures },
  { id: "go", title: "eSlams Go", screens: goScreens, fixtures: goFixtures },
];
