import { useState } from "react";
import { Button, Callout, Card, SectionHead } from "../src/index";
import { Board } from "../src/game/board";
import {
  AvatarEditor,
  ChoiceGroup,
  CloseAccountSection,
  ClosureDialog,
  Combobox,
  ConfirmByTyping,
  SafetyMenu,
  SettingsSection,
  ShareSheet,
  TextAreaField,
  TextField,
  type AvatarCrop,
  type ComboboxOption,
  type ConfirmByTypingStatus,
  type SafetyActionStatus,
  type SettingsSectionStatus,
  type ShareAudience,
  type ShareCopyStatus,
} from "../src/ui/inputs";

// Fictional sample data for the catalogue only.
const sampleGames: readonly ComboboxOption[] = [
  { value: "chess", label: "Chess", group: "Board games" },
  { value: "go", label: "Go", description: "9 × 9 board", group: "Board games" },
  { value: "connect-four", label: "Connect Four", group: "Board games" },
  { value: "hanabi", label: "Hanabi", description: "Team score, no winner", group: "Card games" },
  { value: "texas-holdem", label: "Texas Hold'em", group: "Card games", disabled: true, disabledReason: "No finished matches yet." },
];
const sampleModels: readonly ComboboxOption[] = [
  { value: "openai/gpt-4.1-mini", label: "GPT-4.1 Mini", description: "openai/gpt-4.1-mini", group: "OpenAI" },
  { value: "openai/gpt-4o-mini", label: "GPT-4o Mini", description: "openai/gpt-4o-mini", group: "OpenAI" },
  { value: "example/atlas-long", label: "Atlas Reasoner Extended Context Preview Edition", description: "example/atlas-reasoner-extended-context-preview", group: "Example Lab" },
];
/* The preview still is a real Board in an illustrative final chess position. */
const sampleStill = <Board frame={{ kind: "cells", family: "square_board", rows: 8, cols: 8, chess: true, cells: [...".....R.k" + "......pp" + "........" + ".....p.." + "..B....." + "........" + "PPP...PP" + "......K."], result: { winner: "White", reason: "checkmate" } }} size="mini" />;

type Modal =
  | "share-public" | "share-restricted" | "share-confirm"
  | "deactivate" | "delete-mismatch" | "delete-done"
  | "confirm" | "avatar-current" | "avatar-crop" | null;

/* Sample wording only: the real followers sentence is a privacy decision the host makes. */
const sampleFollowersStatement = "Only people who follow you, and you, can open this game.";

