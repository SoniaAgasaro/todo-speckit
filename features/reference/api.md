# API Reference

**Base path:** `/todo/`  
**Status:** Feature 1 authentication and Feature 2 list management. Todo items are not implemented.  
**Authority for new work:** feature specs in `features/` — update this file in the same PR when routes or payloads change.

**Auth:** Send `Authorization: Bearer <token>` on protected routes.  
**Errors:** `{ "message": "Human-readable explanation." }`

## Feature provenance

| Area | Feature |
|------|---------|
| Register, login, logout | 1 |
| List create, read, rename, delete | 2 |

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

`GET /todo/lists` returns an array of those objects. `DELETE` success is `200` with `{ "message": "List deleted." }`.

| Case | Status | Message |
|------|--------|---------|
| Missing, blank, or non-string name | 400 | `List name is required.` |
| Name longer than 100 characters | 400 | `List name must be 100 characters or fewer.` |
| `listId` is not a positive integer | 400 | `List id must be a number.` |
| Missing or unowned list | 404 | `List with id=<id> not found.` |
| Missing, expired, or cleared token | 401 | `Unauthorized!` |
