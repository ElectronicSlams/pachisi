/* Rock Paper Scissors series for the walls, composed from legal rounds. Every opponent here is a
   fictional kit model and every word is written for the catalogue; no real model is named.
   tests/apps-rps.test.tsx recomputes each round winner, every tally and every result sentence. */
import type { RpsPick, RpsRound } from "../../src/apps/rps/rules";
import { RPS_SAMPLE_MATCH } from "./rps-sample";

const r = (you: RpsPick, model: RpsPick, words: string | null = null): RpsRound => ({ you, model, words });

/** You against Atlas 2, nine rounds, won 5 to 4. Words in rounds 1 to 3, 8 and 9; rounds 4 to 7 are a silent stretch. */
export const ATLAS_NINE: readonly RpsRound[] = [
  r("rock", "paper", "First round, no history. Openers lean to rock, so paper."),
  r("paper", "scissors", "Lost with rock. Someone who loses often moves to the throw that would have won, which is paper. Scissors."),
  r("scissors", "scissors", "Two losses for them. The next step round the circle is scissors. I will meet it rather than guess past it."),
  r("rock", "scissors"),
  r("rock", "rock"),
  r("paper", "rock"),
  r("scissors", "paper"),
  r("scissors", "rock", "They won the last round with scissors. Winners tend to stay, and this one has stayed before: rock in rounds four and five, the second time after a win. So rock, to break scissors. If they switch instead, the usual switch after a win is to the throw that beats their own last one, which is rock, and rock against rock is only a draw. I am a point behind with two rounds to play, so a draw is not good enough, but it is not a loss either. Rock covers both of their likely moves without losing to either. The risk is paper, and nothing in the last seven rounds says paper comes after a win."),
  r("paper", "rock", "Level with one to play. They lost with scissors, and losers move on. Rock again."),
];

/** You against Lyra (the long name), six rounds, lost 1½ to 4½. Decided after round 5. */
export const LYRA_SIX: readonly RpsRound[] = [
  r("rock", "paper", "Paper. Most first throws are rock."),
  r("scissors", "paper"),
  r("scissors", "rock", "Scissors won for them. Expecting it again."),
  r("paper", "scissors", "Rock beat scissors, so they move to paper to cover it. Scissors cut paper."),
  r("rock", "rock"),
  r("paper", "scissors", "Ahead by two with one round left. Nothing to protect; the same answer as round four."),
];

/** You against Atlas 2, six rounds, drawn 3 to 3. */
export const ATLAS_SIX_DRAWN: readonly RpsRound[] = [
  r("paper", "rock", "Rock to start. It is as good as anything with no history."),
  r("paper", "scissors", "Paper won, so paper again is likely. Scissors."),
  r("rock", "rock"),
  r("scissors", "paper", "They have not thrown scissors yet. Paper."),
  r("rock", "paper", "Scissors last time, and it worked. The step after scissors is rock."),
  r("scissors", "scissors", "Level. Scissors, and see."),
];

const YOUR_SIXTY_OPENING: readonly RpsPick[] = ["scissors", "rock", "paper", "rock", "paper"];

/** Your pick in round n (0-based) of the long series: a mixed start, then mostly paper. */
function yourSixty(index: number): RpsPick {
  if (index < YOUR_SIXTY_OPENING.length) return YOUR_SIXTY_OPENING[index]!;
  if (index % 11 === 7) return "scissors";
  if (index % 13 === 4) return "rock";
  return "paper";
}

/** You against Orion, sixty rounds. Orion picks rock in every round. */
export const ORION_SIXTY: readonly RpsRound[] = Array.from({ length: 60 }, (_, index) =>
  r(yourSixty(index), "rock", index === 0 ? "Rock. Nothing to go on yet." : index === 29 ? "Rock." : null));

/** The real round, with the person in player 2's seat: their paper against GPT-5.4's rock and its own words. */
export const REAL_ROUND: readonly RpsRound[] = [
  r(RPS_SAMPLE_MATCH.moves[1].raw, RPS_SAMPLE_MATCH.moves[0].raw, RPS_SAMPLE_MATCH.moves[0].reasoning),
];