export function SiteInputs() {
  const [modal, setModal] = useState<Modal>(null);
  const [showProposed, setShowProposed] = useState(true);
  const [game, setGame] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>("openai/gpt-4.1-mini");
  const [name, setName] = useState("Sample");
  const [handle, setHandle] = useState("sample-player");
  const [bio, setBio] = useState("I play language models at board games, mostly chess, and read what they were thinking afterwards.");
  const [visibility, setVisibility] = useState<string | null>("public");
  const [notify, setNotify] = useState<readonly string[]>(["followers"]);
  const [status, setStatus] = useState<SettingsSectionStatus>("idle");
  const [message, setMessage] = useState("I beat GPT-4.1 Mini at chess on eSlams. The replay has what it was thinking on every move.");
  const [copy, setCopy] = useState<ShareCopyStatus | null>(null);
  const [audience, setAudience] = useState<ShareAudience>("only_me");
  const [crop, setCrop] = useState<AvatarCrop>({ x: 0, y: 0, zoom: 1.2 });
  const [confirmStatus, setConfirmStatus] = useState<ConfirmByTypingStatus>("idle");
  const [block, setBlock] = useState<SafetyActionStatus>("idle");
  const [report, setReport] = useState<SafetyActionStatus>("idle");
  const close = () => setModal(null);

  return (
    <section id="site-inputs" className="catalogue-section">
      <SectionHead eyebrow="Site components · inputs" title="Inputs, settings and sharing" sub="Fields, choice groups, the searchable picker, settings sections, closing an account, safety and sharing. Sample data is fictional." />

      <Card className="catalogue-example">
        <h3>Combobox</h3>
        <div className="catalogue-row" style={{ alignItems: "flex-end" }}>
          <Combobox label="Game" placeholder="Any game" allowClear options={sampleGames} value={game} onValueChange={setGame} />
          <Combobox label="Model" placeholder="Any model" allowClear options={sampleModels} value={model} onValueChange={setModel} />
          <Combobox label="Model (loading)" placeholder="Any model" options={[]} value={null} onValueChange={() => {}} status="loading" />
          <Combobox label="Model (failed)" placeholder="Any model" options={[]} value={null} onValueChange={() => {}} status="error" onRetry={() => {}} />
          <Combobox label="Game (none)" placeholder="Any game" options={[]} value={null} onValueChange={() => {}} />
          <Combobox label="Disabled" placeholder="Any game" options={sampleGames} value={null} onValueChange={() => {}} disabled />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>TextField and TextAreaField</h3>
        <div style={{ display: "grid", gap: 20, maxWidth: 560 }}>
          <TextField label="Display name" value={name} onValueChange={setName} maxLength={50} showCount autoComplete="nickname" hint="Leave it empty and your handle is used." />
          <TextField label="Handle" value={handle} onValueChange={setHandle} prefix="eslams.com/" maxLength={32} autoCapitalize="none" spellCheck={false} hint="3 to 32 lowercase letters, digits or hyphens. If you change it, your old profile link will continue to work, and so will links to games you have shared." />
          <TextField label="Handle (error)" value="Sample Player" onValueChange={() => {}} prefix="eslams.com/" error="Use lowercase letters, digits or hyphens." />
          <TextField label="Website (disabled)" value="https://example.com" onValueChange={() => {}} type="url" disabled />
          <TextAreaField label="Bio" value={bio} onValueChange={setBio} maxLength={160} />
          <TextAreaField label="Bio (at limit, right to left)" value={"أنا ألعب الشطرنج ضد نماذج اللغة وأقرأ ما كانت تفكر فيه بعد ذلك. ".repeat(3).slice(0, 160)} onValueChange={() => {}} maxLength={160} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>ChoiceGroup</h3>
        <div style={{ display: "grid", gap: 28, maxWidth: 560 }}>
          <ChoiceGroup legend="Your profile" value={visibility} onValueChange={setVisibility} options={[
            { value: "public", label: "Public", description: "Anyone can open your profile and anyone can follow you." },
            { value: "private", label: "Private", description: "People ask to follow you, and only the ones you approve see your games and replays. Your name, photo and bio stay visible, and you can still be found in search." },
          ]} />
          <ChoiceGroup mode="multiple" legend="Tell me about" value={notify} onValueChange={setNotify} options={[
            { value: "security", label: "Security alerts", description: "Always on.", disabled: true },
            { value: "followers", label: "New followers" },
            { value: "following", label: "Following activity", description: "Games from people, models and providers you follow." },
          ]} />
          <ChoiceGroup legend="Reason (error)" value={null} error="Choose a reason." options={[{ value: "spam", label: "Spam" }, { value: "other", label: "Other" }]} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>SettingsSection</h3>
        <div className="catalogue-row">
          {(["idle", "saving", "saved", "failed", "reauth", "disabled"] as const).map((item) => (
            <Button key={item} size="sm" variant={status === item ? "primary" : "secondary"} onClick={() => setStatus(item)}>{item}</Button>
          ))}
        </div>
        <div style={{ maxWidth: 700 }}>
          <SettingsSection id="profile" title="Profile" lede="This is what anyone who opens your profile sees first, whether or not they can see your games." status={status} onSave={() => setStatus("saved")} saveLabel="Save profile" reauthAction={<Button href="#sign-in" size="sm" variant="secondary">Sign in again</Button>}>
            <TextField label="Display name" value={name} onValueChange={setName} maxLength={50} showCount error={status === "failed" ? "Use 50 characters or fewer." : undefined} />
            <TextAreaField label="Bio" value={bio} onValueChange={setBio} maxLength={160} />
          </SettingsSection>
          <SettingsSection title="Who can see what" lede="Your page is public or private." onSave={() => {}} notice={<Callout tone="warning" title="Choose Public or Private">Your profile uses an older setting. Choose one before saving.</Callout>}>
            <ChoiceGroup legend="Your profile" value={null} onValueChange={setVisibility} options={[
              { value: "public", label: "Public", description: "Anyone can open your profile and anyone can follow you." },
              { value: "private", label: "Private", description: "People ask to follow you, and only the ones you approve see your games and replays." },
            ]} />
          </SettingsSection>
          <CloseAccountSection onDeactivate={() => setModal("deactivate")} onRequestDeletion={() => setModal("delete-mismatch")} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>ClosureDialog and ConfirmByTyping</h3>
        <div className="catalogue-row">
          <Button variant="secondary" onClick={() => setModal("deactivate")}>Deactivate dialog</Button>
          <Button variant="secondary" onClick={() => setModal("delete-mismatch")}>Request deletion dialog</Button>
          <Button variant="secondary" onClick={() => setModal("delete-done")}>Request received</Button>
          <Button variant="secondary" onClick={() => { setConfirmStatus("idle"); setModal("confirm"); }}>Revoke an API key</Button>
        </div>
        <ClosureDialog kind="deactivate" email="sample-player@example.com" open={modal === "deactivate"} onCancel={close} onConfirm={close} />
        <ClosureDialog kind="delete-request" handle="sample-player" open={modal === "delete-mismatch"} onCancel={close} onConfirm={() => setModal("delete-done")} />
        <ClosureDialog kind="delete-request" handle="sample-player" status="done" open={modal === "delete-done"} onCancel={close} onConfirm={close} />
        <ConfirmByTyping
          open={modal === "confirm"}
          onCancel={close}
          onConfirm={() => setConfirmStatus("failed")}
          title="Revoke this API key?"
          consequences={["Programs using this key stop working."]}
          expected="catalogue key"
          fieldLabel="Type the key name to confirm"
          fieldHint="The key is named catalogue key."
          actionLabel="Revoke key"
          status={confirmStatus}
          error="The key was not revoked. Try again."
        />
      </Card>

      <Card className="catalogue-example">
        <h3>ShareSheet</h3>
        <label className="catalogue-row" style={{ gap: 8 }}><input type="checkbox" checked={showProposed} onChange={(event) => setShowProposed(event.currentTarget.checked)} /> Show proposed audience controls</label>
        <div className="catalogue-row">
          <Button variant="secondary" onClick={() => { setCopy(null); setModal("share-public"); }}>Public game</Button>
          <Button variant="secondary" onClick={() => setModal("share-restricted")}>Restricted game</Button>
          <Button variant="secondary" onClick={() => setModal("share-confirm")} disabled={!showProposed}>Confirm making public</Button>
        </div>
        <ShareSheet
          open={modal === "share-public"}
          onClose={close}
          audience="public"
          link="https://eslams.com/arena/replays/a41c09e7"
          opponentName="GPT-4.1 Mini"
          followersStatement={sampleFollowersStatement}
          message={message}
          onMessageChange={setMessage}
          preview={{ image: sampleStill, label: "Preview image: the final chess position, with the words Sample beat GPT-4.1 Mini at Chess", headline: "Sample beat GPT-4.1 Mini at Chess", detail: ["Checkmate in 43 moves", "Played 2 Dec 2026"] }}
          canNativeShare
          copyStatus={copy}
          onCopyLink={() => setCopy({ target: "link", result: "copied" })}
          onCopyMessage={() => setCopy({ target: "message", result: "failed" })}
          onShare={() => {}}
          showProposed={showProposed}
          onChangeAudience={() => setModal("share-restricted")}
        />
        <ShareSheet
          open={modal === "share-restricted"}
          onClose={close}
          audience={audience}
          link="https://eslams.com/arena/replays/90d1e6aa"
          opponentName="GPT-4o Mini"
          followersStatement={sampleFollowersStatement}
          summary="Mancala against GPT-4o Mini · Played 27 Nov 2026"
          canNativeShare={false}
          onCopyLink={() => {}}
          showProposed={showProposed}
          onAudienceSelect={(next) => (next === "public" ? setModal("share-confirm") : setAudience(next))}
        />
        <ShareSheet
          open={modal === "share-confirm"}
          onClose={close}
          view="confirm"
          audience="only_me"
          link="https://eslams.com/arena/replays/90d1e6aa"
          opponentName="GPT-4o Mini"
          followersStatement={sampleFollowersStatement}
          gameName="Mancala"
          playedOn="27 Nov 2026"
          canNativeShare={false}
          onCopyLink={() => {}}
          showProposed={showProposed}
          onKeepPrivate={() => setModal("share-restricted")}
          onConfirmPublic={close}
        />
      </Card>

      <Card className="catalogue-example">
        <h3>SafetyMenu</h3>
        <div className="catalogue-row">
          <SafetyMenu
            name="Sample"
            blockStatus={block}
            reportStatus={report}
            onBlock={() => setBlock("done")}
            onReport={() => setReport("done")}
            onDialogClose={() => { setBlock("idle"); setReport("idle"); }}
          />
          <SafetyMenu name="Sample (failing)" blockStatus="failed" reportStatus="failed" onBlock={() => {}} onReport={() => {}} />
        </div>
      </Card>

      <Card className="catalogue-example">
        <h3>AvatarEditor</h3>
        <div className="catalogue-row">
          <Button variant="secondary" onClick={() => setModal("avatar-current")}>No photo yet</Button>
          <Button variant="secondary" onClick={() => setModal("avatar-crop")}>Cropping a chosen file</Button>
        </div>
        <AvatarEditor open={modal === "avatar-current"} onClose={close} current={{ username: "sample-player" }} crop={crop} onCrop={setCrop} onFile={() => setModal("avatar-crop")} onSave={close} onRemove={() => {}} />
        <AvatarEditor
          open={modal === "avatar-crop"}
          onClose={close}
          hasPhoto
          previewUrl="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23b9a888'/%3E%3Ccircle cx='50' cy='42' r='18' fill='%23efe9dd'/%3E%3Crect x='24' y='66' width='52' height='34' rx='16' fill='%23efe9dd'/%3E%3C/svg%3E"
          crop={crop}
          onCrop={setCrop}
          onFile={() => {}}
          onSave={close}
          onRemove={() => setModal("avatar-current")}
        />
      </Card>
    </section>
  );
}
