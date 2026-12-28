// Everything the page needs to know about the A-29.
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
import * as JOBS from './missions.js';
export default {
  JOBS,
  id: 'a29', name: 'A-29 Super Tucano', P, N, RANGES, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS: [], key: () => {}, map: '', start: 'cruise',
  knobs: [['hdg', 'hdgbug', a => pad(a.hdgBug), ['−10'], ['+10']], ['crsL', 'crs', a => pad(a.crs), ['−10'], ['+10']], ['wpL', 'wypt', a => a.route[a.wp].id, ['prev'], ['next']], ['jokerL', 'joker', a => a.joker, ['−50'], ['+50']]],
  levers: [['thrustL', 'thrust', 'CUT OFF', 'ST', 'IDLE', 'less', 'more', 'MAX', 'rev'], ['trimL', 'trimsw'], ['flapsL', 'flaps'], ['gearL', 'gearlever'], ['brakeL', 'spdbrk']], buttons: ['ap1', 'rp', 'apHDG', 'apALT', 'apNAV', 'apAPR', 'apGS'],
};
