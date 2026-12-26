// Everything the page needs to know about the back seat of the F-14A.
import * as P from './plane.js';
import * as N from './panel.js';
import * as H from './hands.js';
import * as G from './guide.js';
import { TASKS } from './solo.js';
import * as ears from './ears.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
const sg = v => (v > 0 ? '+' : '') + Math.round(v) + '°';
export default {
  id: 'rio', name: 'F-14A RIO', P, N, RANGES: P.R.TIDS, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS: [], key: () => {}, map: '', start: 'cruise',
  knobs: [['azL', 'azc', a => sg(a.rdr.azc), ['−5'], ['+5']], ['elL', 'elc', a => sg(a.rdr.elc), ['−1'], ['+1']]],
  levers: [['mapL', 'trng'], ['wcsL', 'wcs'], ['destL', 'dest']], buttons: ['hTID', 'hRDR', 'half', 'full', 'chal', 'join', 'follow', 'boat'],
};
