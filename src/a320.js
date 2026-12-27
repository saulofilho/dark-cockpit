// Everything the page needs to know about the A320.
import * as P from './plane.js';
import * as N from './panel.js';
import * as H from './hands.js';
import * as G from './guide.js';
import * as ears from './ears.js';
import { KEYS, key } from './mcdu.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
import { TASKS } from './solo.js';
import { RANGES } from './screens.js';
const pad = v => String(v).padStart(3, '0');
export default {
  id: 'a320', name: 'Airbus A320', P, N, RANGES, H, G: { ...G, SECTIONS: [['basics', ['first', 'hand']], ['flight', G.CHAPTERS.filter(c => c.flight).map(c => c.id)], ['trouble', ['gen', 'fire', 'engout']]] }, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS, key, map: 'ARC', start: 'cruise',
  knobs: [['spd', 'fcuspd', a => a.fcu.mspd ? '---' : a.fcu.mach ? '.' + a.fcu.spd : a.fcu.spd, ['−10'], ['+10', 'push', 'pull']], ['hdg', 'fcuhdg', a => a.fcu.mhdg ? '---' : pad(a.fcu.hdg), ['−10'], ['+10', 'push', 'pull']], ['alt', 'fcualt', a => a.fcu.alt, ['−'], ['+', 'push', 'pull']], ['vs', 'fcuvs', a => a.fcu.vsOpen ? a.fcu.vs : '-----', ['−'], ['+', 'push', 'pull']]],
  levers: [['thrustL', 'thrust', 'REV', '0', 'less', 'more', 'CL', 'FLX/MCT', 'TOGA'], ['flapsL', 'flaps'], ['gearL', 'gearlever'], ['brakeL', 'spdbrk']], buttons: ['ap1', 'ap2', 'athr', 'appr'],
};
