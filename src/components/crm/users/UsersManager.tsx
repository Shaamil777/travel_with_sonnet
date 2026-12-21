"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { CrmUserRole, CrmUserStatus } from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";

interface UsersManagerProps {
  initialUsers: CrmUserRecord[];
  leads: CrmLeadRecord[];
}

export function UsersManager({ initialUsers, leads }: UsersManagerProps) {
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
  const [notice, setNotice] = useState<string | null>(null);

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
    setNotice(`Editing account "${user.name}".`);
  };

  const handleSaveUser = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.trim().includes("@")) {
      setNotice("Enter a valid full name and email address.");
      return;
    }
    if (!editingId && password.length < 8) {
      setNotice("Initial password must be at least 8 characters.");
      return;
    }

    if (editingId) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingId
            ? { ...u, name: name.trim(), email: email.trim(), role, status }
            : u,
        ),
      );
      setNotice(`Updated account "${name.trim()}".`);
    } else {
      const created: CrmUserRecord = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        role,
        status,
        createdAt: "2026-12-17",
        lastLoginAt: null,
      };
      setUsers((prev) => [...prev, created]);
      setNotice(`Created ${role} account "${created.name}".`);
    }
    resetForm();
  };

  const toggleStatus = (user: CrmUserRecord) => {
    const nextStatus: CrmUserStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)));
    setNotice(`${user.name} marked as ${nextStatus}.`);
  };

  const handleResetPassword = (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setNotice("New password must be at least 8 characters.");
      return;
    }
    const target = users.find((u) => u.id === resetUserId);
    setResetUserId(null);
    setNewPassword("");
    setNotice(`Password reset saved for "${target?.name ?? "user"}".`);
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
              const assignedCount = leads.filter((l) => l.assignedToUserId === user.id).length;
              return (
                <tr key={user.id} className="border-b border-black last:border-b-0">
                  <td className="p-3">
                    <p className="font-bold">{user.name}</p>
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
                        onClick={() => startEdit(user)}
                        className="border border-black px-2 py-1 font-bold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetUserId(user.id);
                          setNewPassword("");
                        }}
                        className="border border-black px-2 py-1"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(user)}
                        className="border border-black px-2 py-1"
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
              className="w-full max-w-sm border border-black bg-white px-3 py-2 text-xs"
            />
            <button type="submit" className="border border-black px-4 py-2 font-bold">
              Save New Password
            </button>
            <button
              type="button"
              onClick={() => setResetUserId(null)}
              className="border border-black px-3 py-2"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 05 / Add or Edit Staff Form */}
      <form onSubmit={handleSaveUser} noValidate autoComplete="off" className="space-y-4 border border-black p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            {editingId ? "Edit Staff Account" : "Add New Staff / Admin Account"}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="border border-black px-3 py-1 text-xs">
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
              onChange={(e) => setRole(e.target.value as CrmUserRole)}
              className="w-full border border-black bg-white px-3 py-2 text-sm"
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
              onChange={(e) => setStatus(e.target.value as CrmUserStatus)}
              className="w-full border border-black bg-white px-3 py-2 text-sm"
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

        <button type="submit" className="border border-black px-5 py-2 text-xs font-bold">
          {editingId ? "Update Account" : "+ Create Account"}
        </button>
      </form>
    </div>
  );
}
