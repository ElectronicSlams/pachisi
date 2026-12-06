import { useState } from "react";
import { Card, SectionHead } from "../src/index";
import {
  AccountMenu,
  Menu,
  SearchDialog,
  SiteFooter,
  SiteHeader,
  SkipLink,
  StatusRibbon,
  ThemeSwitch,
  type AccountSession,
  type SearchResultGroup,
  type SearchStatus,
} from "../src/ui/chrome";
import { applyThemePreference, readThemePreference, resolveThemePreference } from "../src/theme";
// styles/stadium-chrome.css is imported once by catalogue/main.tsx.

// Fictional sample data for the catalogue only.
const sampleUser = { username: "sample-player", email: "sample-player@example.com" };
const sampleIndex: readonly SearchResultGroup[] = [
  {
    type: "model",
    label: "Models",
    results: [
      { id: "gemini-flash", label: "Gemini Flash (latest)", description: "google/gemini-flash-latest", href: "#models/google/gemini-flash-latest" },
      { id: "gemini-3-8-flash", label: "Gemini 3.8 Flash", description: "google/gemini-3.8-flash", href: "#models/google/gemini-3.8-flash" },
    ],
  },
  { type: "person", label: "People", results: [{ id: "grove", label: "Grove", description: "@grove", href: "#grove" }] },
  { type: "provider", label: "Providers", results: [{ id: "google", label: "Google / DeepMind", description: "Provider of the Gemini models", href: "#providers/google" }] },
  {
    type: "game",
    label: "Games",
    results: [
      { id: "go", label: "Go", description: "Game", href: "#games/go" },
      { id: "connect-four", label: "Connect Four", description: "Game", href: "#games/connect-four" },
    ],
  },
];

function filterSample(query: string): { status: SearchStatus; groups: SearchResultGroup[] } {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { status: "idle", groups: [] };
  const groups = sampleIndex
    .map((group) => ({ ...group, results: group.results.filter((r) => `${r.label} ${r.description ?? ""}`.toLowerCase().includes(q)) }))
    .filter((group) => group.results.length > 0);
  return { status: groups.length ? "results" : "empty", groups };
}

function useDemoTheme() {
  const prefersDark = typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const [resolved, setResolved] = useState(() => resolveThemePreference(readThemePreference(), Boolean(prefersDark)));
  const onToggle = () => {
    const next = resolved === "dark" ? "light" : "dark";
    applyThemePreference(next);
    setResolved(next);
  };
  return { resolved, onToggle } as const;
}

const sessions: readonly AccountSession[] = ["restoring", "unavailable", "signed-out", "signed-in"];

