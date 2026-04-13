// dev.js  (in your project root)
import { spawn } from 'child_process';
import os from 'os';

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  let ipAddress = '127.0.0.1'; // fallback

  // Priority: Wi-Fi (en0, wlan0, Wi-Fi, etc.) → Ethernet → others
  const priority = ['en0', 'wlan0', 'Wi-Fi', 'Ethernet', 'eth0'];

  for (const name of priority) {
    if (interfaces[name]) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  }

  // Fallback: find any non-internal IPv4
  for (const name in interfaces) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }

  return ipAddress;
}

async function startDevServer() {
  const localIP = getLocalIP();

  console.log('\x1b[32m%s\x1b[0m', '🚀 Starting Next.js Development Server...');
  console.log('\x1b[36m%s\x1b[0m', `Local:     http://localhost:3000`);
  console.log('\x1b[36m%s\x1b[0m', `Network:   http://${localIP}:3000`);
  console.log('\x1b[33m%s\x1b[0m', '→ Open the **Network** link on your mobile (same Wi-Fi)\n');
  console.log('\x1b[90m%s\x1b[0m', 'Press Ctrl + C to stop\n');

  const child = spawn('next', ['dev', '-H', '0.0.0.0'], {
    stdio: 'inherit',
    shell: true,
  });

  child.on('error', (err) => {
    console.error('\x1b[31mFailed to start Next.js:\x1b[0m', err.message);
  });
}

startDevServer();