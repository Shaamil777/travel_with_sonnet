"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { CrmUserRole, CrmUserStatus } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface UsersManagerProps {
  initialUsers: CrmUserRecord[];
  assignedLeadCounts: Record<string, number>;
  currentUserId: string;
}

export function UsersManager({
  initialUsers,
  assignedLeadCounts,
  currentUserId,
}: UsersManagerProps) {
  const router = useRouter();
  const [users, setUsers] = useState<CrmUserRecord[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<CrmUserRole>("STAFF");
  const [status, setStatus] = useState<CrmUserStatus>("ACTIVE");
  const [password, setPassword] = useState("");

  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (q && !`${u.name} ${u.email}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setRole("STAFF");
    setStatus("ACTIVE");
    setPassword("");
  };

  const startEdit = (user: CrmUserRecord) => {
    setEditingId(user.id);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setStatus(user.status);
    setPassword("");
    setError(null);
    setNotice(`Editing account "${user.name}".`);
  };

  const openResetPassword = (userId: string) => {
    setResetUserId(userId);
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;

    setError(null);
    setNotice(null);

    if (name.trim().length < 2 || !email.trim().includes("@")) {
      setError("Enter a valid full name and email address.");
      return;
    }
    if (!editingId && password.length < 8) {
      setError("Initial password must be at least 8 characters.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      if (editingId) {
        const res = await fetch(`/api/users/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            role,
            status,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error ?? "Failed to update account.");
          return;
        }
        setUsers((prev) => prev.map((u) => (u.id === editingId ? data.user : u)));
        setNotice(`Updated account "${data.user.name}" in PostgreSQL.`);
        resetForm();
        router.refresh();
      } else {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            role,
            status,
            password,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error ?? "Failed to create account.");
          return;
        }
        setUsers((prev) => [...prev, data.user]);
        setNotice(`Created ${data.user.role} account "${data.user.name}".`);
        resetForm();
        router.refresh();
      }
    } catch {
      setError("Network error while saving user account.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const toggleUserSetting = async (
    user: CrmUserRecord,
    setting: "status" | "autoAssignEnabled",
  ) => {
    if (busyRef.current || user.id === currentUserId) return;
    const isAutoAssign = setting === "autoAssignEnabled";
    if (isAutoAssign && (user.role !== "STAFF" || user.status !== "ACTIVE")) return;

    const change = isAutoAssign
      ? { autoAssignEnabled: !user.autoAssignEnabled }
      : { status: user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" };
    const label = isAutoAssign ? "auto-assign" : "user status";

    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.user?.id !== user.id || data.user[setting] !== change[setting]) {
        setError(data.error ?? `Failed to update ${label}.`);
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setNotice(
        isAutoAssign
          ? `Auto-assign turned ${data.user.autoAssignEnabled ? "on" : "off"} for ${data.user.name}.`
          : `${data.user.name} marked as ${data.user.status}.`,
      );
      router.refresh();
    } catch {
      setError(`Network error while updating ${label}.`);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetUserId || busyRef.current) return;

    setError(null);
    setNotice(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${resetUserId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to reset password.");
        return;
      }
      const target = users.find((u) => u.id === resetUserId);
      setResetUserId(null);
      setNewPassword("");
      setConfirmPassword("");
      setNotice(`Password reset saved for "${target?.name ?? "user"}".`);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const activeAdmins = users.filter(
    (u) => u.role === "ADMIN" && u.status === "ACTIVE",
  ).length;
  const activeStaff = users.filter(
    (u) => u.role === "STAFF" && u.status === "ACTIVE",
  ).length;
  const resetTarget = users.find((u) => u.id === resetUserId);

  const renderAutoAssignSwitch = (user: CrmUserRecord) => (
    <button
      type="button"
      role="switch"
      aria-label={`Auto-assign leads to ${user.name}`}
      aria-checked={user.autoAssignEnabled}
      disabled={busy || user.status !== "ACTIVE"}
      onClick={() => void toggleUserSetting(user, "autoAssignEnabled")}
      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[var(--admin-radius-sm)] text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-primary)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`inline-flex h-6 w-11 items-center rounded-full p-1 transition-colors ${
          user.autoAssignEnabled ? "bg-[var(--admin-primary)]" : "bg-[var(--admin-text-muted)]"
        }`}
      >
        <span
          className={`size-4 rounded-full bg-[var(--admin-surface)] motion-safe:transition-transform ${
            user.autoAssignEnabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
      {user.autoAssignEnabled ? "On" : "Off"}
    </button>
  );

  const renderRoleBadge = (userRole: CrmUserRole) => (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        userRole === "ADMIN"
          ? "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
          : "bg-[var(--admin-surface-creme)] text-[var(--admin-text)]"
      }`}
    >
      {userRole}
    </span>
  );

  const renderStatusBadge = (userStatus: CrmUserStatus) => (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        userStatus === "ACTIVE"
          ? "bg-[var(--admin-success-bg)] text-[var(--admin-success)]"
          : "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
      }`}
    >
      {userStatus}
    </span>
  );

  return (
    <div className="space-y-6 text-[var(--admin-text)]">
      {/* 01 / Page Header & Mini KPI Pills */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
            04 / Team &amp; Access (Admin Only)
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Staff &amp; User Management
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Create staff accounts, control Active/Inactive access, and reset passwords.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 shadow-[var(--admin-shadow-sm)]">
            <Users className="h-3.5 w-3.5 text-[var(--admin-primary)]" aria-hidden="true" />
            Total: <strong>{users.length}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-primary-soft)] px-3 py-1.5 text-[var(--admin-primary)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Active Admins: <strong>{activeAdmins}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-accent-soft)] px-3 py-1.5 text-[var(--admin-accent-text)]">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Active Staff: <strong>{activeStaff}</strong>
          </span>
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div
          role="alert"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] px-4 py-3 text-xs font-semibold text-[var(--admin-danger)]"
        >
          Error: {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-success)]/40 bg-[var(--admin-success-bg)] px-4 py-3 text-xs font-medium text-[var(--admin-success)]"
        >
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* 02 / Search & Filter Bar */}
      <Card size="sm">
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--admin-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search users"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-2 pr-3 pl-8 text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
            />
          </div>
          <AdminSelect
            ariaLabel="Filter users by role"
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: "ALL", label: "All Roles" },
              { value: "ADMIN", label: "Admin" },
              { value: "STAFF", label: "Staff" },
            ]}
          />
          <AdminSelect
            ariaLabel="Filter users by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </CardContent>
      </Card>

      {/* 03 / Desktop Users Table (md and up) */}
      <Card className="hidden md:flex">
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle>Team Directory</CardTitle>
          <CardDescription>
            Showing {filteredUsers.length} of {users.length} account(s)
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[11px] uppercase tracking-wide text-[var(--admin-text-muted)]">
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Auto-assign</th>
                <th className="px-4 py-3 font-semibold">Assigned Leads</th>
                <th className="px-4 py-3 font-semibold">Last Login</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-xs text-[var(--admin-text-muted)]"
                  >
                    No team accounts match your current search or filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const assignedCount = assignedLeadCounts[user.id] ?? 0;
                  const isSelf = user.id === currentUserId;
                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[var(--admin-bg)]"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[var(--admin-text)]">
                          {user.name}{" "}
                          {isSelf && (
                            <span className="ml-1 rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-accent-text)]">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          {user.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">{renderRoleBadge(user.role)}</td>
                      <td className="px-4 py-3.5">
                        {renderStatusBadge(user.status)}
                      </td>
                      <td className="px-4 py-3.5">
                        {user.role === "STAFF" ? renderAutoAssignSwitch(user) : "—"}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums font-medium text-[var(--admin-text)]">
                        {assignedCount}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-[var(--admin-text-muted)]">
                        {user.lastLoginAt ?? "Never"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => startEdit(user)}
                            className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--admin-primary)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => openResetPassword(user.id)}
                            className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-accent)] hover:bg-[var(--admin-accent-soft)] disabled:opacity-40"
                          >
                            <KeyRound className="h-3 w-3" aria-hidden="true" />
                            Reset Password
                          </button>
                          <button
                            type="button"
                            disabled={busy || isSelf}
                            title={
                              isSelf
                                ? "You cannot deactivate your own account"
                                : undefined
                            }
                            onClick={() => void toggleUserSetting(user, "status")}
                            className={`inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border px-2.5 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${
                              user.status === "ACTIVE"
                                ? "border-[var(--admin-danger)]/35 bg-[var(--admin-surface)] text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)]"
                                : "border-[var(--admin-success)]/35 bg-[var(--admin-surface)] text-[var(--admin-success)] hover:bg-[var(--admin-success-bg)]"
                            }`}
                          >
                            <Power className="h-3 w-3" aria-hidden="true" />
                            {user.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 03b / Mobile Stacked User Cards (below md) */}
      <div className="space-y-3 md:hidden">
        <p className="text-xs font-medium text-[var(--admin-text-muted)]">
          Showing {filteredUsers.length} of {users.length} account(s)
        </p>

        {filteredUsers.length === 0 ? (
          <Card size="sm">
            <CardContent className="py-6 text-center text-xs text-[var(--admin-text-muted)]">
              No team accounts match your current search or filters.
            </CardContent>
          </Card>
        ) : (
          filteredUsers.map((user) => {
            const assignedCount = assignedLeadCounts[user.id] ?? 0;
            const isSelf = user.id === currentUserId;
            return (
              <Card key={user.id} size="sm">
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--admin-text)]">
                        {user.name}{" "}
                        {isSelf && (
                          <span className="ml-1 rounded-full bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--admin-accent-text)]">
                            You
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-[var(--admin-text-muted)]">
                        {user.email}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {renderRoleBadge(user.role)}
                      {renderStatusBadge(user.status)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-[var(--admin-radius-sm)] bg-[var(--admin-surface-creme)] px-3 py-2 text-[11px]">
                    <div>
                      <p className="text-[var(--admin-text-muted)]">
                        Assigned Leads
                      </p>
                      <p className="font-bold tabular-nums text-[var(--admin-text)]">
                        {assignedCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--admin-text-muted)]">Last Login</p>
                      <p className="truncate font-medium tabular-nums text-[var(--admin-text)]">
                        {user.lastLoginAt ?? "Never"}
                      </p>
                    </div>
                  </div>

                  {user.role === "STAFF" && (
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      Auto-assign
                      {renderAutoAssignSwitch(user)}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(user)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-[11px] font-semibold text-[var(--admin-primary)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] disabled:opacity-40"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openResetPassword(user.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-[11px] font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-accent)] hover:bg-[var(--admin-accent-soft)] disabled:opacity-40"
                    >
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      Reset
                    </button>
                    <button
                      type="button"
                      disabled={busy || isSelf}
                      title={
                        isSelf
                          ? "You cannot deactivate your own account"
                          : undefined
                      }
                      onClick={() => void toggleUserSetting(user, "status")}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border px-3 py-2 text-[11px] font-medium transition-colors disabled:opacity-40 ${
                        user.status === "ACTIVE"
                          ? "border-[var(--admin-danger)]/35 bg-[var(--admin-surface)] text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)]"
                          : "border-[var(--admin-success)]/35 bg-[var(--admin-surface)] text-[var(--admin-success)] hover:bg-[var(--admin-success-bg)]"
                      }`}
                    >
                      <Power className="h-3 w-3" aria-hidden="true" />
                      {user.status === "ACTIVE" ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* 04 / Reset Password Panel (when active) */}
      {resetTarget && (
        <Card className="border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]/35">
          <CardHeader className="border-b border-[var(--admin-border)]">
            <CardTitle>
              Reset Password for {resetTarget.name}
            </CardTitle>
            <CardDescription>{resetTarget.email}</CardDescription>
            <CardAction>
              <button
                type="button"
                disabled={busy}
                onClick={() => setResetUserId(null)}
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1 text-xs font-medium text-[var(--admin-text)] hover:border-[var(--admin-primary)] disabled:opacity-40"
              >
                Cancel
              </button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleResetPassword}
              className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <input
                type="password"
                aria-label="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 8 chars)"
                className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15 sm:max-w-xs"
              />
              <input
                type="password"
                aria-label="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15 sm:max-w-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
              >
                {busy ? "Saving..." : "Save New Password"}
              </button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 05 / Add or Edit Staff Form */}
      <Card
        className={
          editingId ? "border-[var(--admin-primary)]/50" : undefined
        }
      >
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle>
            {editingId ? "Edit Staff Account" : "Add New Staff / Admin Account"}
          </CardTitle>
          <CardDescription>
            {editingId
              ? "Update account details, role, or active status."
              : "Assign role-based access and an initial password (min 8 characters)."}
          </CardDescription>
          {editingId && (
            <CardAction>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1 text-xs font-medium text-[var(--admin-text)] hover:border-[var(--admin-primary)]"
              >
                Cancel Edit
              </button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSaveUser}
            noValidate
            autoComplete="off"
            className="space-y-4"
          >
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="user-name"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Full Name *
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Kiran Raj"
                  className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
                />
              </div>
              <div>
                <label
                  htmlFor="user-email"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Email Address *
                </label>
                <input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kiran@travelsonnet.com"
                  className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
                />
              </div>
              <div>
                <label
                  htmlFor="user-role"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Role
                </label>
                <AdminSelect
                  id="user-role"
                  value={role}
                  disabled={editingId === currentUserId}
                  onChange={(v) => setRole(v as CrmUserRole)}
                  options={[
                    { value: "STAFF", label: "Staff (Assigned Leads Only)" },
                    { value: "ADMIN", label: "Admin (Full CRM + CMS)" },
                  ]}
                />
              </div>
              <div>
                <label
                  htmlFor="user-status"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Status
                </label>
                <AdminSelect
                  id="user-status"
                  value={status}
                  disabled={editingId === currentUserId}
                  onChange={(v) => setStatus(v as CrmUserStatus)}
                  options={[
                    { value: "ACTIVE", label: "Active" },
                    { value: "INACTIVE", label: "Inactive" },
                  ]}
                />
              </div>
            </div>

            {!editingId && (
              <div className="max-w-sm">
                <label
                  htmlFor="user-password"
                  className="mb-1 block text-xs font-semibold text-[var(--admin-text)]"
                >
                  Initial Password * (Min 8 chars)
                </label>
                <input
                  id="user-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-5 py-2.5 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
            >
              {!editingId && <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              {busy
                ? "Saving..."
                : editingId
                  ? "Update Account"
                  : "Create Account"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
