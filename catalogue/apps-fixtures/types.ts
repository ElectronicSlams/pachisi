/* Shared fixture types and fictional sample data for the app walls and the copy test.
   Every model here is made up. Never use a real model's name with a status or a claim. */
import type { AppDate, AppModel, AppRecord } from "../../src/apps/kit/types";
export type { FixtureSet, ScreenFixtures, ScreenState } from "../../src/apps/kit/screens";
export { screenFixtures } from "../../src/apps/kit/screens";

export const SAMPLE_MODELS = {
  atlas: { id: "example/atlas-2", name: "Atlas 2", makerName: "Example Lab", status: "ready" },
  lyra: { id: "example/lyra-long", name: "Lyra Long Context Preview Edition 2026 Experimental", makerName: "Northwind Research Collective", status: "ready" },
  orion: { id: "unknown/orion", name: "Orion", makerName: null, status: "ready" },
  vega: { id: "example/vega-1", name: "Vega 1", makerName: "Example Lab", status: "retired" },
  nova: { id: "example/nova", name: "Nova", makerName: "Example Lab", status: "unavailable" },
  unnamed: { id: "example/raw-id-only", name: "", makerName: "Example Lab", status: "ready" },
} as const satisfies Record<string, AppModel>;

/** A sample record. `drawn` may be left out: games that cannot draw (Go) use the no-draws records. */
export type SampleRecord = AppRecord;

export const SAMPLE_RECORDS = {
  some: { won: 3, lost: 5, drawn: 1 },
  none: { won: 0, lost: 0, drawn: 0 },
  many: { won: 128, lost: 1024, drawn: 64 },
} as const satisfies Record<string, SampleRecord>;

/** Records for games that cannot draw (Go): no `drawn` at all, so the kit shows no draw count. */
export const SAMPLE_RECORDS_NO_DRAWS = {
  some: { won: 3, lost: 5 },
  none: { won: 0, lost: 0 },
  many: { won: 128, lost: 1024 },
} as const satisfies Record<string, SampleRecord>;

export const SAMPLE_DATES = {
  today: { iso: "2026-12-06T13:40:00Z", label: "Today, 13:40" },
  recent: { iso: "2026-11-15T09:12:00Z", label: "15 Nov 2026" },
  older: { iso: "2026-10-02T18:30:00Z", label: "2 Oct 2026" },
} as const satisfies Record<string, AppDate>;

/** A model's words, written for the catalogue. "rank" here proves reasoning is exempt from the word list. */
export const SAMPLE_WORDS = {
  short: "Taking the centre first. The knight can follow.",
  long: "The rook on the seventh rank ties the king to the back row, and if it steps forward the bishop on d3 has the long diagonal to itself. I would rather keep the queens on: the open file favours whoever arrives first, and I arrive first. Trading now gives the endgame away for nothing. So the quiet move, Rfe1, which covers e5 and waits for the pawn to come to me. If it does not, the pressure on f7 grows every move. This is the third time I have said that, which suggests I believe it.",
} as const;
