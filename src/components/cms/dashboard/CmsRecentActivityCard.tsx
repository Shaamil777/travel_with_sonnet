import { Activity, Clock } from "lucide-react";
import type { CmsActivityItem } from "@/data/cms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface CmsRecentActivityCardProps {
  activity: CmsActivityItem[];
}

function getActionBadgeClasses(action: string): string {
  if (action.includes("Deleted")) {
    return "border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]";
  }

  if (
    action.startsWith("Created") ||
    action.startsWith("Added") ||
    action.startsWith("Duplicated") ||
    action.startsWith("Uploaded")
  ) {
    return "border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]";
  }

  if (action.startsWith("Published") || action.includes("→ Published")) {
    return "border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] text-[var(--admin-success)]";
  }

  return "border-[var(--admin-primary)]/25 bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]";
}

export function CmsRecentActivityCard({
  activity,
}: CmsRecentActivityCardProps) {
  return (
    <section aria-labelledby="cms-activity-heading" className="min-w-0">
      <Card className="gap-0 pb-0">
        <CardHeader className="flex flex-col gap-2 border-b border-[var(--admin-border)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle
              id="cms-activity-heading"
              className="flex items-center gap-2 text-base"
            >
              <Activity
                className="h-4 w-4 shrink-0 text-[var(--admin-primary)]"
                aria-hidden="true"
              />
              <span>Recent CMS Activity</span>
            </CardTitle>
            <CardDescription>
              Latest updates across pages, packages, blog posts, banners, and media.
            </CardDescription>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-0.5 text-xs font-medium text-[var(--admin-text-muted)]">
            {activity.length} {activity.length === 1 ? "event" : "events"}
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {activity.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 px-5 py-10 text-center">
              <Clock
                className="h-5 w-5 text-[var(--admin-text-muted)]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[var(--admin-text)]">
                No recent CMS activity yet
              </p>
              <p className="text-xs text-[var(--admin-text-muted)]">
                Changes to pages, packages, blog posts, banners, and media will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table view */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]">
                      <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        Action
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        Item
                      </th>
                      <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        User
                      </th>
                      <th className="px-5 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        When
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {activity.map((item) => (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-[var(--admin-surface-creme)]/45"
                      >
                        <td className="px-5 py-3 align-middle">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getActionBadgeClasses(item.action)}`}
                          >
                            {item.action}
                          </span>
                        </td>
                        <td className="max-w-md px-4 py-3 align-middle text-sm font-medium text-[var(--admin-text)] [overflow-wrap:anywhere]">
                          {item.target}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle text-xs text-[var(--admin-text-muted)]">
                          {item.actor}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right align-middle text-xs text-[var(--admin-text-muted)]">
                          {item.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile stacked card view */}
              <div className="space-y-2.5 p-3 md:hidden">
                {activity.map((item) => (
                  <article
                    key={item.id}
                    className="min-w-0 space-y-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 shadow-[var(--admin-shadow-sm)]"
                  >
                    <span
                      className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold [overflow-wrap:anywhere] ${getActionBadgeClasses(item.action)}`}
                    >
                      {item.action}
                    </span>
                    <p className="text-sm font-medium text-[var(--admin-text)] [overflow-wrap:anywhere]">
                      {item.target}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--admin-border)] pt-2 text-[11px] text-[var(--admin-text-muted)]">
                      <span className="[overflow-wrap:anywhere]">{item.actor}</span>
                      <span className="shrink-0">{item.timestamp}</span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
