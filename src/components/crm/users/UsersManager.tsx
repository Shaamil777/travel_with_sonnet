"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CrmUserRole, CrmUserStatus } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";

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

  const toggleStatus = async (user: CrmUserRecord) => {
    if (busyRef.current || user.id === currentUserId) return;
    const nextStatus: CrmUserStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to update user status.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setNotice(`${data.user.name} marked as ${data.user.status}.`);
      router.refresh();
    } catch {
      setError("Network error while updating user status.");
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

  const activeAdmins = users.filter((u) => u.role === "ADMIN" && u.status === "ACTIVE").length;
  const activeStaff = users.filter((u) => u.role === "STAFF" && u.status === "ACTIVE").length;
  const resetTarget = users.find((u) => u.id === resetUserId);

  return (
    <div className="space-y-8 bg-white text-black">
      {/* 01 / Page Header & KPIs */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">04 / Team &amp; Access (Admin Only)</p>
          <h1 className="mt-1 text-2xl font-bold">Staff &amp; User Management</h1>
          <p className="mt-1 text-xs">
            Create staff accounts, control Active/Inactive access, and reset passwords.
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <span className="border border-black px-3 py-1.5">
            Total: <strong>{users.length}</strong>
          </span>
          <span className="border border-black px-3 py-1.5">
            Active Admins: <strong>{activeAdmins}</strong>
          </span>
          <span className="border border-black px-3 py-1.5">
            Active Staff: <strong>{activeStaff}</strong>
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="border border-black p-3 text-xs font-bold">
          Error: {error}
        </div>
      )}

      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* 02 / Search & Filter Bar */}
      <div className="grid gap-3 border border-black p-4 md:grid-cols-3">
        <input
          type="text"
          aria-label="Search users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="border border-black bg-white px-3 py-2 text-xs"
        />
        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-black bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="STAFF">Staff</option>
        </select>
        <select
          aria-label="Filter users by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-black bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* 03 / Users Table */}
      <div className="overflow-x-auto border border-black">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-black">
              <th className="p-3 font-bold">User</th>
              <th className="p-3 font-bold">Role</th>
              <th className="p-3 font-bold">Status</th>
              <th className="p-3 font-bold">Assigned Leads</th>
              <th className="p-3 font-bold">Last Login</th>
              <th className="p-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => {
              const assignedCount = assignedLeadCounts[user.id] ?? 0;
              const isSelf = user.id === currentUserId;
              return (
                <tr key={user.id} className="border-b border-black last:border-b-0">
                  <td className="p-3">
                    <p className="font-bold">
                      {user.name} {isSelf ? "(You)" : ""}
                    </p>
                    <p>{user.email}</p>
                  </td>
                  <td className="p-3 font-bold">{user.role}</td>
                  <td className="p-3">
                    <span className="border border-black px-1.5 py-0.5 font-bold">
                      {user.status}
                    </span>
                  </td>
                  <td className="p-3">{assignedCount}</td>
                  <td className="p-3">{user.lastLoginAt ?? "Never"}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => startEdit(user)}
                        className="border border-black px-2 py-1 font-bold disabled:opacity-40"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setResetUserId(user.id);
                          setNewPassword("");
                          setConfirmPassword("");
                          setError(null);
                        }}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        title={isSelf ? "You cannot deactivate your own account" : undefined}
                        onClick={() => void toggleStatus(user)}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        {user.status === "ACTIVE" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 04 / Reset Password Panel (when active) */}
      {resetTarget && (
        <form onSubmit={handleResetPassword} className="space-y-3 border border-black p-5 text-xs">
          <p className="text-sm font-bold">
            Reset Password for {resetTarget.name} ({resetTarget.email})
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="password"
              aria-label="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 8 chars)"
              className="w-full max-w-xs border border-black bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              aria-label="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full max-w-xs border border-black bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="border border-black px-4 py-2 font-bold disabled:opacity-40"
            >
              {busy ? "Saving..." : "Save New Password"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setResetUserId(null)}
              className="border border-black px-3 py-2 disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 05 / Add or Edit Staff Form */}
      <form
        onSubmit={handleSaveUser}
        noValidate
        autoComplete="off"
        className="space-y-4 border border-black p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            {editingId ? "Edit Staff Account" : "Add New Staff / Admin Account"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-black px-3 py-1 text-xs"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="user-name" className="mb-1 block text-xs font-bold uppercase">
              Full Name *
            </label>
            <input
              id="user-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Kiran Raj"
              className="w-full border border-black bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="user-email" className="mb-1 block text-xs font-bold uppercase">
              Email Address *
            </label>
            <input
              id="user-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kiran@travelsonnet.com"
              className="w-full border border-black bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="user-role" className="mb-1 block text-xs font-bold uppercase">
              Role
            </label>
            <select
              id="user-role"
              value={role}
              disabled={editingId === currentUserId}
              onChange={(e) => setRole(e.target.value as CrmUserRole)}
              className="w-full border border-black bg-white px-3 py-2 text-sm disabled:opacity-40"
            >
              <option value="STAFF">Staff (Assigned Leads Only)</option>
              <option value="ADMIN">Admin (Full CRM + CMS)</option>
            </select>
          </div>
          <div>
            <label htmlFor="user-status" className="mb-1 block text-xs font-bold uppercase">
              Status
            </label>
            <select
              id="user-status"
              value={status}
              disabled={editingId === currentUserId}
              onChange={(e) => setStatus(e.target.value as CrmUserStatus)}
              className="w-full border border-black bg-white px-3 py-2 text-sm disabled:opacity-40"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        {!editingId && (
          <div className="max-w-sm">
            <label htmlFor="user-password" className="mb-1 block text-xs font-bold uppercase">
              Initial Password * (Min 8 chars)
            </label>
            <input
              id="user-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-black bg-white px-3 py-2 text-sm"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="border border-black px-5 py-2 text-xs font-bold disabled:opacity-40"
        >
          {busy ? "Saving..." : editingId ? "Update Account" : "+ Create Account"}
        </button>
      </form>
    </div>
  );
}
