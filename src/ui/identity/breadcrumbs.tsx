import { Anchor } from "../anchor";

export type BreadcrumbItem = {
  readonly label: string;
  /** Omitted on the last item, which is the current page. */
  readonly href?: string;
};

export type BreadcrumbsProps = {
  /** Ordered from the top level down; the last item is the current page. */
  readonly items: readonly BreadcrumbItem[];
  readonly label?: string;
  readonly className?: string;
};

export function Breadcrumbs({ items, label = "Breadcrumb", className = "" }: BreadcrumbsProps) {
  if (items.length === 0) return null;
  const lastIndex = items.length - 1;
  return (
    <nav className={`ui-breadcrumbs ${className}`.trim()} aria-label={label}>
      <ol className="ui-breadcrumbs__list">
        {items.map((item, index) => {
          const current = index === lastIndex;
          return (
            <li className="ui-breadcrumbs__item" key={`${index}-${item.label}`}>
              {current || !item.href ? (
                <span className="ui-breadcrumbs__current" aria-current={current ? "page" : undefined}>{item.label}</span>
              ) : (
                <Anchor className="ui-breadcrumbs__link" href={item.href}>{item.label}</Anchor>
              )}
              {current ? null : <span className="ui-breadcrumbs__sep" aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
