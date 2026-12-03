# API Reference

**Base path:** `/todo/`  
**Status:** Feature 1 authentication. List and todo records are not implemented.  
**Authority for new work:** feature specs in `features/` — update this file in the same PR when routes or payloads change.

**Auth:** Send `Authorization: Bearer <token>` on protected routes.  
**Errors:** `{ "message": "Human-readable explanation." }`

## Feature provenance

| Area | Feature |
|------|---------|
| Register, login, logout | 1 |
| Authenticated `GET /todo/lists` session check (empty until Feature 2) | 1 |

---

## Authentication (Feature 1)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/todo/register` | No | Create account and session |
| `POST` | `/todo/login` | No | Sign in; reuse a non-expired session when one exists |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Feature 1 session check from US-1.3. Returns `[]` until Feature 2 stores lists |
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
