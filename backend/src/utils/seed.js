/**
 * Generates realistic sample audit log data and posts it to the bulk
 * upload endpoint in batches, so you can demo the dashboard with a
 * non-trivial dataset without manually crafting JSON.
 *
 * Usage: npm run seed -- --count=5000 --url=http://localhost:5000
 */
require('dotenv').config();

const ACTORS = [
  'priya.nair@company.com', 'arjun.k@company.com', 'meera.iyer@company.com',
  'santhosh.r@company.com', 'divya.s@company.com', 'karthik.m@company.com',
  'lakshmi.v@company.com', 'rahul.b@company.com',
];
const ROLES = ['admin', 'editor', 'viewer', 'auditor'];
const ACTIONS = ['DELETE_USER', 'CREATE_USER', 'UPDATE_ROLE', 'LOGIN', 'LOGIN_FAILED', 'EXPORT_DATA', 'DELETE_RESOURCE', 'GRANT_ACCESS'];
const RESOURCE_TYPES = ['USER', 'ROLE', 'REPORT', 'API_KEY', 'DATABASE'];
const REGIONS = ['ap-south-1', 'us-east-1', 'eu-west-1', 'ap-southeast-1'];
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES = ['Unresolved', 'Investigating', 'Resolved'];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomIp() { return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`; }
function randomTimestamp() {
  const start = new Date('2025-01-01').getTime();
  const end = Date.now();
  return new Date(start + Math.random() * (end - start)).toISOString();
}

function generateLog(i) {
  const resourceType = pick(RESOURCE_TYPES);
  return {
    actor: pick(ACTORS),
    role: pick(ROLES),
    action: pick(ACTIONS),
    resource: `/api/${resourceType.toLowerCase()}s/${100 + (i % 900)}`,
    resourceType,
    ipAddress: randomIp(),
    region: pick(REGIONS),
    severity: pick(SEVERITIES),
    status: pick(STATUSES),
    timestamp: randomTimestamp(),
  };
}

async function main() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => a.replace(/^--/, '').split('='))
  );
  const count = parseInt(args.count, 10) || 2000;
  const baseUrl = args.url || `http://localhost:${process.env.PORT || 5000}`;
  const batchSize = 2000;

  console.log(`Seeding ${count} logs to ${baseUrl}/api/logs/bulk in batches of ${batchSize}...`);

  for (let start = 0; start < count; start += batchSize) {
    const batch = [];
    for (let i = start; i < Math.min(start + batchSize, count); i++) {
      batch.push(generateLog(i));
    }
    const res = await fetch(`${baseUrl}/api/logs/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ logs: batch }),
    });
    const json = await res.json();
    console.log(`Batch ${start}-${start + batch.length}:`, json.message || json.error, json.insertedCount ?? '');
  }

  console.log('Done seeding.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
