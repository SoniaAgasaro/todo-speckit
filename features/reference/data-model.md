# Data Model Reference

**Status:** Feature 1 schema (`users`, `sessions`), Feature 2 schema (`lists`), Feature 3 schema (`todos`), and Feature 5 column (`todos.dueDate`).  
**Authority for new work:** feature specs in `features/` — update this file in the same PR when schema changes.  
**Architecture:** [ADR-0003 — MySQL relational database](../../docs/adr/0003-mysql-relational-database.md)

## Feature provenance

| Table / column | Introduced |
|----------------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` | Feature 2 |
| `todos` | Feature 3 |
| `todos.dueDate` | Feature 5 |

---

## `users`

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique; trimmed |
| `username` | STRING(100) | Required, unique; trimmed and stored lowercase (`beforeValidate` hook) |
| `password` | STRING(255) | Required; bcrypt hash only (never returned by API) |
| `role` | STRING(20) | Default `worker` |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

**Sequelize:** `defaultScope` excludes `password`. Login uses `unscoped()` when comparing passwords.

Profile update (`PUT /todo/users/:id`) can change `fName`, `lName`, `email`, and `username`. `password` is hashed only when a new password is sent. `role` stays read-only. No new tables or columns were added.

---

## `sessions`

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING | Required; JWT string; Sequelize `STRING` is MySQL `VARCHAR(255)`; cleared to `""` on logout |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required; 24-hour lifetime from creation |
| `userId` | INTEGER FK | Required → `users.id`; cascade delete |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

## `lists`

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required; trimmed; max 100 characters |
| `userId` | INTEGER FK | Required → `users.id`; set from `req.user.id` on create; cascade delete |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

Ownership does not change after create.

## `todos`

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required → `lists.id`; cascade delete when the list is deleted |
| `title` | STRING(255) | Required; trimmed; max 255 characters |
| `completed` | BOOLEAN | Required; default `false` |
| `dueDate` | DATEONLY | Nullable; optional calendar date `YYYY-MM-DD`; existing rows stay `null` |
| `userId` | INTEGER FK | Required → `users.id`; set from `req.user.id` on create; cascade delete |
| `createdAt` | DATE | Sequelize timestamps |
| `updatedAt` | DATE | Sequelize timestamps |

`listId` and `userId` do not change after create. `dueDate` may be set, changed, or cleared. A missing due date is `null`.

## Associations

- User has many Sessions.
- Session belongs to User.
- User has many Lists.
- List belongs to User.
- User has many Todos.
- Todo belongs to User.
- List has many Todos, deleted with the list.
- Todo belongs to List.
