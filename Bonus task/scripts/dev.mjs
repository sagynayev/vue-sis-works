import { spawn } from 'node:child_process';

const server = spawn(process.execPath, ['server/index.js'], { stdio: 'inherit' });
const client = spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' });

function stop() {
  server.kill();
  client.kill();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.on('exit', stop);
client.on('exit', stop);
