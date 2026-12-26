// Everything the page needs to know about the F-14A.
import * as P from './plane.js';
import * as N from './panel.js';
import * as H from './hands.js';
import * as G from './guide.js';
import { TASKS } from './solo.js';
import * as ears from './ears.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
import { RANGES } from './screens.js';
const pad = v => String(Math.round(v)).padStart(3, '0');
export default {
  id: 'f14', name: 'F-14A Tomcat', P, N, RANGES, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS: [], key: () => {}, map: '', start: 'cruise',
  knobs: [['crsL', 'crs', a => pad(a.crs), ['−10'], ['+10']], ['hdg', 'hdgbug', a => pad(a.hdgBug), ['−10'], ['+10']], ['bugL', 'airspeed', a => a.bug, ['−10'], ['+10']], ['bingoL', 'bingo', a => a.bingo, ['−1000'], ['+1000']]],
  levers: [['thrustL', 'thrust', 'IDLE', 'less', 'more', 'MIL', 'MAX'], ['trimL', 'trimsw'], ['flapsL', 'flaps'], ['gearL', 'gearlever'], ['hookL', 'hook'], ['brakeL', 'spdbrk'], ['sweepL', 'sweepsw', 'AUTO', 'BOMB', 'aft4', 'fwd4']], buttons: ['ap', 'apalt', 'apref', 'paddle', 'dlc', 'shooter'],
};
