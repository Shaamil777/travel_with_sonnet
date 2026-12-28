"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Mail,
  MessageCircle,
  MessageCircleOff,
  Phone,
  TicketCheck,
  Trash2,
} from "lucide-react";
import {
  LEAD_SOURCE_LABEL,
  LEAD_STAGES,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Card, CardContent } from "@/components/ui/card";

export interface LeadDetailHeaderProps {
  lead: CrmLeadRecord;
  staffUsers: CrmUserRecord[];
  isAdmin: boolean;
  busy: boolean;
  onStageChange: (nextStage: LeadStageValue) => void;
  onAssignStaff: (staffId: string) => void;
  onToggleOptOut: () => void;
  onRequestDelete: () => void;
  onConvertToBooking?: () => void;
}

export function LeadDetailHeader({
  lead,
  staffUsers,
  isAdmin,
  busy,
  onStageChange,
  onAssignStaff,
  onToggleOptOut,
  onRequestDelete,
  onConvertToBooking,
}: LeadDetailHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Breadcrumb, Title & Action Buttons */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
        <div className="min-w-0 space-y-1.5">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--admin-text-muted)]"
          >
            <Link
              href="/crm"
              className="hover:text-[var(--admin-primary)] hover:underline"
            >
              CRM
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/crm/leads"
              className="hover:text-[var(--admin-primary)] hover:underline"
            >
              Leads
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-semibold text-[var(--admin-text)]">
              {lead.name}
            </span>
          </nav>

          <h1 className="break-words text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            {lead.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--admin-text-muted)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--admin-text)]">
              <Phone className="h-3.5 w-3.5 text-[var(--admin-primary)]" aria-hidden="true" />
              {lead.phone}
            </span>
            {lead.email && (
              <span className="inline-flex min-w-0 items-center gap-1 break-all">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--admin-primary)]" aria-hidden="true" />
                {lead.email}
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-text)]">
              {LEAD_SOURCE_LABEL[lead.source]}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Created {lead.createdAt}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {onConvertToBooking && (
            <button
              type="button"
              disabled={busy}
              onClick={onConvertToBooking}
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3.5 py-2 font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
            >
              <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Convert to Booking
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              disabled={busy}
              onClick={onRequestDelete}
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-surface)] px-3 py-2 font-semibold text-[var(--admin-danger)] transition-colors hover:border-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete Lead
            </button>
          )}
          <Link
            href="/crm/leads"
            className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 font-semibold text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Leads
          </Link>
        </div>
      </div>

      {/* Quick Controls Card */}
      <Card size="sm" className="min-w-0 w-full overflow-visible">
        <CardContent className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
              Stage
            </span>
            <AdminSelect
              ariaLabel="Lead pipeline stage"
              compact
              disabled={busy}
              value={lead.status}
              onChange={(v) => onStageChange(v as LeadStageValue)}
              options={LEAD_STAGES.map((s) => ({
                value: s.value,
                label: s.label,
              }))}
              className="w-full sm:w-40"
            />
          </div>

          {isAdmin && (
            <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                Assigned Staff
              </span>
              <AdminSelect
                ariaLabel="Assigned staff member"
                compact
                disabled={busy}
                value={lead.assignedToUserId ?? ""}
                onChange={onAssignStaff}
                options={[
                  { value: "", label: "Unassigned" },
                  ...staffUsers.map((u) => ({ value: u.id, label: u.name })),
                ]}
                className="w-full sm:w-48"
              />
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onToggleOptOut}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-center text-xs font-semibold leading-snug transition-colors disabled:opacity-40 sm:ml-auto sm:w-auto ${
              lead.isOptedOut
                ? "border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)] hover:border-[var(--admin-danger)]"
                : "border-[var(--admin-success)]/40 bg-[var(--admin-success-bg)] text-[var(--admin-success)] hover:border-[var(--admin-success)]"
            }`}
          >
            {lead.isOptedOut ? (
              <>
                <MessageCircleOff className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Opted Out · Click to Opt In
              </>
            ) : (
              <>
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Opted In · Click to Opt Out
              </>
            )}
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
