// Everything the page needs to know about the E190.
import * as P from './plane.js';
import * as N from './panel.js';
import * as H from './hands.js';
import * as G from './guide.js';
import * as ears from './ears.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
import { RANGES } from './screens.js';
import { KEYS, key } from './fms.js';
import { TASKS } from './solo.js';
const pad = v => String(Math.round(v)).padStart(3, '0');
export default {
  id: 'e190', name: 'Embraer 190', P, N, RANGES, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS, key, map: 'MAP', start: 'cruise',
  knobs: [['spd', 'spdsel', a => { const t = P.targetSpeed(a); return t.m ? '.' + Math.round(t.m * 100) : pad(t.kt); }, ['−10'], ['+10', 'src']], ['hdg', 'hdgsel', a => pad(a.gp.hdg), ['−10'], ['+10']], ['alt', 'altsel', a => a.gp.alt, ['−1000'], ['+1000']], ['vs', 'vswheel', a => a.vert === 'VS' ? a.gp.vs : '', ['−5'], ['+5']]],
  levers: [['thrustL', 'thrust', 'REV', 'IDLE', 'less', 'more', 'push', 'toga'], ['trimL', 'trimsw'], ['flapsL', 'flaps'], ['gearL', 'gearlever'], ['brakeL', 'speedbrake']], buttons: ['ap', 'apdisc', 'atbtn', 'flch', 'vnavbtn', 'hdgbtn', 'navbtn', 'altbtn', 'appbtn'],
};
