// The entrance and all the aeroplanes, at the same time.
import { spawn } from 'child_process';
const codes = await Promise.all(['home', 'book', 'sky', 'run', 'b738', 'e190', 'f14', 'rio', 'a29', 'f5', 'm3', 'ufo', 'chart', 'missions', 'gamepad', 'progress', 'janeiro', 'cabin', 'side', 'gusts', 'debrief', 'replay', 'hand', 'hand:cloudy'].map(f => new Promise(r => spawn(process.execPath, [new URL(f.split(':')[0] + '.mjs', import.meta.url).pathname], { stdio: 'inherit', env: { ...process.env, WEATHER: f.split(':')[1] || '' } }).on('close', r)))); process.exit(codes.some(Boolean) ? 1 : 0);
