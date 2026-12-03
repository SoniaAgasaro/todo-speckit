# Behavior & Rules Reference

**Status:** Feature 1 rules.  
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
| Logout clears the session token to an empty string and removes `localStorage` key `user` | Logout controller and Home view | Feature 1 **US-1.4** |
| Login and register are public. Home redirects to login when no session is stored. A stored session redirects login and register to home | `router.beforeEach` | Feature 1 **US-1.3**, **US-1.5** |
| Feature 1 has no `MenuBar`. Home shows the user's first name and a Sign out button | Home, Login, Register views | Feature 1 screen requirements |

`GET /todo/lists` requires a valid session and returns an empty array. List ownership is enforced when Feature 2 adds list records.
