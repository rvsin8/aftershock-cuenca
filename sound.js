import {sections,quakes,swings} from './roof-path.js'
import {sections as southDeck,quakes as southQuakes,swings as southBars,zips} from './south-path.js'

// Original procedural foley. Bake the layers once, then schedule only short
// buffer sources so the renderer, the game and retries share the same timing.
let bank,warming;
const rate = 24000;

// Keep this function self-contained. It runs in a temporary worker on
// startup and can also run synchronously during an offline film render.
function synthesize(rate) {
  const tau = 2 * Math.PI;
  let seed = 3765;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const range = (lo, hi) => lo + (hi - lo) * random();

  function clip(seconds, draw, loop = false, level = 1) {
    const n = Math.round(rate * seconds);
    const frames = n + (loop ? rate : 0);
    const signal = new Float32Array(frames);

    // 'decay' is the number of e-folds after the attack. Zero holds a tone.
    function envelope(start, length, attack, decay, release = .02) {
      const first = Math.round(start * rate);
      const count = Math.min(frames - first, Math.round(length * rate));
      const up = Math.max(1, attack * rate);
      const down = Math.max(1, release * rate);
      const damp = Math.exp(-decay / Math.max(1, count - up));
      return {first,count,up,down,damp};
    }
    function layer(fn, start, length, level, attack, decay, release) {
      const {first,count,up,down,damp}=envelope(start,length,attack,decay,release);
      for (let i=0;i<count;i++) {
        signal[first+i]+=fn(i/rate)*level*Math.min(1,i/up,(count-i)/down);
        if(i>up)level*=damp;
      }
    }
    // Integrate a linear pitch glide with two complex rotations. The
    // phase increment itself rotates by a constant angle each sample.
    // Avoid millions of transcendental evaluations during a cold start.
    function tone(t, d, hz, level, decay = 5, attack = .002, endHz = hz, release) {
      const {first,count,up,down,damp}=envelope(t,d,attack,decay,release);
      const delta=(endHz-hz)*tau/(d*rate*rate);
      const initial=hz*tau/rate+.5*delta;
      const c=Math.cos(delta),s=Math.sin(delta);
      let x=1,y=0,u=Math.cos(initial),v=Math.sin(initial);
      for(let i=0;i<count;i++){
        signal[first+i]+=y*level*Math.min(1,i/up,(count-i)/down);
        if(i>up)level*=damp;
        const next=x*v+y*u;
        x=x*u-y*v; y=next;
        if(delta){
          const step=v*c+u*s;
          u=u*c-v*s; v=step;
        }
      }
    }
    // Normalized band-pass noise. Preserve similar energy across bandwidths.
    function grit(t, d, hz, q, level, decay = 5, attack = .002, release) {
      const {first,count,up,down,damp}=envelope(t,d,attack,decay,release);
      const w = hz * tau / rate, alpha = Math.sin(w) / (2 * q);
      const b = Math.sqrt(3 * alpha / (1 + alpha));
      const a1 = 2 * Math.cos(w) / (1 + alpha), a2 = (alpha - 1) / (1 + alpha);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      let state = seed;
      for (let i = 0; i < count; ++i) {
        state = (Math.imul(state, 1664525) + 1013904223) | 0;
        const x = (state >>> 0) / 2147483648 - 1;
        const v = b * (x - x2) + a1 * y1 + a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = v;
        signal[first + i] += v * level * Math.min(1, i / up, (count - i) / down);
        if (i > up) level *= damp;
      }
      seed = state;
    }
    function impact(t, strength, hz = 90) {
      tone(t, .042, hz * 2, .17 * strength, 2.6, .001, hz * .65);
      tone(t + .008, .39, hz, .17 * strength, 5, .006, hz * .44);
      grit(t, .15, 850, .6, .072 * strength, 6, .001);
      grit(t + .006, .54, 130, 1.9, .091 * strength, 5, .002);
      grit(t + .013, .65, 65, 1.7, .072 * strength, 5, .012);
    }
    function fracture(t, strength) {
      grit(t, .3, 4700, .56, .084 * strength, 5, .001);
      grit(t + .035, .46, 1300, .8, .066 * strength, 4, .003);
      for (let i = 0; i < 27; ++i) {
        const s = t + .015 + random() ** 2 * .83;
        const a = range(.3, 1) * strength * (1 - (s - t));
        const f = range(1300, 5400);
        tone(s, .19, f, .028 * a, 6, .0006);
        tone(s, .077, f * 1.53, .019 * a, 5, .0007);
        grit(s, .046, f, 1.4, .036 * a, 6, .0004);
        tone(s + range(.048, .14), .12, f, .011 * a, 5, .0006);
      }
    }
    function rubble(t, duration, strength, pieces) {
      for (let i = 0; i < pieces; ++i) {
        const dt = range(0, duration);
        const s = t + dt, a = strength * range(.5, 1) * (1 - dt / duration * .72);
        const f = range(218, 1700);
        grit(s, .1, f, 2, .065 * a, 6, .0006);
        tone(s + .002, .07, f * .45, .055 * a);
        grit(s + .04, .065, f * 1.44, 1, .028 * a, 5, .001);
      }
    }
    function siren(t, d, amp) {
      const phase = s => 672 * tau * s + 209 * Math.sin(2.8 * s - 1.4);
      layer(s => Math.sin(phase(s)) + .35 * Math.sin(2 * phase(s)),
        t, d, amp, .27, .2, .46);
      layer(s => Math.sin(phase(s) * 1.004), t + .13, d, amp * .42, .24, .22, .48);
    }
    draw({tone, grit, impact, fracture, rubble, siren, layer});

    // Crossfade the ambient bed over one second for seamless, indefinite runs.
    if (loop) {
      for (let i = 0; i < rate; ++i) {
        const p = i * Math.PI / (2 * rate);
        signal[i] = signal[i] * Math.sin(p) + signal[n + i] * Math.cos(p);
      }
    }
    if (level !== 1) for (let i = 0; i < n; ++i) signal[i] *= level;
    return signal.subarray(0,n);
  }

  const intro = clip(2.76, ({tone, grit}) => {
    // Air in the nave, traffic in the square and a quiet sustained organ chord.
    grit(0, 2.18, 172, .86, .009, .25, .05, .42);
    grit(.07, 1.86, 738, .74, .003, .45, .27, .3);
    for (const hz of [97.99, 146.83, 196, 246.94, 293.66]) {
      tone(0, 2.21, hz, .011, .22, .23, hz, .54);
      tone(.03, 2.12, hz * 2.005, .0035, .37, .29, hz * 2.002, .53);
    }
    // Two tower bells. Hum, prime, tierce, quint and upper partials ring
    // with slightly detuned modes and delayed reflections from the vault.
    function bell(t, hz, strength) {
      grit(t, .15, 1220, .85, .037 * strength, 5, .002);
      grit(t, .27, 322, 1.65, .028 * strength, 4, .004);
      for (const [ratio, level, decay] of [
        [.5, .044, 2.1], [1, .058, 2.7], [1.198, .039, 3.3],
        [1.502, .019, 4], [2, .047, 4.5], [2.746, .023, 6.8],
        [3.01, .021, 8], [4.158, .016, 11], [5.446, .013, 15]
      ]) {
        const f = hz * ratio, a = level * strength;
        tone(t, 2.6, f, a, decay, .006, f, .37);
        tone(t + .011, 2.51, f + 1.78, a * .42, decay, .028, f + 1.78, .38);
        tone(t + .109, 2.49, f * .998, a * .39, decay * .72, .09, f, .4);
      }
    }
    bell(.062, 293.66, .94);
    bell(1.064, 220, .82);
    // Small paired calls drift in through the doors.
    for (const t of [.33, .55, 1.29]) {
      tone(t, .063, 2830, .013, .4, .028, 3710, .013);
      tone(t + .055, .097, 3630, .013, 1.6, .012, 2440, .028);
      tone(t + .163, .051, 2690, .009, 1.3, .014, 3120, .013);
    }
  });
  const quake = clip(4.28, ({tone, grit, impact, fracture, rubble, siren}) => {
    impact(0, 1.2);
    grit(0, 4.18, 49, 1.55, .067, .45, .03, .68);
    grit(0, 4.15, 119, 1, .04, .4, .06, .58);
    grit(.1, 1.6, 334, .8, .026, .7, .05, .31);
    tone(.044, 1.52, 57, .115, 2.8, .048, 27);
    tone(.11, .87, 640, .046);
    tone(.12, .56, 1315, .03);
    rubble(.12, 1.31, .76, 35);
    impact(.62, .56, 175);
    // The masonry starts to crack and glass breaks above the nave.
    grit(1.06, .85, 812, .67, .054, 2.7, .49);
    impact(1.55, 1.12, 74);
    fracture(1.62, .98);
    tone(1.55, 1.41, 60, .126, 3.9, .04, 31);
    grit(1.57, 1.85, 338, .7, .054, 2.9, .07);
    siren(1.65, 2.14, .015);
    impact(2.24, .67, 64);
    grit(2.31, .82, 1440, .72, .045, 4, .51);
    impact(2.83, .94, 114);
    rubble(2.87, 1.18, .87, 36);
    grit(2.93, 1.29, 446, 1.1, .035, 2.9, .08);
    impact(3.28, .48, 154);
  }, false, 1.14);
  const run = clip(12.4, ({tone, grit, rubble, siren}) => {
    // Wind over masonry, distant sirens and the continuing seismic rumble.
    grit(0, 13.4, 58, 1.36, .042, 0, .3, .3);
    grit(0, 13.4, 174, .7, .024, 0, .35, .26);
    grit(0, 13.4, 665, 1.1, .012, 0, .32, .3);
    for (const t of [.05, 3.6, 7.48, 10.12]) {
      grit(t, 2.6, 490, .9, .027, 2, .87, .5);
      grit(t, 2.1, 92, .64, .045, 2, 1, .62);
      rubble(t + .7, 1.8, .37, 14);
    }
    siren(3.8, 3.61, .011);
    siren(9.2, 2.24, .008);
    // Quiet, syncopated bass pulse under the footfalls.
    for (let i = 0; i < 20; ++i) {
      const t = .5 + i * .62, hz = i % 10 < 7 ? 48.999 : 51.913;
      tone(t, .55, hz, .077, 3.5, .045, hz);
      tone(t, .38, 2 * hz, .027, 3, .02);
      tone(t + .155, .25, hz * 1.5, .027, 4, .026);
    }
  }, true, .87);
  const step = clip(.31, ({tone, grit}) => {
    grit(0, .081, 710, .82, .044, 6, .0016);
    grit(.009, .13, 238, 1.1, .079, 4.4, .008);
    tone(.003, .14, 145, .125, 4.7, .004, 69);
    grit(.056, .12, 1353, .87, .028, 5.4, .006);
    grit(.068, .18, 110, 1.66, .047, 4.2, .005);
    grit(.128, .14, 3040, 1.1, .007, 3.7, .04);
  }, false, 1.2);
  const jump = clip(.92, ({grit, impact}) => {
    impact(0, .39, 155);
    grit(0, .28, 2130, 1.36, .03, 3, .038);
    grit(.06, .76, 288, .85, .073, 3, .17);
    grit(.16, .71, 729, .88, .04, 3, .15);
  }, false, 1.12);
  const land = clip(.79, ({impact, grit, rubble}) => {
    impact(0, .81, 121);
    impact(.081, .42, 163);
    grit(.04, .37, 432, 1.1, .037, 5, .025);
    rubble(.03, .47, .4, 11);
  });
  const grab = clip(.69, ({tone, grit, impact, rubble}) => {
    // Two palms meet the ledge, followed by grit dislodged under the fingers.
    for (const t of [0, .058]) {
      grit(t, .081, 1270, .87, .081, 5.3, .0009);
      tone(t, .075, 370, .1, 5.1, .001, 149);
      grit(t + .004, .113, 390, 1.3, .086, 4.9, .003);
    }
    impact(.064, .66, 136);
    grit(.103, .26, 2630, .9, .033, 3.2, .04);
    rubble(.13, .37, .43, 13);
  });
  const pull = clip(.81, ({tone, grit, impact}) => {
    // A short, breathy effort over the sound of sleeves dragging on masonry.
    grit(0, .43, 1550, .93, .032, 3.1, .071);
    grit(.015, .48, 480, 1.18, .054, 3.1, .065);
    for (const [i, level] of [[1, .117], [2, .062], [3, .036], [4, .048], [5, .027]]) {
      tone(.038, .29, 161 * i, level, 2.5, .062, 94 * i, .061);
    }
    grit(.103, .46, 773, 4.24, .045, 3, .055);
    grit(.143, .41, 1275, 3.54, .019, 2.7, .05);
    grit(.235, .5, 287, .97, .048, 2.9, .165);
    impact(.446, .32, 167);
  });
  const swing = clip(1.17, ({tone, grit, impact}) => {
    // Brief resonant clank, a loaded hinge, and wind at the bottom of the arc.
    impact(0, .47, 157);
    for (const [f, a] of [[236, .079], [583, .047], [1274, .03], [2405, .018]]) {
      tone(.009, .7, f, a, 5.6, .001, f * .992);
    }
    grit(.058, .53, 584, 8.7, .024, 3.9, .071);
    tone(.07, .34, 908, .021, 3.9, .05, 602);
    grit(.097, .99, 184, .91, .084, 3.7, .36);
    grit(.147, .89, 564, 1.08, .056, 3.4, .31);
    grit(.184, .73, 1584, .89, .032, 3.1, .27);
    grit(.693, .21, 2380, .86, .037, 4.5, .012);
  });
  const slide = clip(1.19, ({grit, impact, rubble}) => {
    impact(0, .51, 136);
    grit(.01, 1.12, 457, .84, .066, 1, .056, .28);
    grit(.03, 1.04, 2070, .91, .043, 1, .074, .26);
    grit(.016, 1, 96, .91, .06, 1.1, .08, .26);
    rubble(.09, .98, .46, 31);
    for (let i = 0; i < 18; ++i)
      grit(range(.04, .85), .14, range(300, 5000), 1.2, .029, 4, .006);
  });
  const crash = clip(2.22, ({grit, impact, fracture, rubble}) => {
    impact(0, .94, 96);
    grit(.03, 1.94, 86, 1.4, .06, 3.3, .21);
    fracture(.055, .69);
    rubble(.15, 1.55, .78, 30);
    impact(.36, .54, 180);
    impact(.74, .36, 137);
  });
  const fail = clip(2.36, ({tone, impact, grit}) => {
    impact(0, .99, 119);
    grit(.06, .98, 235, 1.7, .069, 4, .14);
    tone(.05, 1.93, 81, .14, 3, .07, 28);
    tone(.09, 2, 116, .084, 3.2, .08, 51);
    tone(.12, 2.1, 1781, .018, 3.8, .094, 1700);
  });
  const win = clip(3.65, ({tone, grit}) => {
    grit(0, 2.72, 418, .71, .024, 2, .23, .54);
    tone(.04, 2.9, 98, .087, 3.9, .075);
    tone(.39, 2.7, 146.83, .074, 4, .044);
    [392, 493.88, 587.33, 783.99].forEach((hz, i) => {
      const t = .06 + i * .14;
      tone(t, 2.94, hz, .08, 4.2, .019);
      tone(t + .01, 1.64, hz * 2.003, .025, 5, .011);
      tone(t, .74, hz * 3.006, .01, 5, .007);
      tone(t + .25, 2.7, hz * 1.005, .032, 4.7, .086);
    });
  });
  // Heel impact, tuned plank resonance, then the rattle of a loose washer.
  const plank=clip(.39,({tone,grit})=>{
    grit(0,.11,413,.82,.081,5,.0014);
    tone(.005,.14,149,.103,3.4,.003,96);
    for(const [f,vol] of [[171,.06],[268,.037],[322,.026],[1756,.013]]){
      tone(.013,.27,f,vol,4.8,.003);
    }
    grit(.06,.19,1836,3.12,.029,6,.012);
    tone(.08,.17,2918,.011,5.4,.002);
    tone(.139,.11,2730,.006,4,.003);
  });
  const marble=clip(.68,({grit,tone})=>{
    grit(0,.066,856,.9,.06,6,.0012);
    grit(.02,.19,188,1.2,.106,4.2,.007);
    tone(.003,.15,199,.126,5,.005,83);
    grit(.058,.12,2447,.64,.029,5.2,.008);
    // Early reflection underneath the central vault.
    grit(.105,.28,556,1.12,.028,4.7,.012);
    grit(.178,.43,362,1.18,.021,4.1,.027);
  });
  const timber=clip(1.86,({grit,tone,rubble,impact})=>{
    impact(0,.94,114);
    grit(.02,.72,139,1.34,.089,4.4,.06);
    grit(.07,.54,1341,.83,.088,3.2,.08);
    rubble(.18,1.18,.58,21);
    for(let j=0;j<11;j++){
      const t=.027+j*j*.006;
      tone(t,.074,random()*374+297,.051,3.7,.001,121);
      grit(t,.116,1520,2,.063,4.2,.0012);
    }
    impact(.5,.55,115);
    impact(.81,.32,150);
  });
  // Air driven down by staggered wingbeats. The rising whistle from a
  // primary feather sits just above the lower, broader sound of the flap.
  const scatter = clip(1.42,({grit,tone})=>{
    for(let bird=0;bird<3;bird++){
      let t=.076*bird
      const beat=range(.136,.161)
      for(let flap=0;flap<7;flap++){
        const g=(flap===0?.46:1)*Math.exp(-.31*flap)
        grit(t,.093,range(350,580),1.15,.035*g,2.9,.009)
        grit(t+.014,.064,range(1450,2570),.77,.029*g,2.4,.007)
        grit(t+.079,.059,range(640,1000),1.43,.016*g,3.3,.005)
        if(!bird)tone(t+.029,.041,755,.013*g,1.5,.01,1270)
        t+=beat+range(-.01,.01)
      }
    }
  })
  // Above the north aisle. Hold the tower in the distance and leave space
  // in the foreground for the opening melody and the first ground motion.
  const terrace=clip(3.04,({grit,tone})=>{
    grit(0,2.9,176,.87,.022,.32,.23,.39)
    grit(.08,2.92,677,1.6,.011,.27,.36,.42)
    grit(.12,2.77,3270,1.31,.0034,.41,.64,.51)
    for(const [f,a,d] of [[73.4,.017,2],[146.83,.027,2.9],[176,.014,3],
        [220,.013,4.1],[293.66,.019,4.4],[401.1,.013,5.9],[615,.008,7.6]]){
      tone(.307,2.63,f,a,d,.037,f*1.002,.41)
      tone(.409,2.52,f+1.43,a*.58,d,.113,f+1.33,.43)
    }
    for(const t of [.117,.346,.527,1.26]){
      tone(t,.057,2120,.006,.55,.026,3050,.017)
      tone(t+.051,.076,2960,.006,1.76,.019,1920,.029)
    }
  })
  // Wind over scaffolding. The music supplies the pulse on this route.
  const ridge=clip(9.81,({grit,rubble,siren})=>{
    for(const [f,q,a] of [[62,1.34,.032],[141,.81,.024],[476,1.07,.017],
        [967,1.2,.006],[2540,1.13,.0032]])grit(0,10.81,f,q,a,0,.3,.3)
    for(const t of [.31,2.84,6.71,8.92]){
      grit(t,2.15,range(290,590),1.8,.023,1.34,.77,.52)
      grit(t+.26,1.73,range(83,171),.81,.037,2,.75,.63)
      rubble(t+.53,1.52,.29,12)
    }
    siren(4.37,3.21,.0078)
  },true,.91)
  // Mortared clay tiles have a short hollow knock, then the fine scrape
  // of grit underfoot. The last bridge is planking on a resonant steel bed.
  const tile=clip(.37,({grit,tone})=>{
    grit(0,.086,1012,1.2,.063,6,.0011)
    tone(.003,.153,164,.117,4.4,.003,84)
    grit(.01,.17,255,1.7,.077,5,.008)
    for(const [f,a] of [[427,.061],[791,.036],[1897,.016],[2473,.013]]){
      tone(.006,.173,f,a,4.8,.0014)
      tone(.062,.112,f*1.033,a*.47,4.4,.0011)
    }
    grit(.059,.113,1830,1.04,.029,5.1,.005)
    grit(.094,.21,3710,1.3,.011,4,.028)
  })
  const metal=clip(.58,({grit,tone})=>{
    grit(0,.092,449,1.12,.087,5,.0012)
    tone(.004,.139,155,.103,3.6,.003,89)
    grit(.011,.24,180,2.04,.064,5,.01)
    for(const [f,a] of [[193,.047],[327,.037],[721,.021],[1149,.014],[2177,.009]]){
      tone(.006,.47,f,a,6,.002,f*.993)
      tone(.02,.39,f*1.018,a*.52,5,.003)
    }
    grit(.059,.19,1645,2.49,.029,5,.01)
    tone(.077,.103,2864,.012,4.2,.001)
    tone(.134,.082,2745,.007,5,.001)
  })
  // Accents match the animation clocks in roof-hazards and roof-bridges.
  // Copper ornament on sandstone. The tip bounces once above the debris.
  const pinnacle=clip(2.27,({tone,grit,impact,rubble})=>{
    impact(0,1,81)
    grit(.018,1.88,112,1.24,.066,3.7,.078)
    grit(.031,.55,871,.86,.076,3.2,.042)
    grit(.057,.77,3271,.93,.049,4.1,.074)
    for(const [f,a] of [[177,.054],[336,.034],[498,.042],[819,.033],[1327,.024],[2538,.017]]){
      tone(.019,1.71,f,a,6,.002,f*.993)
      tone(.064,1.22,f*1.017,a*.63,5.6,.007)
      tone(.31,.92,f*.997,a*.31,5,.008)
    }
    rubble(.067,1.86,.83,49)
    impact(.305,.43,149)
    impact(.613,.22,193)
  })
  // A latch snaps. Sleeves slide down the posts, strike the pins and rebound.
  const hoist=clip(1.83,({tone,grit,impact,rubble})=>{
    impact(0,.62,116)
    grit(.045,.42,940,1.38,.055,.38,.31,.023)
    tone(.06,.372,836,.024,.76,.16,439,.071)
    for(let j=0;j<9;j++){
      const t=.04+.404*Math.sqrt((j+.27)/9)
      grit(t,.093,2525,2.24,.024,4,.001)
      tone(t,.131,1286+j*17,.022,5,.0013)
    }
    impact(.463,.93,108)
    grit(.463,.23,1097,1.7,.074,5,.0016)
    for(const [f,a] of [[183,.074],[391,.072],[588,.047],[1217,.035],[1938,.023],[2974,.014]]){
      tone(.466,1.29,f,a,6.1,.001)
      tone(.471,1.18,f*1.012,a*.48,5.9,.002)
      tone(.613,.87,f*.986,a*.31,5,.002)
    }
    impact(.613,.39,149)
    rubble(.521,.85,.37,19)
  })
  // Two deck leaves tear loose in succession and catch their safety cables.
  const gap=clip(1.78,({tone,grit,impact,rubble})=>{
    impact(0,.67,93)
    for(const [t,span,f,strength] of [[.085,.548,548,.86],[.189,.571,427,.68]]){
      const hit=t+span
      grit(t,.148,2367,1.03,.087*strength,4,.0012)
      impact(t,.68*strength,159)
      grit(t+.026,span,271,1.38,.072*strength,.76,.344,.076)
      tone(t+.036,span-.06,f,.041*strength,1.03,.247,f*.52,.051)
      grit(t+.053,span-.06,f,7,.031*strength,.62,.152,.036)
      impact(hit,.84*strength,121)
      for(const [ratio,a] of [[.59,.068],[1.35,.044],[3.62,.027]]){
        tone(hit,.81,f*ratio,a*strength,5.5,.002,f*ratio*1.072)
      }
      rubble(t+.024,1.31,.51*strength,18)
    }
  })
  // A player who misses the first release window can still ride another
  // arc. After the initial grip, loop just the return and forward sweeps.
  const trapeze=clip(3.51,({tone,grit})=>{
    for(const [t,f] of [[1.17,532],[2.34,647]]){
      grit(t+.018,.45,f,6.8,.027,3,.052)
      tone(t+.047,.31,f*1.37,.014,3.8,.047,f*.88)
      grit(t+.068,1.03,193,.87,.074,1.37,.463,.387)
      grit(t+.109,.91,544,1.13,.042,1.52,.408,.397)
      grit(t+.167,.78,1570,1.32,.028,1.05,.352,.372)
    }
    grit(3.033,.21,2380,.86,.033,4.5,.012)
  })
  trapeze.set(swing)

  // A quieter high-frequency crosswind gives the terrace some width.
  // Keep low rumble and distant sirens centered in the fold-down.
  const ridgeRight=clip(9.81,({grit})=>{
    grit(0,10.81,362,.94,.009,0,.38,.36)
    grit(0,10.81,1036,1.22,.005,0,.39,.34)
    grit(0,10.81,2760,.83,.0022,0,.39,.35)
    for(const t of [.17,3.15,4.83,7.56])
      grit(t,1.84,572,1.49,.012,1.1,.71,.51)
  },true)
  for(let i=0;i<ridge.length;i++){
    const mid=ridge[i]*Math.SQRT1_2,side=ridgeRight[i]
    ridge[i]=mid+side
    ridgeRight[i]=mid-side
  }

  // A distant toll carries across the south parapet. Finches call from
  // the eaves until the first shock, followed by a clatter of loose slates.
  const parapet=clip(2.79,({tone,grit})=>{
    grit(0,2.56,117,1.21,.018,.35,.17,.39)
    grit(.037,2.52,609,.9,.011,.39,.49,.4)
    for(const [f,a,d] of [[82.4,.023,2],[164.82,.033,2.32],[197.4,.017,3.24],
        [247.17,.013,3.61],[330.34,.024,4.27],[448.8,.014,5.44],[674,.008,6.25]]){
      tone(.081,2.67,f,a,d,.023,f*.999,.41)
      tone(.159,2.59,f+.84,a*.54,d,.094,f+.73,.43)
    }
    for(const [t,f] of [[.24,2920],[.37,2970],[.58,2740],[1.17,3130],[1.31,2960]]){
      tone(t,.084,f,.006,.73,.021,f*1.28,.026)
      tone(t+.051,.067,f*1.27,.006,2.03,.017,f*.79,.024)
    }
    for(let j=0;j<12;j++){
      const t=range(1.79,2.41)
      grit(t,.13,1450,1.05,.025,5,.001)
      tone(t,.147,range(542,1307),.021,5,.0011)
    }
  })

  // The zip pulley loads with two palm strikes. Model the sheave's
  // rotation, wire lay and a higher resonant mode of its pressed side plate.
  // A short part at cruising speed can repeat during guided slow motion.
  const zip=clip(4.28,({tone,grit,impact,layer})=>{
    impact(.017,.51,157)
    for(const t of [.002,.059]){
      grit(t,.108,1824,1.2,.073,4.83,.001)
      tone(t,.083,341,.083,4,.002,187)
      grit(t+.009,.108,425,1.83,.063,4.2,.002)
    }
    for(const [f,a] of [[267,.066],[481,.055],[893,.04],[1773,.017],[3224,.012]]){
      tone(.013,.72,f,a,4.8,.001,f*.983)
      tone(.066,.38,f*1.021,a*.56,4.9,.001,f*1.005)
    }
    const wheel=t=>{
      const u=Math.min(2.34,t)
      return tau*(36*t+8*u*u+37.44*(t-u))
    }
    layer(t=>{
      const p=wheel(t),q=6.02*p+.31*Math.sin(p)
      const width=1+.14*Math.cos(p)+.18*Math.sin(17*t)
      return width*(Math.sin(q)+.58*Math.sin(2*q+.37*Math.sin(1.371*p))
        +.27*Math.sin(3.071*q+1.7*Math.sin(5.19*t)))
    },.044,4.21,.019,.33,0,.13)
    // Slight eccentricity and grit between the strands break up the
    // regular ticks as the load pulls the trolley onto the fast line.
    for(let t=.104;t<4.18;){
      const u=Math.min(1,t/2.34),freq=36+37.44*u
      const a=range(.72,1.15)*(.61+.39*u)
      tone(t,.022,1464+573*u,.024*a,3,.0008,1340+522*u,.004)
      grit(t,.025,1956+427*u,1.93,.023*a,4,.0006,.006)
      t+=range(.92,1.08)/freq
    }
    for(const [f,q,a,t] of [[139,.88,.041,.52],[347,.99,.03,1.19],
        [794,1.61,.022,1.69],[1430,8.34,.013,.23],[3300,1.83,.008,1.14]]){
      grit(.026,4.22,f,q,a,0,t,.16)
    }
    for(const t of [.206,.947,1.72,2.41,3.37]){
      grit(t,.83,range(143,277),1.13,.043,1.99,.34,.21)
      grit(t+.031,.75,range(590,940),1.02,.024,2.3,.31,.22)
    }
  })
  // The loop starts at 2.64 s. Blend its lead-in over the last 240 ms.
  for(let i=0;i<rate*.24;i++){
    const p=i*Math.PI/(2*rate*.24),j=zip.length-rate*.24+i
    zip[j]=zip[j]*Math.cos(p)+zip[2.4*rate+i]*Math.sin(p)
  }
  // A spring brake engages at the painted guide, then shoes drag on steel.
  const brake=clip(.94,({tone,grit,impact})=>{
    impact(.002,.48,172)
    for(const [f,a] of [[453,.064],[884,.042],[2014,.018]]){
      tone(.009,.38,f,a,5,.001)
      tone(.044,.35,f*1.008,.62*a,5,.002)
    }
    grit(.026,.71,1183,1.38,.046,2.41,.056,.18)
    grit(.041,.82,243,.94,.055,2.72,.16,.24)
    grit(.039,.38,2569,5,.02,2.46,.073,.18)
    tone(.044,.53,431,.03,2.62,.049,157)
    tone(.064,.324,1773,.021,2.71,.058,1293,.081)
    for(let i=0;i<11;i++){
      const t=.082+i*.023+i*i*.004
      tone(t,.086,range(650,770),.025,4.72,.001)
      grit(t,.052,range(1890,2850),1.52,.021,4.7,.001)
    }
  })
  // Airborne release has no shoe strike. The unloaded handle springs up
  // and rattles on its pin, then recedes under a rush of displaced air.
  const dismount=clip(.93,({tone,grit})=>{
    grit(0,.13,1034,1.07,.063,3,.01)
    grit(.014,.18,2276,1.23,.039,2.9,.018)
    for(const [f,a] of [[274,.046],[499,.041],[916,.034],[1781,.017]]){
      tone(.026,.48,f,a,4,.002,f*1.073)
      tone(.118,.41,f*1.021,.57*a,4,.002,f*1.126)
    }
    grit(.029,.88,171,.82,.072,3,.25,.19)
    grit(.033,.81,547,.89,.054,3,.21,.23)
    grit(.162,.59,1297,1.32,.029,2.72,.17,.14)
  })

  // South route impacts. The collapse delays below match the motion of
  // the visible load, independently of the player's own travel distance.
  const arch=clip(2.43,({tone,grit,impact,rubble})=>{
    impact(.001,.67,139)
    grit(.021,.56,418,1.27,.061,.62,.36,.092)
    grit(.032,.49,2204,1.08,.041,1.01,.21,.073)
    tone(.041,.478,149,.071,.84,.27,42)
    impact(.47,1.21,81)
    grit(.489,1.9,98,.77,.081,3.56,.14)
    grit(.495,1.46,482,.89,.051,3.12,.053)
    rubble(.021,.42,.71,17)
    rubble(.485,1.82,.87,44)
    impact(.685,.61,119)
    impact(.879,.32,164)
  })
  // Mortared tiles scrape together and fall in a fan. Each curved plate
  // knocks against the next with a slightly different resonant frequency.
  const roof=clip(1.94,({tone,grit,impact,rubble})=>{
    impact(.001,.65,119)
    grit(.034,.62,695,.76,.064,1.01,.31,.11)
    grit(.037,.69,2354,1.03,.031,1.12,.31,.14)
    impact(.54,.91,108)
    grit(.553,.98,129,1.28,.064,2.96,.07)
    rubble(.175,1.44,.62,25)
    for(let i=0;i<27;i++){
      const t=.478+random()**2*1.14,f=range(401,751),a=range(.47,1.11)*(1.28-t*.61)
      grit(t,.113,f*1.73,1.43,.059*a,4,.0013)
      for(const [ratio,amp] of [[1,.061],[1.736,.04],[3.824,.024]]){
        tone(t,.211,f*ratio,amp*a,5,.001)
        tone(t+.057,.142,f*ratio*1.053,amp*a*.42,5,.001)
      }
    }
  })
  // Market carts. Wheel and hub, the baskets tipping, then thin zinc
  // flower buckets rolling across the paving with stems brushing past.
  const flowers=clip(2.16,({tone,grit,impact})=>{
    impact(.002,.59,134)
    grit(.018,.411,289,1.1,.062,.78,.18,.09)
    tone(.033,.29,575,.036,1.06,.042,884)
    tone(.047,.31,1151,.017,1.39,.044,1778)
    grit(.142,.89,2247,.74,.039,2.84,.27,.29)
    impact(.43,.84,115)
    grit(.46,.51,587,1.17,.063,3.19,.049)
    for(const [t,f] of [[.423,363],[.538,432],[.771,325],[.912,496]]){
      for(const [i,ratio] of [1,1.417,2.569,3.731,6.326].entries()){
        const a=.063/(1+i*.69),hz=f*ratio
        tone(t,.84,hz,a,5.7,.001,hz*1.024)
        tone(t+.118,.63,hz*1.022,a*.47,5.9,.002)
        tone(t+.197,.46,hz*1.025,a*.27,6,.002)
      }
      grit(t,.36,f*1.77,1.04,.048,5,.004)
      grit(t+.131,.42,1569,1.23,.031,4,.049)
    }
    for(let i=0;i<14;i++)
      grit(range(.44,1.47),.34,range(765,3930),1.09,.018,4,.012)
  })
  // A pressurized main sheds its iron cap. Layer a wide spray over the
  // low pipe resonance. Short upward chirps carry the large drops.
  const water=clip(2.34,({tone,grit,impact})=>{
    impact(0,.82,168)
    for(const [f,a] of [[218,.074],[627,.052],[1158,.031],[2537,.016]]){
      tone(.001,.92,f,a,4.71,.001,f*.976)
      tone(.42,.54,f*1.01,.46*a,5.32,.002)
      tone(.582,.35,f,.27*a,5.47,.002)
    }
    for(const [f,q,a] of [[97,1.12,.054],[268,1.39,.047],[841,1.64,.036],
        [1733,1.34,.028],[3908,.76,.017],[6904,1.27,.006]]){
      grit(.041,2.14,f,q,a,3.14,.339,.58)
    }
    grit(.087,1.07,531,8.23,.023,3.23,.24,.17)
    impact(.422,.38,195)
    for(let j=0;j<92;j++){
      const t=range(.23,2.046),f=range(721,4179),a=range(.52,1)*(1.14-t*.41)
      tone(t,.064,f,.018*a,6.3,.0009,f*1.31,.011)
      grit(t,.069,f*1.22,1.53,.021*a,5.6,.0013,.013)
    }
  })
  // A lorry's suspension bottoms out. The side gate bucks and the stack
  // of metal cases shudders twice before the springs settle.
  const truck=clip(2.12,({tone,grit,impact})=>{
    impact(.002,.6,88)
    grit(.009,.46,414,1.93,.057,1.43,.16,.12)
    tone(.023,.31,229,.058,1.39,.051,108)
    for(const [t,a] of [[.3,1],[.567,.58],[.83,.31],[1.05,.14]]){
      impact(t,a,76)
      grit(t,.49,102,1.43,.064*a,4.32,.02)
      for(const [f,p] of [[98,.067],[155,.069],[246,.041],[476,.034],[1183,.021]]){
        tone(t+.013,1.03,f,p*a,4.78,.004,f*.979)
        tone(t+.057,.74,f*1.04,p*.63*a,5.46,.003)
      }
      for(let i=0;i<12;i++){
        const at=t+range(.015,.24),f=range(420,1700)
        tone(at,.136,f,.03*a,4.89,.0013)
        tone(at,.122,f*2.047,.018*a,5.1,.001)
        grit(at,.12,f*1.618,.033*a+.77,.034*a,5.9,.001)
      }
    }
  })
  // A loaded cloth roof tears free one eyelet at a time. The frame
  // lands later and leaves a short hollow ring beneath the falling fabric.
  const awning=clip(1.89,({tone,grit,impact})=>{
    impact(.002,.53,137)
    grit(.018,.79,219,.81,.059,1.6,.348,.179)
    grit(.027,.68,562,1.04,.054,1.38,.283,.164)
    for(let i=0;i<14;i++){
      const t=.036+.39*Math.sqrt((i+.43)/14)
      tone(t,.116,range(334,543),.047,4.72,.001,172)
      grit(t,.074,2837,1.28,.042,4,.001,.016)
    }
    impact(.6,.86,148)
    for(const [f,a] of [[219,.064],[463,.048],[796,.035],[1268,.029],[2784,.017]]){
      tone(.603,1.19,f,a,4.43,.001)
      tone(.623,.92,f*1.011,a*.48,5.32,.002)
      tone(.737,.81,f*.988,a*.62,5.51,.001)
    }
    grit(.614,.43,1371,.89,.057,4.32,.013)
    grit(.727,.77,665,.91,.039,3.66,.15)
  })
  return {intro,quake,run,step,jump,land,grab,pull,swing,slide,crash,win,fail,
    plank,marble,timber,scatter,terrace,ridge,ridgeRight,tile,metal,pinnacle,hoist,gap,trapeze,
    parapet,zip,brake,dismount,arch,roof,flowers,water,truck,awning}
}

