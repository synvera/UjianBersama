import http from 'k6/http';
import { check, sleep } from 'k6';

// Jalankan HANYA di lingkungan uji/staging, BUKAN produksi tanpa izin.
// Contoh: k6 run scripts/load-test-k6.js
const BASE_URL = __ENV.API_URL || 'http://localhost:3000/api';

export const options = {
  stages: [
    { duration: '30s', target: 500 },
    { duration: '1m', target: 1500 },
    { duration: '1m', target: 3000 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/health`);
  check(res, {
    'status is 200': (r) => r.status === 200,
  });
  sleep(1);
}