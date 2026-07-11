import http from 'k6/http';
import { check, sleep } from 'k6';
import { Gauge } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

/**
 * Task 2 — DemoQA BookStore API
 * Simulate users gradually increasing, staying at peak, then decreasing,
 * and verify the API response time stays under 600ms.
 *
 * Load pattern (ramping):
 *   - ramp up   to 10 VUs in 20s
 *   - stay      at 10 VUs for 30s
 *   - ramp up   to 25 VUs in 20s
 *   - stay      at 25 VUs for 30s
 *   - ramp down to  0 VUs in 20s
 */

const BOOKS_URL = 'https://demoqa.com/BookStore/v1/Books';

// Custom gauge so the total book count also shows up in the summary/report.
const booksReturned = new Gauge('books_returned');

export const options = {
  stages: [
    { duration: '20s', target: 10 }, // ramp up to 10
    { duration: '30s', target: 10 }, // stay at 10
    { duration: '20s', target: 25 }, // ramp up to 25
    { duration: '30s', target: 25 }, // stay at 25
    { duration: '20s', target: 0 },  // ramp down to 0
  ],
  thresholds: {
    // 95% of requests must complete below 600ms
    http_req_duration: ['p(95)<600'],
    // Failed request rate must be below 1%
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const res = http.get(BOOKS_URL, { tags: { name: 'Get Books API' } });

  let books = [];
  try {
    books = res.json('books') || [];
  } catch (e) {
    books = [];
  }

  check(res, {
    'status is 200': (r) => r.status === 200,
    'body contains books': () => Array.isArray(books) && books.length > 0,
    'response time < 600ms': (r) => r.timings.duration < 600,
  });

  booksReturned.add(books.length);

  // Print the total number of books once (VU 1, first iteration) to avoid log spam.
  if (__VU === 1 && __ITER === 0) {
    console.log(`Total number of books returned from the API: ${books.length}`);
  }

  sleep(1);
}

// ------------------------------------------------------------------
// HTML report + console summary
// ------------------------------------------------------------------
export function handleSummary(data) {
  const totalBooks =
    data.metrics.books_returned && data.metrics.books_returned.values
      ? data.metrics.books_returned.values.max
      : 'N/A';
  console.log(`\n==> Total number of books returned from the API: ${totalBooks}\n`);

  return {
    'Reports/task2-bookstore-report.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}