// AudioBuffers can be shared across realtime and offline contexts.
function unpack(ctx,frames) {
  const result={};
  for(const [key,data] of Object.entries(frames)){
    if(key==='ridgeRight')continue;
    const buf=ctx.createBuffer(key==='ridge'?2:1,data.length,rate);
    buf.copyToChannel(data,0);
    if(key==='ridge')buf.copyToChannel(frames.ridgeRight,1);
    result[key]=buf;
  }
  return result;
}
export function prepareSound() {
  if (!bank && typeof OfflineAudioContext !== 'undefined')
    bank = unpack(new OfflineAudioContext(1,1,rate),synthesize(rate));
}

// Transfer the finished channels once. If a browser blocks blob workers,
// the first soundtrack can still bake the same clips on the calling thread.
export function warmSound() {
  if(bank||typeof OfflineAudioContext==='undefined')return;
  return warming??=new Promise(resolve=>{
    let url,worker;
    function finish(ok){
      worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      resolve(ok);
    }
    try{
      const body='const clips=('+synthesize.toString()+')('+rate+');'+
        'postMessage(clips,Object.values(clips).map(clip=>clip.buffer))';
      url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
      worker=new Worker(url,{name:'Cuenca foley'});
      worker.onmessage=e=>{
        try{bank??=unpack(new OfflineAudioContext(1,1,rate),e.data)}
        catch{return finish(false)}
        finish(true)
      };
      worker.onerror=e=>{e.preventDefault();finish(false)};
    }catch{finish(false)}
  });
}

