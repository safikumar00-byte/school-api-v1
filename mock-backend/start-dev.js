/**
 * Unified Development Startup Orchestrator
 * Starts the Mock Backend, verifies health on port 8000, then starts Expo.
 */

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const BACKEND_PORT = 8000;
const HEALTH_URL = `http://127.0.0.1:${BACKEND_PORT}/health`;

function checkHealth() {
  return new Promise((resolve) => {
    const req = http.get(HEALTH_URL, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForHealth(timeoutMs = 12000) {
  const startTime = Date.now();
  process.stdout.write('⏳ Waiting for Mock Backend on port 8000');
  while (Date.now() - startTime < timeoutMs) {
    const isHealthy = await checkHealth();
    if (isHealthy) {
      console.log('\n✅ Mock Backend is HEALTHY and ready!');
      return true;
    }
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, 400));
  }
  console.log('\n❌ Mock Backend health check timed out.');
  return false;
}

async function main() {
  console.log('==================================================================');
  console.log('🚀 VisionariesAI SMS - Unified Development Startup');
  console.log('==================================================================\n');

  let backendProc = null;
  const isAlreadyRunning = await checkHealth();

  if (isAlreadyRunning) {
    console.log('ℹ️  Mock Backend is already running on port 8000.');
  } else {
    console.log('📦 Starting Mock Backend on port 8000...');
    const serverPath = path.join(__dirname, 'server.js');
    backendProc = spawn(process.execPath, [serverPath], {
      stdio: 'inherit',
      env: { ...process.env, PORT: '8000', HOST: '0.0.0.0' },
    });

    backendProc.on('error', (err) => {
      console.error('❌ Failed to start Mock Backend:', err);
      process.exit(1);
    });

    backendProc.on('exit', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`❌ Mock Backend exited with code ${code}`);
      }
    });

    const ready = await waitForHealth();
    if (!ready) {
      if (backendProc) backendProc.kill();
      process.exit(1);
    }
  }

  // Pass remaining arguments to expo (e.g., --web, --android, etc.)
  const extraArgs = process.argv.slice(2);
  const expoArgs = ['start', ...extraArgs];

  console.log(`\n📱 Starting Expo (${expoArgs.join(' ')})...`);
  const isWindows = process.platform === 'win32';
  const npxCmd = isWindows ? 'npx.cmd' : 'npx';

  const expoProc = spawn(npxCmd, ['expo', ...expoArgs], {
    stdio: 'inherit',
    shell: isWindows,
    env: {
      ...process.env,
      EXPO_PUBLIC_MOCK_AUTH: 'true',
      EXPO_PUBLIC_MOCK_API_URL: `http://localhost:${BACKEND_PORT}`,
    },
  });

  function cleanup() {
    console.log('\n🛑 Shutting down services...');
    if (backendProc) backendProc.kill();
    if (expoProc) expoProc.kill();
    process.exit(0);
  }

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

main();
