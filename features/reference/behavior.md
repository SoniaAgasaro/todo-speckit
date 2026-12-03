# Behavior & Rules Reference

**Status:** Feature 1 through Feature 5 rules.  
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
| `MenuBar` is hidden on login and register. On signed-in pages it shows a profile menu instead of a standalone Sign out button | `App.vue`, `MenuBar.vue` | Feature 2 screen requirements; Feature 4 **US-4.4** |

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
| The dashboard is one lists view: My Lists, + New List, row edit and delete dialogs, empty, loading, and error states. There is no sidebar | `Dashboard.vue` | Feature 2 **FR-007** |

## Todos

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Every todo route requires a valid session | `authenticate` on todo routes | Feature 3 **FR-001** |
| A todo belongs to one list and one user for its lifetime | Create sets both ids from the server; updates cannot change them | Feature 3 **FR-002**, **FR-005** |
| Reads, updates, and deletes include `userId: req.user.id` | `getAccessibleTodoOrNull` and list todo queries | Feature 3 **FR-003** |
| Creating a todo requires the parent list to be owned by the caller | `getAccessibleListOrNull` before create | Feature 3 **FR-004** |
| Titles are trimmed. A blank title returns `400` `Todo title is required.` | Todo controller and dashboard form rules | Feature 3 **FR-006**, **US-3.1** |
| A title longer than 255 characters returns `400` `Todo title must be 255 characters or fewer.` | Todo controller | Feature 3 edge cases |
| New todos start incomplete | `completed: false` on create | Feature 3 **FR-007** |
| Deleting a list deletes its todos | `List hasMany Todo` with `onDelete: CASCADE` | Feature 3 **FR-008**, **US-3.6** |
| Todo responses are ordered incomplete first, then oldest first | `order: [["completed", "ASC"], ["createdAt", "ASC"]]` | Feature 3 **FR-009** |
| Each list row has an Items action that opens that list's items dialog. Add, edit, and delete use dialogs. Completed titles are struck through. The empty text is "No todos in this list yet." | `Dashboard.vue` | Feature 3 **FR-010** |
| `dueDate` is optional on create and update. `null` means no due date | Todo controller | Feature 5 **FR-002** |
| Dates are calendar-only: API `YYYY-MM-DD`, database `DATEONLY` | Todo model getter and controller | Feature 5 **FR-003** |
| An invalid due date returns `400` `Due date must be a valid date in YYYY-MM-DD format.` and does not create or change the row | Todo controller | Feature 5 **FR-004** |
| `PUT` with `dueDate: null` clears the date. Omitting `dueDate` leaves the stored date unchanged | Todo controller | Feature 5 **FR-005**, **FR-006** |
| Due dates do not change sort order | Same incomplete-first, `createdAt` ascending order | Feature 5 **FR-007** |
| An incomplete todo is overdue only when its due date is before today in the browser's local calendar. Today is not overdue. A completed todo is never overdue. The API returns the stored date | `isTodoOverdue` and the date text in `Dashboard.vue` | Feature 5 **FR-008** |
| Add and edit dialogs include an optional date field. The row shows a formatted date when one is set. Clearing the field and saving removes it | `Dashboard.vue` | Feature 5 **US-5.1**, **US-5.3** |

## Profile

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Profile routes require a valid session | `authenticate` on user routes | Feature 4 **FR-001** |
| A user can read and update only their own row | `getAccessibleUserOrNull` | Feature 4 **FR-002** |
| Another user's profile returns `404` with `User with id=<id> not found.` | User controller | Feature 4 **FR-003** |
| Names, email, and username are trimmed. Empty required values are rejected | User controller and Edit Profile rules | Feature 4 **FR-004** |
| Password is optional. A new password must be at least 8 characters and is bcrypt-hashed. Omitting it keeps the current hash | User controller | Feature 4 **FR-005** |
| Usernames are stored lowercase | `trim().toLowerCase()` before save | Feature 4 **FR-006** |
| Profile responses never include the password hash | `toProfile` | Feature 4 **FR-007** |
| A successful save updates `localStorage` key `user` and dispatches `user-logged-in` | Edit Profile dialog | Feature 4 **FR-008** |
| Email validation uses shared `emailRules` | Edit Profile dialog | Feature 4 **FR-009** |
| The profile menu shows the full name, username, and email, plus Edit Profile and Log out. The app bar has no Sign out button | `MenuBar.vue` | Feature 4 **US-4.1**, **US-4.4** |
| List and todo behavior is unchanged | Dashboard | Feature 4 **FR-010** |