// The cathedral uses distance through the nave. The two aerial routes
// use chainage along their decks, independent of camera/world coordinates.
function footfall(deck,distance) {
  if (deck) {
    const style=deck.find(([from,to])=>distance>=from&&distance<to)?.[3];
    return style&&style!=='stone'?style:'step';
  }
  if (distance>=25&&distance<64||distance>=150&&distance<=176) return 'plank';
  return distance<66?'marble':'step';
}

export function soundtrack(context,{roof=false,south=false,volume=1}={}) {
  bank ??= unpack(context,synthesize(rate));
  const deck=south?southDeck:roof?sections:null;
  const collapses=south?southQuakes:quakes;
  const bars=south?southBars:swings;
  const master=context.createGain();
  const limiter=context.createWaveShaper();
  limiter.curve=Float32Array.from({length:2049},(_,i)=>.93*Math.tanh((i-1024)/472));
  master.gain.value=volume;
  master.connect(limiter).connect(context.destination);

  // A run has one output gate, including its echoes. On resume a fresh
  // gate fades in while any retiring set of sources finishes fading out.
  function mix(resuming=false) {
    const gate=context.createGain();
    gate.connect(master);
    if(resuming){
      const t=context.currentTime;
      gate.gain.value=0;
      gate.gain.setValueAtTime(0,t);
      gate.gain.linearRampToValueAtTime(1,t+.014);
    }
    const sends=deck?[]:[-.66,.68].map((pan,i)=>{
      const delay=context.createDelay(.12);
      delay.delayTime.value=i?.076:.043;
      const echo=context.createGain();
      echo.gain.value=i?.115:.153;
      const panner=context.createStereoPanner();
      panner.pan.value=pan;
      delay.connect(echo).connect(panner).connect(gate);
      return delay;
    });
    return {gate,sends,voices:new Set(),born:context.currentTime};
  }
  let output=mix(),pending,bed,cable,count=0,foot=1,stopped=false,riding=false;
  function fade(gain,at,seconds) {
    const value=at>context.currentTime?1:gain.value;
    gain.cancelScheduledValues(at);
    gain.setValueAtTime(value,at);
    gain.linearRampToValueAtTime(0,at+seconds);
  }
  function release(at,seconds) {
    if(!output)return;
    if(at<=output.born){
      output.gate.gain.cancelScheduledValues(at);
      output.gate.gain.setValueAtTime(0,at);
    }else fade(output.gate.gain,at,seconds);
    for(const voice of output.voices)voice.source.stop(at+seconds+.005);
    output=null;
    bed=null;
    cable=null;
  }
  function play(spec,at,offset=0) {
    const {key,loop,speed,pan,volume,room}=spec;
    const {gate,sends,voices}=output;
    const source=context.createBufferSource();
    source.buffer=bank[key];
    source.loop=loop;
    source.playbackRate.value=speed;
    const gain=context.createGain();
    const panner=context.createStereoPanner();
    const voice={source,gain,spec,at,offset};
    if(key==='trapeze'||key==='zip'){
      source.loopStart=key==='zip'?2.64:bank.swing.duration;
      gain.gain.value=volume;
      cable=voice;
    }else if(loop){
      gain.gain.setValueAtTime(Math.min(1,offset/.23),at);
      if(offset<.23)gain.gain.linearRampToValueAtTime(1,at+.23-offset);
      bed=voice;
    }else gain.gain.value=volume;
    if(key==='scatter'&&offset<1.09*speed){
      panner.pan.setValueAtTime(pan*offset/(1.09*speed),at);
      panner.pan.linearRampToValueAtTime(pan,at+1.09-offset/speed);
    }else panner.pan.value=pan;
    source.connect(gain).connect(panner).connect(gate);
    if(room)for(const send of sends)gain.connect(send);
    voices.add(voice);
    source.onended=()=>{
      voices.delete(voice);
      source.disconnect();
      gain.disconnect();
      panner.disconnect();
    };
    source.start(at,offset);
  }
  function event(name,at=context.currentTime,side=0,distance=0) {
    if(stopped||pending||!Object.hasOwn(bank,name))return;
    at=Math.max(context.currentTime,at);
    const room=!deck&&distance<67;
    const loop=name==='run'||!!deck&&name==='swing'||south&&name==='zip';
    const end=name==='fail'||name==='win'||name==='run';
    if(bed&&end){
      fade(bed.gain.gain,at,.32);
      bed.source.stop(at+.325);
      bed=null;
    }
    if(cable&&(end||name==='jump'||name==='swing'||name==='zip'||name==='brake')){
      fade(cable.gain.gain,at,.094);
      cable.source.stop(at+.1);
      cable=null;
    }
    const dismount=riding&&name==='jump';
    if(end||dismount||name==='land'||name==='swing')riding=false;
    if(south&&name==='zip')riding=true;
    if(!volume&&!loop)return;
    const jitter=Math.sin(++count*42.3);
    let key=name,speed=1,pan=0;
    if(deck&&name==='intro')key=south?'parapet':'terrace';
    if(deck&&name==='run')key='ridge';
    if(name==='step'){
      key=footfall(deck,distance);
      foot*=-1;
      speed=1+.06*foot+.04*jitter;
      pan=.17*foot;
    }else if(name==='crash'){
      speed=1+.2*jitter;
      pan=side?.46*Math.sign(side)+.17*jitter:.51*jitter;
      if(deck){
        const hit=collapses.find(q=>Math.abs(q.s-distance)<.25);
        if(hit?.kind&&Object.hasOwn(bank,hit.kind)){
          key=south&&hit.kind==='pinnacle'?'arch':hit.kind;
          speed=1;
          if(south){
            // Steel takes 580 ms to fall. The timber halves take 900 ms.
            speed=key==='hoist'?.8:key==='gap'?.85:key==='arch'?1:1+.032*jitter;
            pan*=key==='arch'?.5:.72;
          }else if(key!=='pinnacle')pan*=.3;
        }else{
          const material=footfall(deck,hit?.site??distance);
          if(material==='plank'||material==='metal')key='timber';
        }
      }else{
        if(distance>68&&distance<135)key='timber';
        if([57,82,154].some(zone=>Math.abs(zone-distance)<.4))event('scatter',at+.58,-side,distance);
      }
    }else if(name==='scatter'){
      speed=1+.08*jitter;
      pan=.68*Math.sign(side);
    }else if(south&&name==='zip'){
      const line=zips.find(z=>Math.abs(z.s-distance)<1.5);
      if(line)speed=2.72/line.brake;
      pan=.074*jitter;
    }else if(south&&name==='brake'){
      pan=.117*jitter;
    }else if(dismount){
      key='dismount';
      speed=1+.043*jitter;
      pan=.142*jitter;
    }else if(['slide','jump','land','grab','pull','swing'].includes(name)){
      speed=1+.08*jitter;
      pan=.16*jitter;
      if(deck&&name==='swing'){
        key='trapeze';
        const bar=bars.find(b=>Math.abs(b.s-distance)<1.25);
        if(bar)speed=bank.swing.duration/bar.duration;
      }
      if(deck&&name==='land'){
        const surface=footfall(deck,distance);
        if(surface!=='step')play({key:surface,loop:false,speed:speed*.96,pan:-pan,volume:.55,room},at+.014);
      }
    }
    play({key,loop,speed,pan,volume:1,room},at);
  }
  function pause(value) {
    if(stopped||value===!!pending)return;
    const t=context.currentTime;
    if(value){
      pending=[];
      for(const voice of output.voices){
        const {source,spec,at,offset}=voice;
        if(spec.loop&&voice!==bed&&voice!==cable)continue;
        let sample=offset+Math.max(0,t-at)*spec.speed;
        if(spec.loop&&sample>=source.buffer.duration){
          const start=source.loopStart;
          sample=start+(sample-start)%(source.buffer.duration-start);
        }
        if(sample<source.buffer.duration)pending.push({spec,delay:Math.max(0,at-t),sample});
      }
      release(t,.014);
    }else{
      output=mix(true);
      for(const {spec,delay,sample} of pending)play(spec,t+delay,sample);
      pending=null;
    }
  }
  function stop(at=context.currentTime) {
    if(stopped)return;
    stopped=true;
    pending=null;
    release(at,.055);
  }
  function level(value) {
    if(stopped||value===volume)return;
    volume=value;
    if(output?.voices.size)master.gain.setTargetAtTime(value,context.currentTime,.012);
    else{
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(value,context.currentTime);
    }
  }
  function mute(value){level(value?0:1)}
  return {event,stop,pause,mute,level};
}
