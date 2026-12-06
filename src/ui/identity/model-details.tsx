/** Exact identity facts. Every field is optional; an absent or empty field draws no line. */
export type ModelDetailsFields = {
  readonly modelId?: string;
  readonly catalogueName?: string;
  readonly provider?: string;
  /** For alias ids: what kind of name this is. */
  readonly kindOfName?: string;
  readonly roster?: string;
  /** Certification for the hidden-information route. */
  readonly privateRoute?: string;
  readonly versionThatPlayed?: string;
  readonly reasoningSetting?: string;
  readonly contextWindow?: string;
  /** What it reads and writes, e.g. "text / text". */
  readonly modalities?: string;
  readonly catalogueSnapshot?: string;
};

export type ModelDetailsProps = {
  readonly fields: ModelDetailsFields;
  readonly headingLevel?: 2 | 3;
  readonly className?: string;
};

const ROWS: ReadonlyArray<readonly [keyof ModelDetailsFields, string, boolean]> = [
  ["modelId", "Model id", true],
  ["catalogueName", "Catalogue name", false],
  ["provider", "Provider", false],
  ["kindOfName", "Kind of name", false],
  ["roster", "Roster", false],
  ["privateRoute", "Hidden-information route", false],
  ["versionThatPlayed", "Version that played", false],
  ["reasoningSetting", "Reasoning setting", false],
  ["contextWindow", "Context window", true],
  ["modalities", "Reads / writes", true],
  ["catalogueSnapshot", "Catalogue snapshot", false],
];

export function ModelDetails({ fields, headingLevel = 2, className = "" }: ModelDetailsProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const rows = ROWS.filter(([key]) => {
    const value = fields[key];
    return typeof value === "string" && value.trim() !== "";
  });
  return (
    <section className={`ui-model-details ${className}`.trim()}>
      <Heading className="ui-model-details__title">Exactly what this is</Heading>
      <p className="ui-model-details__sub">For checking which model played.</p>
      {rows.length > 0 ? (
        <dl className="ui-model-details__facts">
          {rows.map(([key, label, mono]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd className={mono ? "mono ui-model-details__mono" : undefined}>{fields[key]}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
