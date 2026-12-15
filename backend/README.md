# IT Support Ticketing Backend

## Setup

1. Install Node.js 18+.
2. Configure MongoDB in `backend/.env`. Atlas or local MongoDB both work.
3. Run:

```bash
cd backend
npm install
npm run dev
```

The API starts on `http://localhost:5000`.

## Sample accounts

All sample accounts use password `password`:

- `manager` / `password` (manager)
- `tech1`, `tech2`, `tech3` / `password`
- `employee1` through `employee60` / `password`

## API routes

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/login` | Public |
| POST | `/api/tickets` | User |
| GET | `/api/tickets` | Authenticated |
| PATCH | `/api/tickets/:id/action` | Authenticated, action-specific |
| GET | `/api/tickets/:id` | Authenticated with ticket access |
| GET | `/api/manager/dashboard` | Manager |

Use `Authorization: Bearer <token>` for protected routes.

## Sample requests

Login:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"employee1\",\"password\":\"password\"}"
```

Create ticket:

```bash
curl -X POST http://localhost:5000/api/tickets \
  -H "Authorization: Bearer <employee-token>" \
  -H "Content-Type: application/json" \
  -d "{\"requesterName\":\"Employee 1\",\"category\":\"Hardware issue\",\"title\":\"Laptop not starting\",\"description\":\"My laptop does not turn on.\",\"claimedUrgency\":\"High\"}"
```

Accept:

```bash
curl -X PATCH http://localhost:5000/api/tickets/<ticket-id>/action \
  -H "Authorization: Bearer <technician-token>" \
  -H "Content-Type: application/json" \
  -d "{\"action\":\"accept\"}"
```

Resolve:

```bash
curl -X PATCH http://localhost:5000/api/tickets/<ticket-id>/action \
  -H "Authorization: Bearer <technician-token>" \
  -H "Content-Type: application/json" \
  -d "{\"action\":\"updateStatus\",\"status\":\"Resolved\",\"resolutionNotes\":\"Replaced the damaged charger.\"}"
```

## Tests

With MongoDB available:

```bash
npm test
```
