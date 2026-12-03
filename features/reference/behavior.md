# Behavior & Rules Reference

**Status:** Feature 1 and Feature 2 rules.  
These rules describe what the integrated code enforces now. They do not authorize new scope.

## Authentication

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Sign-in uses username and password, not email | `POST /todo/login` | Feature 1 **FR-001** |
| Registration collects first name, last name, email, username, and password | `POST /todo/register` and Register view | Feature 1 **FR-002** |
| Passwords are bcrypt hashes with 10 salt rounds and are never returned | User `defaultScope`; login uses `unscoped()` | Feature 1 **FR-003** |
| Sessions are a JWT plus a Session row; the client sends `Authorization: Bearer <token>` | `authenticate` middleware | Feature 1 **FR-004** |
| A session lasts 24 hours | JWT `expiresIn: 86400` and `sessions.expirationDate` | Feature 1 **FR-005** |
| Login reuses a non-expired session for the same email | `issueSession` | Feature 1 **FR-006** |
| New users receive role `worker` | User model default | Feature 1 **FR-007** |
| An authenticated request resolves to `req.user.id` | `authenticate` | Feature 1 **FR-008** |
| Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; invalid format message is "Enter a valid email address." | `emailRules` and the register controller | Feature 1 **FR-009** |
| Usernames are trimmed and stored lowercase | User `beforeValidate` | Feature 1 data model |
| Wrong username and wrong password return the same `401` message: "Invalid username or password." | Login controller | Feature 1 edge cases |
| Logout clears the session token to an empty string and removes `localStorage` key `user` | Logout controller and MenuBar | Feature 1 **US-1.4** |
| Login and register are public. The dashboard route `home` redirects to login when no session is stored. A stored session redirects login and register to home | `router.beforeEach` | Feature 1 **US-1.3**, **US-1.5**; Feature 2 **US-2.5** |
| `MenuBar` shows the signed-in user's name and Sign out. It is hidden on login and register | `App.vue`, `MenuBar.vue` | Feature 2 screen requirements |

## Lists

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Every list route requires a valid session | `authenticate` on list routes | Feature 2 **FR-001** |
| A list belongs to one user and that owner never changes | `userId` is set only from `req.user.id` on create | Feature 2 **FR-002**, **FR-004** |
| Reads, renames, and deletes include `userId: req.user.id` | `getAccessibleListOrNull` and `findAll` | Feature 2 **FR-003** |
| Another user's list returns `404` with `List with id=<id> not found.` | List controller | Feature 2 **US-2.5** |
| Names are trimmed. A blank name returns `400` `List name is required.` | List controller and dashboard form rules | Feature 2 **FR-005**, **US-2.1** |
| A name longer than 100 characters returns `400` `List name must be 100 characters or fewer.` | List controller | Feature 2 **US-2.1** |
| List responses are ordered alphabetically by name | `order: [["name", "ASC"]]` | Feature 2 **FR-006** |
| The dashboard is one lists view: My Lists, + New List, row edit and delete dialogs, empty, loading, and error states. There is no sidebar and no todo-item UI | `Dashboard.vue` | Feature 2 **FR-007** |
