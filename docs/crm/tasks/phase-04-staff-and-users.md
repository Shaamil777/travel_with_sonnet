# Phase 4 — Staff & User Management

**Status:** Done (`1 / 1` task complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T4.1 — Staff & User CRUD, Activation & Password Reset (`/crm/users`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T1.3, T2.1 |
| **Blueprint Ref** | CRM-04, NFR-7.1 |

### What This Task Does
- Gives Admins full control over Staff and Admin accounts (create, edit, activate/deactivate, reset password) persisted in PostgreSQL.

### Files Involved
- `src/app/(admin)/crm/users/page.tsx`
- `src/components/crm/users/UsersManager.tsx`
- `src/app/api/users/route.ts`
- `src/app/api/users/[id]/route.ts`

### Ready-to-Use Prompt
```text
Implement Admin-only Staff & User management backed by PostgreSQL. Build GET/POST /api/users and PATCH /api/users/[id] with requireCrmAdmin(), userCreateSchema, userUpdateSchema, bcryptjs password hashing, duplicate-email 409 checks, and a guard preventing Admins from deactivating or demoting their own logged-in account. Connect /crm/users and UsersManager to real Prisma users and assigned lead counts (_count.leads), supporting search/role/status filters, add/edit account, Activate/Deactivate toggle, and Reset Password.
```

### Checklist
- [x] Staff blocked (`403`) on `/crm/users` and `/api/users`
- [x] Create, edit, activate/deactivate, and reset password persist in PostgreSQL
- [x] Admin cannot deactivate or demote their own account
- [x] Duplicate email returns `409`
