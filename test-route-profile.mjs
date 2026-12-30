import assert from 'node:assert/strict';
import fs from 'node:fs';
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

// Check the integration contract, not the entire historical content hash.
// Other approved screen/style edits must not invalidate this behavioral check.
const screen=fs.readFileSync('screens.js','utf8');
assert.match(screen,/import\s*\{profileMarkup\}\s*from ['"]\.\/route-profile\.js['"]/);
assert.equal((screen.match(/id="routeProfile"/g)||[]).length,1);
assert.match(screen,/\$\('routeProfile'\)\.innerHTML\s*=\s*profileMarkup\(c,p\.lang\)/);
const css=fs.readFileSync('panels.css','utf8');
assert.match(css,/\.route-profile-caption\s*\{/);
assert.match(css,/@media\s*\([^}]+\)\s*\{\s*\.route-story\s+\.route-profile\s*\{\s*display:none/);
