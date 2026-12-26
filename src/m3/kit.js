// Everything the page needs to know about the Mirage III.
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
  id: 'm3', name: 'Mirage III', P, N, RANGES, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS: [], key: () => {}, map: '', start: 'cruise',
  knobs: [['hdg', 'hdgbug', a => pad(a.hdgBug), ['−10'], ['+10']], ['crsL', 'crs', a => pad(a.crs), ['−10'], ['+10']], ['bugL', 'bug', a => a.bug, ['−5'], ['+5']]],
  levers: [['thrustL', 'thrust', 'RALENTI', 'less', 'more', 'PLEIN GAZ', 'twist', 'PC MAXI'], ['trimL', 'trimsw'], ['gearL', 'gearlever'], ['brakeL', 'spdbrk']], buttons: ['chute', 'master', 'park', 'relight', 'dampP', 'dampY'],
};
