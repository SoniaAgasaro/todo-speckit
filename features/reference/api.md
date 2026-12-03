# API Reference

**Base path:** `/todo/`  
**Status:** Features 1–5.  
**Authority for new work:** feature specs in `features/` — update this file in the same PR when routes or payloads change.

**Auth:** Send `Authorization: Bearer <token>` on protected routes.  
**Errors:** `{ "message": "Human-readable explanation." }`

## Feature provenance

| Area | Feature |
|------|---------|
| Register, login, logout | 1 |
| List create, read, rename, delete | 2 |
| Todo create, read, update, delete | 3 |
| Profile read and update | 4 |
| Todo due date | 5 |

---

## Authentication (Feature 1)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/todo/register` | No | Create account and session |
| `POST` | `/todo/login` | No | Sign in; reuse a non-expired session when one exists |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/health` | No | Scaffold health check. Returns `{ "status": "ok" }` |

**Register body:**

```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jdoe@example.com",
  "username": "jdoe",
  "password": "password123"
}
```

**Login body:**

```json
{
  "username": "jdoe",
  "password": "password123"
}
```

**Register / login success** (`201` register · `200` login):

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

The password hash is never included.

| Case | Status | Message |
|------|--------|---------|
| Missing email on register | 400 | `Email is required.` |
| Invalid email format | 400 | `Enter a valid email address.` |
| Missing username | 400 | `Username is required.` |
| Password shorter than 8 characters | 400 | `Password must be at least 8 characters.` |
| Duplicate username | 400 | `Username is already taken.` |
| Duplicate email | 400 | `Email is already registered.` |
| Missing password on login | 400 | `Password is required.` |
| Unknown username or wrong password | 401 | `Invalid username or password.` |
| Missing, expired, or cleared token | 401 | `Unauthorized!` |

`POST /todo/logout` success is `200` with `{ "message": "Signed out." }`. The session row remains and its `token` is set to an empty string.

---

## Lists (Feature 2)

All list routes use `authenticate`. Responses contain only lists owned by `req.user.id`. A list owned by someone else returns `404`, not `403`. `userId` in a request body is ignored. Names are trimmed. Results are ordered by name ascending.

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/lists` | Yes | Lists owned by the signed-in user |
| `POST` | `/todo/lists` | Yes | Create a list for the signed-in user |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the signed-in user |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the signed-in user |

**Create / rename body:**

```json
{ "name": "Groceries" }
```

**List success** (`201` create · `200` rename and fetch):

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

`GET /todo/lists` returns an array of those objects. `DELETE` success is `200` with `{ "message": "List deleted." }`. Deleting a list also deletes its todos.

| Case | Status | Message |
|------|--------|---------|
| Missing, blank, or non-string name | 400 | `List name is required.` |
| Name longer than 100 characters | 400 | `List name must be 100 characters or fewer.` |
| `listId` is not a positive integer | 400 | `List id must be a number.` |
| Missing or unowned list | 404 | `List with id=<id> not found.` |
| Missing, expired, or cleared token | 401 | `Unauthorized!` |

---

## Todos (Feature 3)

Todo routes use `authenticate`. The parent list must belong to the signed-in user. A todo read, update, or delete also matches `userId`. Another user's list or todo returns `404`, not `403`. `userId` and `listId` in a create body are ignored. New todos are stored with `completed: false`. Titles are trimmed. Results are ordered incomplete first, then by `createdAt` ascending. Due dates do not change that order. Deleting a list deletes its todos.

`dueDate` is optional. The API uses calendar dates only, `YYYY-MM-DD`. Omit it or send `null` or `""` on create to store `null`. On update, `null` or `""` clears the date and omitting `dueDate` leaves the stored date unchanged. Invalid values return `400` with `Due date must be a valid date in YYYY-MM-DD format.` Past, today, and future dates are all valid. The API does not decide whether a date is overdue.

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in an owned list |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Change the title, `completed`, and/or `dueDate` |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo |

**Create body:**

```json
{ "title": "Buy milk", "dueDate": "2026-07-15" }
```

`dueDate` may be omitted. Clear an existing date with `{ "dueDate": null }`.

**Todo success** (`201` create · `200` update and fetch):

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "dueDate": "2026-07-15",
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

`GET` returns an array of those objects. `DELETE` success is `200` with `{ "message": "Todo deleted." }`.

| Case | Status | Message |
|------|--------|---------|
| Missing, blank, or non-string title | 400 | `Todo title is required.` |
| Title longer than 255 characters | 400 | `Todo title must be 255 characters or fewer.` |
| `completed` is present and not a boolean | 400 | `Completed must be true or false.` |
| `dueDate` is not a real `YYYY-MM-DD` date | 400 | `Due date must be a valid date in YYYY-MM-DD format.` |
| `listId` is not a positive integer | 400 | `List id must be a number.` |
| Todo id is not a positive integer | 400 | `Todo id must be a number.` |
| Missing or unowned parent list | 404 | `List with id=<id> not found.` |
| Missing or unowned todo | 404 | `Todo with id=<id> not found.` |
| Missing, expired, or cleared token | 401 | `Unauthorized!` |

---

## Profile (Feature 4)

Profile routes use `authenticate`. A user can read and update only `id = req.user.id`. Another user's id returns `404`, not `403`. `role` in the body is ignored. `password` is optional; when present and non-empty it is hashed and the previous hash is replaced. The response never includes the password hash or session token. Usernames are trimmed and stored lowercase.

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/users/:id` | Yes | The signed-in user's profile |
| `PUT` | `/todo/users/:id` | Yes | Update that same profile |

**Update body:**

```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "password": "newpassword123"
}
```

Omit `password`, or send an empty string, to keep the current password.

**Profile success** (`200`):

```json
{
  "id": 42,
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "role": "worker",
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

| Case | Status | Message |
|------|--------|---------|
| Password present and shorter than 8 characters | 400 | `Password must be at least 8 characters.` |
| Missing or blank first name | 400 | `First name is required.` |
| Missing or blank last name | 400 | `Last name is required.` |
| Missing or blank email | 400 | `Email is required.` |
| Invalid email format | 400 | `Enter a valid email address.` |
| Missing or blank username | 400 | `Username is required.` |
| Username belongs to someone else | 400 | `Username is already taken.` |
| Email belongs to someone else | 400 | `Email is already registered.` |
| User id is not a positive integer | 400 | `User id must be a number.` |
| Missing or other user's profile | 404 | `User with id=<id> not found.` |
| Missing, expired, or cleared token | 401 | `Unauthorized!` |
