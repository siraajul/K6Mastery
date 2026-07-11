import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

/**
 * Task 1 — Daily Finance system
 * Flow (as admin):
 *   1. Login and extract the token
 *   2. Fetch the user list using the token
 *   3. Randomly select one user from the list
 *   4. Search that user by ID
 *   5. Print the selected user's id, name, email, phoneNumber
 *   6. Separate k6 tags for all 3 APIs
 *   7. Print each API response time in the console
 *
 * NOTE: the tag names are kept identical to the threshold selectors below
 * ("... API") so that the per-tag thresholds actually receive data points.
 */

const BASE_URL = 'https://dailyfinanceapi.roadtocareer.net/api';

const adminCredentials = {
  email: 'admin@test.com',
  password: 'admin123',
};

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    'http_req_duration{name:Admin Login API}': ['p(95)<600'],
    'http_req_duration{name:Get All Users API}': ['p(95)<800'],
    'http_req_duration{name:Get User By ID API}': ['p(95)<600'],
    // Overall functional-check success rate must stay high
    checks: ['rate>0.99'],
  },
};

export default function () {
  // ---------------------------------------------------------------
  // 1. LOGIN  ->  extract token
  // ---------------------------------------------------------------
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify(adminCredentials),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'Admin Login API' },
    }
  );

  check(loginRes, {
    'Login status is 200': (r) => r.status === 200,
    'Token is present': (r) => !!r.json('token'),
  });
  console.log(`[Admin Login API]  status=${loginRes.status}  response time=${loginRes.timings.duration.toFixed(2)} ms`);

  const token = loginRes.json('token');
  if (!token) {
    console.error('No token returned — aborting this iteration.');
    return;
  }

  const authHeaders = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  // ---------------------------------------------------------------
  // 2. GET ALL USERS  (using the token)
  // ---------------------------------------------------------------
  const usersRes = http.get(`${BASE_URL}/user/users`, {
    ...authHeaders,
    tags: { name: 'Get All Users API' },
  });

  const users = usersRes.json();
  check(usersRes, {
    'Get All Users status is 200': (r) => r.status === 200,
    'User list is a non-empty array': () => Array.isArray(users) && users.length > 0,
  });
  console.log(`[Get All Users API]  status=${usersRes.status}  response time=${usersRes.timings.duration.toFixed(2)} ms  (users=${Array.isArray(users) ? users.length : 0})`);

  if (!Array.isArray(users) || users.length === 0) {
    console.error('User list empty — aborting this iteration.');
    return;
  }

  // ---------------------------------------------------------------
  // 3. RANDOMLY SELECT ONE USER
  // ---------------------------------------------------------------
  const randomIndex = Math.floor(Math.random() * users.length);
  const selectedUser = users[randomIndex];
  const selectedId = selectedUser._id;

  // ---------------------------------------------------------------
  // 4. SEARCH THAT USER BY ID
  // ---------------------------------------------------------------
  const userByIdRes = http.get(`${BASE_URL}/user/${selectedId}`, {
    ...authHeaders,
    tags: { name: 'Get User By ID API' },
  });

  const fetchedUser = userByIdRes.json();
  check(userByIdRes, {
    'Get User By ID status is 200': (r) => r.status === 200,
    'Selected user id matches searched user id': () =>
      fetchedUser && fetchedUser._id === selectedId,
  });
  console.log(`[Get User By ID API]  status=${userByIdRes.status}  response time=${userByIdRes.timings.duration.toFixed(2)} ms`);

  // ---------------------------------------------------------------
  // 5. PRINT selected user's id, name, email, phoneNumber
  // ---------------------------------------------------------------
  console.log(
    '  --> Selected User:' +
      `\n        id          : ${fetchedUser._id}` +
      `\n        name        : ${fetchedUser.firstName} ${fetchedUser.lastName}` +
      `\n        email       : ${fetchedUser.email}` +
      `\n        phoneNumber : ${fetchedUser.phoneNumber}`
  );

  sleep(1);
}

// ------------------------------------------------------------------
// HTML report + console summary
// ------------------------------------------------------------------
export function handleSummary(data) {
  return {
    'Reports/task1-dailyfinance-report.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}
