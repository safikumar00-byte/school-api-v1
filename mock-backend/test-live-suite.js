const fs = require('fs');
const http = require('http');

const calls = JSON.parse(fs.readFileSync('mock-backend/test-calls.json', 'utf8'));

// Filter unique GET endpoints
const getEndpoints = calls.filter(c => c.method === 'GET');

// Extended screen endpoints
const extendedEndpoints = [
  { methodName: 'getHealth', path: '/health', expectedStatus: 200 },
  { methodName: 'getMockAuthSession', path: '/api/mock-auth/session/', expectedStatus: 200 },
  { methodName: 'getMockAuthConfig', path: '/api/mock-auth/config/', expectedStatus: 200 },
  { methodName: 'getWalletBalance', path: '/api/wallet/balance/', expectedStatus: 200 },
  { methodName: 'getWalletTransactions', path: '/api/wallet/transactions/', expectedStatus: 200 },
  { methodName: 'getFoodcourtMenu', path: '/api/foodcourt/menu/', expectedStatus: 200 },
  { methodName: 'getFoodcourtOrders', path: '/api/foodcourt/orders/', expectedStatus: 200 },
  { methodName: 'getSportsTeams', path: '/api/sports/teams/', expectedStatus: 200 },
  { methodName: 'getSportsMatches', path: '/api/sports/matches/', expectedStatus: 200 },
  { methodName: 'getSportsRecommendations', path: '/api/sports/recommendations/', expectedStatus: 200 },
  { methodName: 'getLibraryResources', path: '/api/library/resources/', expectedStatus: 200 },
  { methodName: 'getLibraryEcourses', path: '/api/library/ecourses/', expectedStatus: 200 },
  { methodName: 'getTimesheet', path: '/api/timesheet/', expectedStatus: 200 },
  { methodName: 'getInvoices', path: '/api/invoices/', expectedStatus: 200 },
  { methodName: 'getExpenses', path: '/api/expenses/', expectedStatus: 200 },
  { methodName: 'getRewards', path: '/api/rewards/', expectedStatus: 200 },
  { methodName: 'getRewardsLeaderboard', path: '/api/rewards/leaderboard/', expectedStatus: 200 },
  { methodName: 'getPerformanceEmployee', path: '/api/performance/employee/', expectedStatus: 200 },
  { methodName: 'getPerformanceTasks', path: '/api/performance/tasks/', expectedStatus: 200 },
  { methodName: 'getExploreTrending', path: '/api/explore/trending/', expectedStatus: 200 },
  { methodName: 'getSearchQuery', path: '/api/search/?query=science', expectedStatus: 200 },
];

const allGetEndpoints = [...getEndpoints, ...extendedEndpoints];

console.log('Testing against Live Mock Backend Daemon (http://localhost:8000)...');
console.log(`Total live endpoints to test: ${allGetEndpoints.length}`);

function testGet(item) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 8000,
      path: item.path,
      method: 'GET',
      headers: {
        'Authorization': 'Token mock_token_preview_admin_12345',
        'Origin': 'http://localhost:8081',
        'Accept': 'application/json'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let validJson = false;
        try {
          JSON.parse(data);
          validJson = true;
        } catch {
          validJson = false;
        }
        resolve({
          name: item.methodName,
          path: item.path,
          status: res.statusCode,
          expected: item.expectedStatus,
          validJson,
          cors: res.headers['access-control-allow-origin'],
          corsCreds: res.headers['access-control-allow-credentials']
        });
      });
    });
    req.on('error', err => resolve({ name: item.methodName, path: item.path, error: err.message, status: 0 }));
    req.end();
  });
}

async function run() {
  let ok = 0;
  let fail = 0;
  const failed = [];
  for (const item of allGetEndpoints) {
    const res = await testGet(item);
    if (res.status === res.expected && res.cors === 'http://localhost:8081' && res.validJson) {
      ok++;
    } else {
      fail++;
      failed.push(res);
    }
  }
  console.log(`\n======================================================`);
  console.log(`LIVE SERVER TEST RESULTS: ${ok}/${allGetEndpoints.length} Passed, ${fail} Failed`);
  console.log(`======================================================\n`);

  if (failed.length > 0) {
    console.log('Failed endpoints:', JSON.stringify(failed, null, 2));
    process.exit(1);
  } else {
    console.log('🎉 ALL endpoints returned HTTP 200 with valid JSON and correct CORS headers for localhost:8081!');
  }
}

run();
