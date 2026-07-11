# k6 Performance Testing Assignment — Batch 18

Performance tests written in [k6](https://k6.io/) for two systems.

## Files

| File | Description |
|------|-------------|
| `task1-dailyfinance.js` | Daily Finance: admin login → get all users → random user → get user by ID (tagged, per-tag thresholds) |
| `task2-bookstore.js` | DemoQA BookStore: ramping load pattern, response-time & error-rate thresholds |

HTML reports are written to `Reports/` (git-ignored).

## Prerequisites

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) installed (`k6 version`)
- Internet access (scripts import the HTML reporter from a CDN)

## How to run

```bash
# Task 1 — Daily Finance
k6 run task1-dailyfinance.js

# Task 2 — BookStore ramping load
k6 run task2-bookstore.js
```

After each run the HTML report is generated under `Reports/`:

- `Reports/task1-dailyfinance-report.html`
- `Reports/task2-bookstore-report.html`

Open the report in a browser to view charts, metrics and threshold results.

## Recording the run (for submission)

Use any screen recorder (e.g. QuickTime on macOS: **File → New Screen Recording**)
and record the terminal while running each `k6 run ...` command. Then open the
generated HTML report and take a screenshot of it.

## Task 1 — details

- **APIs & tags**
  - `POST /api/auth/login` → `{ name: "Admin Login API" }`
  - `GET  /api/user/users` → `{ name: "Get All Users API" }`
  - `GET  /api/user/<id>`  → `{ name: "Get User By ID API" }`
- **Validation:** each API status `200`, token present, selected user id matches searched user id.
- **Thresholds (per tag):**
  - `http_req_duration{name:Admin Login API}`   → `p(95)<600`
  - `http_req_duration{name:Get All Users API}` → `p(95)<800`
  - `http_req_duration{name:Get User By ID API}` → `p(95)<600`
- Prints each API's response time and the selected user's `id`, `name`, `email`, `phoneNumber`.

> The Daily Finance API returns `_id`, `firstName`, `lastName` (no single `name`
> field), so `name` is printed as `firstName + lastName` and `id` maps to `_id`.

## Task 2 — details

- **API:** `GET https://demoqa.com/BookStore/v1/Books`
- **Load pattern:** 0→10 (20s), hold 10 (30s), 10→25 (20s), hold 25 (30s), 25→0 (20s)
- **Validation:** status `200`, body contains books, response time `< 600ms`
- **Thresholds:** `http_req_duration p(95)<600`, `http_req_failed rate<0.01`
- Prints the total number of books returned from the API.
