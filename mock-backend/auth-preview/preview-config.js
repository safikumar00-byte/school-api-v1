/**
 * Mock Preview Mode Configuration & Network Resolution
 */

const os = require('os');

function getPrimaryLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const lanIp = getPrimaryLanIp();

const previewConfig = {
  envFlag: 'EXPO_PUBLIC_MOCK_AUTH',
  defaultToken: 'mock-preview-token-admin-2026',
  ports: {
    mockBackend: 8000,
    expo: 8081,
  },
  urls: {
    web: 'http://localhost:8000',
    androidEmulator: 'http://10.0.2.2:8000',
    iosSimulator: 'http://localhost:8000',
    physicalDevice: `http://${lanIp}:8000`,
    primaryLanIp: lanIp,
  },
};

module.exports = {
  previewConfig,
  getPrimaryLanIp,
};
