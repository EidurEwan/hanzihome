/* List the generated word recordings in site/data/audio.js, as `g`: the HSK words with no
 * speaker's recording, said by Kokoro v1.1-zh's voice zf_017 (Apache 2.0) from the site's own
 * pinyin, one mp3 each in site/audio/g/. Study.js's Sound.recorded plays a speaker's
 * recording first, then one of these, then the word's syllables one after another.
 *
 *   node build/export_genaudio.js
 */

'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'site', 'data'), G = path.join(__dirname, '..', 'site', 'audio', 'g');
global.HZ = {};
require(path.join(D, 'audio.js'));

// (all of them, a speaker's words too: Settings' "The generated voice" plays these first)
const have = new Set(HZ.audio.w.split('|'));
const g = (fs.existsSync(G) ? fs.readdirSync(G).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)) : []).sort();
HZ.audio.g = g.join('|');
// (the syllables, in the voice too: site/audio/gs/ma1.mp3, as site/audio/s/ has them)
const GS = path.join(__dirname, '..', 'site', 'audio', 'gs');
HZ.audio.gs = (fs.existsSync(GS) ? fs.readdirSync(GS).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)) : []).sort().join('|');
fs.writeFileSync(path.join(D, 'audio.js'), `HZ.audio=${JSON.stringify(HZ.audio)};\n`);
console.log(`site/data/audio.js: ${g.length} generated words listed (${g.filter(w => have.has(w)).length} a speaker has too)`);
