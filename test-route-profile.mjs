import assert from 'node:assert/strict';
import fs from 'node:fs';import crypto from 'node:crypto';
import * as cathedral from './path.js';
import * as rooftops from './roof-path.js';
import * as flowers from './south-path.js';
import {surfaceProfile,profileMarkup} from './route-profile.js';
const courses=[cathedral,rooftops,flowers],paths=[];
for(const c of courses){const p=surfaceProfile(c);assert.equal(p.points.length,97);assert.equal(p.points[0].distance,0);assert.equal(p.points.at(-1).distance,c.length);for(const v of p.points){assert.equal(v.height,c.ground(v.distance));assert.equal(v.y,34-v.height);assert(v.y>=4&&v.y<=34)}const en=profileMarkup(c),es=profileMarkup(c,'es');assert(en.includes('not a real terrain survey'));assert(es.includes('no un mapa de terreno real'));assert(!/<(?:script|foreignObject|image)/i.test(en));paths.push(en);}
assert.equal(new Set(paths).size,3);assert(surfaceProfile(cathedral).max<surfaceProfile(rooftops).max);assert(surfaceProfile(flowers).max>20);
assert.throws(()=>surfaceProfile({length:10,ground:()=>31}),RangeError);
assert.throws(()=>surfaceProfile({length:0,ground:()=>1}),TypeError);
console.log('Route profiles PASS: three distinct original route surface silhouettes, exact simulator samples, common scale and bilingual non-survey labels.');

// Reversing exactly three presentation additions recovers the entire prior screen source.
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
let screen=fs.readFileSync('screens.js','utf8');
for(const added of ["\nimport {profileMarkup} from './route-profile.js'","\n   $('routeProfile').innerHTML=profileMarkup(c,p.lang)+span(loc('Game height','Altura del juego'),'route-profile-caption')",'<div id="routeProfile" class="route-profile"></div>']){assert.equal(screen.split(added).length,2);screen=screen.replace(added,'');}
assert.equal(sha(screen),'751b5db55fcc2b78e8e56513a5b2b3cd2056ae48076d536dd035c2a4e514e516');
const css=fs.readFileSync('panels.css','utf8'),mark='\n/* Actual game-relative surface silhouette.';assert.equal(css.split(mark).length,2);assert.equal(sha(css.split(mark)[0]),'aba9eb2047c17d7c691fb7ee1f19c86d6b23d6ce85c61af31da69e56ff38441a');
