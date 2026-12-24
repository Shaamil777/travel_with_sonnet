import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type ContentHealthCategory =
  | "Package"
  | "Blog Post"
  | "Page"
  | "Banner"
  | "Media";

export type ContentHealthSeverity = "draft" | "seo" | "alt";

export interface ContentHealthIssue {
  id: string;
  category: ContentHealthCategory;
  name: string;
  problem: string;
  href: string;
  severity: ContentHealthSeverity;
}

export interface CmsContentHealthCardProps {
  issues: ContentHealthIssue[];
}

const SEVERITY_BADGE_CLASSES: Record<ContentHealthSeverity, string> = {
  draft:
    "border-[var(--admin-accent)]/50 bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
  seo: "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  alt: "border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

export function CmsContentHealthCard({ issues }: CmsContentHealthCardProps) {
  const hasIssues = issues.length > 0;

  return (
    <section aria-labelledby="cms-health-heading" className="min-w-0">
      <Card className="gap-0 pb-0">
        <CardHeader className="flex flex-col gap-2 border-b border-[var(--admin-border)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle
              id="cms-health-heading"
              className="flex items-center gap-2 text-base"
            >
              {hasIssues ? (
                <AlertTriangle
                  className="h-4 w-4 shrink-0 text-[var(--admin-warning)]"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[var(--admin-success)]"
                  aria-hidden="true"
                />
              )}
              <span>Content &amp; SEO Health</span>
            </CardTitle>
            <CardDescription>
              Draft items, missing SEO metadata, and missing image alt text across active content.
            </CardDescription>
          </div>

          <span
            className={`inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              hasIssues
                ? "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]"
                : "border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] text-[var(--admin-success)]"
            }`}
          >
            {hasIssues
              ? `${issues.length} ${issues.length === 1 ? "issue" : "issues"}`
              : "Healthy"}
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {!hasIssues ? (
            <div className="flex items-center gap-2.5 bg-[var(--admin-success-bg)]/45 px-5 py-6 text-sm font-semibold text-[var(--admin-success)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>All content &amp; SEO checks passed</span>
            </div>
          ) : (
            <ul className="max-h-96 divide-y divide-[var(--admin-border)] overflow-y-auto">
              {issues.map((issue) => (
                <li
                  key={issue.id}
                  className="flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[var(--admin-surface-creme)]/45 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${SEVERITY_BADGE_CLASSES[issue.severity]}`}
                      >
                        {issue.category}
                      </span>
                      <p className="min-w-0 text-sm font-semibold text-[var(--admin-text)] [overflow-wrap:anywhere]">
                        {issue.name}
                      </p>
                    </div>
                    <p className="text-xs text-[var(--admin-text-muted)] [overflow-wrap:anywhere]">
                      {issue.problem}
                    </p>
                  </div>

                  <Link
                    href={issue.href}
                    className="inline-flex w-fit shrink-0 items-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
                  >
                    Edit →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