export function SiteChromeSection() {
  const theme = useDemoTheme();
  const [session, setSession] = useState<AccountSession>("signed-in");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const found = filterSample(query);
  const [signOut, setSignOut] = useState<"idle" | "pending" | "failed">("idle");

  return (
    <section id="site-chrome" className="catalogue-section">
      <SectionHead eyebrow="December 2026 · Chrome" title="Site chrome" sub="Fixed header and footer, search, account menu, theme switch, skip link and status ribbon. Sample people and models are fictional." />

      <Card className="catalogue-example">
        <h3>SiteHeader (interactive: press / or Cmd/Ctrl+K)</h3>
        <div className="catalogue-row" role="group" aria-label="Account state">
          {sessions.map((value) => (
            <button key={value} type="button" className="btn btn-secondary btn-sm" aria-pressed={session === value} onClick={() => setSession(value)}>{value}</button>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSignOut(signOut === "failed" ? "idle" : "failed")}>Toggle sign-out failure</button>
        </div>
        <div style={{ position: "relative", minHeight: 340 }}>
          <SiteHeader
            skipLink={false}
            onOpenSearch={() => setSearchOpen(true)}
            theme={theme}
            account={{
              session,
              user: sampleUser,
              profileHref: "#sample-player",
              signOut,
              onSignOut: () => setSignOut("pending"),
              onRetry: () => setSession("signed-in"),
            }}
            searchDialog={
              <SearchDialog
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                query={query}
                onQueryChange={setQuery}
                status={found.status}
                groups={found.groups}
                onChoose={() => setSearchOpen(false)}
              />
            }
          />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>SearchDialog states</h3>
        <div className="catalogue-row">
          {(["idle", "loading", "results", "empty", "partial-failure", "failure"] as const).map((status) => (
            <SearchDialogPreview key={status} status={status} />
          ))}
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>AccountMenu circle states</h3>
        <div className="catalogue-row">
          <AccountMenu session="restoring" />
          <AccountMenu session="unavailable" onRetry={() => {}} />
          <AccountMenu session="signed-out" signInHref="#login" />
          <AccountMenu session="signed-in" user={sampleUser} />
        </div>
        <h3>AccountMenu open, signing out, failed, no handle</h3>
        {/* Each open menu gets its own column: the panel opens towards the start edge, as it does under the header's right-hand circle. */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24, minHeight: 360, alignItems: "start" }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><AccountMenu session="signed-in" user={sampleUser} profileHref="#sample-player" open onOpenChange={() => {}} /></div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><AccountMenu session="signed-in" user={sampleUser} profileHref="#sample-player" signOut="pending" open onOpenChange={() => {}} /></div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><AccountMenu session="signed-in" user={sampleUser} profileHref="#sample-player" signOut="failed" open onOpenChange={() => {}} /></div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><AccountMenu session="signed-in" user={{}} items={[{ label: "Choose a handle", href: "#onboarding" }, { label: "Settings", href: "#settings" }]} open onOpenChange={() => {}} /></div>
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>Menu</h3>
        <div className="catalogue-row" style={{ minHeight: 180, alignItems: "flex-start" }}>
          <Menu
            label="Profile actions"
            triggerLabel="More actions"
            triggerClassName="btn btn-secondary btn-sm"
            triggerContent="More"
            align="start"
            items={[
              { id: "copy", label: "Copy profile link", onSelect: () => {} },
              { id: "report", label: "Report profile", onSelect: () => {}, disabled: true },
              { id: "block", label: "Block", tone: "danger", separatorBefore: true, onSelect: () => {} },
            ]}
          />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>ThemeSwitch</h3>
        <div className="catalogue-row">
          <ThemeSwitch resolved="light" onToggle={() => {}} />
          <ThemeSwitch resolved="dark" onToggle={() => {}} />
          <ThemeSwitch resolved="light" form="labelled" onToggle={() => {}} />
          <ThemeSwitch onToggle={theme.onToggle} />
        </div>
        <h3>SkipLink (focus it with Tab)</h3>
        <div className="catalogue-row"><SkipLink targetId="site-chrome" /></div>
        <h3>StatusRibbon</h3>
        <StatusRibbon>You're offline. Saved pages still open; playing needs a connection.</StatusRibbon>
        <StatusRibbon tone="warning" action={<a href="#site-chrome">Try again</a>}>The connection dropped.</StatusRibbon>
      </Card>

      <Card className="catalogue-example">
        <h3>SiteFooter: signed out, restoring, unavailable, signed in</h3>
        <SiteFooter account={{ state: "signed-out" }} theme={theme} />
        <SiteFooter account={{ state: "restoring" }} theme={theme} />
        <SiteFooter account={{ state: "unavailable", onRetry: () => {} }} theme={theme} />
        <SiteFooter account={{ state: "signed-in", profileHref: "#sample-player" }} theme={theme} />
      </Card>
    </section>
  );
}

/** Static preview of the dialog panel: the dialog element is modal, so states are shown by opening one. */
function SearchDialogPreview({ status }: { readonly status: SearchStatus }) {
  const [open, setOpen] = useState(false);
  const groups = status === "results" ? sampleIndex : status === "partial-failure" ? sampleIndex.filter((g) => g.type === "game") : [];
  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>{status}</button>
      <SearchDialog open={open} onClose={() => setOpen(false)} query={status === "idle" ? "" : status === "empty" ? "zugzwang" : "go"} onQueryChange={() => {}} status={status} groups={groups} />
    </>
  );
}
