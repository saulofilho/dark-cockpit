// Everything the page needs to know about the 737.
import * as P from './plane.js';
import * as N from './panel.js';
import * as H from './hands.js';
import * as G from './guide.js';
import * as ears from './ears.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
import { RANGES } from './screens.js';
import { KEYS, key } from './fmc.js';
import { TASKS } from './solo.js';
const pad = v => String(Math.round(v)).padStart(3, '0');
export default {
  id: 'b738', name: 'Boeing 737-800', P, N, RANGES, H, G, ears, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS, key, map: 'MAP', start: 'cruise',
  knobs: [['spd', 'mcpspd', a => a.mcp.blank ? '' : (a.mcp.mach ? '.' : '') + a.mcp.spd, ['−10'], ['+10', 'C/O']], ['hdg', 'mcphdg', a => pad(a.mcp.hdg), ['−10'], ['+10']], ['alt', 'mcpalt', a => a.mcp.alt, ['−1000'], ['+1000']], ['vs', 'mcpvs', a => a.mcp.vsOpen ? a.mcp.vs : '', ['−5'], ['+5']]],
  levers: [['thrustL', 'thrust', 'REV', 'IDLE', 'less', 'more', '40% N1', 'TO/GA'], ['trimL', 'trimsw'], ['flapsL', 'flaps'], ['gearL', 'gearlever'], ['brakeL', 'speedbrake']], buttons: ['cmda', 'cmdb', 'disengage', 'atarm', 'lvlchg', 'vnav', 'hdgsel', 'lnav', 'app'],
};
