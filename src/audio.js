// Chiptune merengue (tambora, güira, bass, accordion) and sound effects, all WebAudio.

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let mix={musicLevel:1,sfxLevel:1};
let speaking=false;
const musicGain=()=>musicOn?mix.musicLevel*(speaking?.23:.55):0;
export function duckMusic(on){
  if(on===speaking)return;
  speaking=on;
  if(musicBus)musicBus.gain.setTargetAtTime(musicGain(),ctx.currentTime,on?.045:.22);
}
export function mixAudio(s){
  mix={musicLevel:s.musicLevel,sfxLevel:s.sfxLevel};
  if(!musicBus)return;
  musicBus.gain.setTargetAtTime(musicGain(),ctx.currentTime,.04);
  sfxBus.gain.setTargetAtTime(.9*mix.sfxLevel,ctx.currentTime,.04);
}
let noiseBuf = null;
let musicOn = loadPref();
let current = null; // song key
let schedTimer = null;
let nextTime = 0;
let step = 0;

function loadPref() {
  try {
    return localStorage.getItem('culebra.music') !== 'off';
  } catch {
    return true;
  }
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = musicGain();
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9*mix.sfxLevel;
    sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (current && !schedTimer) startScheduler();
}

export function isMusicOn() {
  return musicOn;
}

export function toggleMusic() {
  musicOn = !musicOn;
  try {
    localStorage.setItem('culebra.music', musicOn ? 'on' : 'off');
  } catch {
    /* private mode: preference just isn't remembered */
  }
  if (musicBus) musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.05);
  return musicOn;
}

// ---------- voices ----------
function tone(freq, dur, { type = 'square', vol = 0.08, slide = null, at = null, bus = sfxBus } = {}) {
  if (!ctx) return;
  const t0 = at ?? ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(bus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.05, freq = 6000, q = 1, type = 'highpass', at = null, bus = sfxBus } = {}) {
  if (!ctx) return;
  const t0 = at ?? ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(bus);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const sfx = {
  hatCast:()=>{noise(.25,{type:'bandpass',freq:2200,vol:.19});tone(780,.22,{type:'sine',slide:230,vol:.105});},
  hatTurn:()=>[460,680].forEach((f,i)=>tone(f,.14,{type:'triangle',slide:f*1.28,vol:.11,at:ctx&&ctx.currentTime+.09*i})),
  guardStomp:()=>{tone(138,.28,{type:'sine',slide:42,vol:.29});noise(.24,{type:'lowpass',freq:1100,vol:.32});},
  paper:()=>noise(.16,{type:'bandpass',freq:3800,vol:.18}),
  warning:()=>[180,265,360].forEach((f,i)=>tone(f,.21,{type:'triangle',slide:f*1.18,vol:.18,at:ctx&&ctx.currentTime+i*.13})),
  thunder:()=>{noise(.66,{freq:420,type:'lowpass',vol:.34});tone(125,.48,{type:'sine',slide:38,vol:.27});},
  dash: () => { noise(.15,{freq:2800,vol:.09}); tone(430,.13,{type:'triangle',slide:115}); },
  launch:()=>{noise(.22,{type:'bandpass',freq:1300,vol:.1});tone(300,.2,{type:'triangle',vol:.09,slide:820});},
  sprint:()=>{noise(.2,{type:'bandpass',freq:1700,vol:.07});tone(470,.15,{type:'triangle',vol:.065,slide:940});},
  chargeHalf:()=>tone(330,.12,{type:'triangle',vol:.09,slide:560}),
  charge:()=>[660,990].forEach((f,i)=>tone(f,.16,{type:'triangle',vol:.15,at:ctx&&ctx.currentTime+i*.07})),
  impact:()=>tone(295,.065,{type:'square',vol:.055,slide:121}),
  critical:()=>{noise(.1,{freq:1250,vol:.09});tone(172,.18,{type:'triangle',slide:49,vol:.22});},
  reflect:()=>[494,740,988].forEach((f,i)=>tone(f,.13,{type:'sine',vol:.16,at:ctx&&ctx.currentTime+i*.045})),
  blast: full => {
    tone(full ? 920 : 620, .32, { type:'sawtooth', slide:90, vol:.075 });
    noise(.24, { freq:2100, vol:.12 });
  },
  beat: key => key === 'left'
    ? tone(155, .22, {type:'sine', vol:.34, slide:65})
    : noise(.18, {vol:.19, freq:6500}),
  jump: () => tone(300, 0.14, { vol: 0.06, slide: 720 }),
  throw: () => noise(0.06, { vol: 0.05, freq: 2500, type: 'bandpass', q: 2 }),
  coco: () => tone(180, 0.12, { type: 'triangle', vol: 0.1, slide: 90 }),
  coin: () => {
    tone(988, 0.06, { vol: 0.045 });
    tone(1319, 0.12, { vol: 0.045, at: ctx && ctx.currentTime + 0.06 });
  },
  heal: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.08, at: ctx && ctx.currentTime + i * 0.06 })),
  power: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.08, { vol: 0.05, at: ctx && ctx.currentTime + i * 0.045 })),
  oneUp: () => [659, 784, 1318, 1046, 1175, 1568].forEach((f, i) => tone(f, 0.1, { vol: 0.05, at: ctx && ctx.currentTime + i * 0.08 })),
  checkpoint: () => [523, 784, 1046].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.09, at: ctx && ctx.currentTime + i * 0.09 })),
  stomp: () => {
    tone(260, 0.1, { vol: 0.08, slide: 120 });
    noise(0.08, { vol: 0.06, freq: 800, type: 'lowpass' });
  },
  tick: () => tone(900, 0.04, { vol: 0.04, slide: 600 }),
  hit: () => {
    tone(180, 0.28, { type: 'sawtooth', vol: 0.08, slide: 60 });
    noise(0.15, { vol: 0.06, freq: 1200, type: 'lowpass' });
  },
  kill: () => {
    tone(700, 0.12, { vol: 0.06, slide: 180 });
    noise(0.1, { vol: 0.04, freq: 3000 });
  },
  die: () => [523, 494, 466, 440, 392, 330, 262].forEach((f, i) => tone(f, 0.14, { vol: 0.07, at: ctx && ctx.currentTime + i * 0.1 })),
  clear: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, { vol: 0.06, at: ctx && ctx.currentTime + i * 0.11 })),
  lob: () => tone(400, 0.18, { type: 'triangle', vol: 0.05, slide: 200 }),
  bubble: () => [600, 800, 1000].forEach((f, i) => tone(f, 0.06, { type: 'sine', vol: 0.07, at: ctx && ctx.currentTime + i * 0.05 })),
  spit: () => noise(0.2, { vol: 0.08, freq: 1800, type: 'bandpass', q: 3 }),
  slam: () => {
    tone(90, 0.35, { type: 'triangle', vol: 0.18, slide: 40 });
    noise(0.25, { vol: 0.1, freq: 400, type: 'lowpass' });
  },
  honk: () => {
    tone(392, 0.32, { type: 'sawtooth', vol: 0.05 });
    tone(494, 0.32, { type: 'sawtooth', vol: 0.05 });
  },
  horn: () => {
    tone(110, 0.9, { type: 'sawtooth', vol: 0.09 });
    tone(138, 0.9, { type: 'sawtooth', vol: 0.07 });
  },
  bark: () => {
    tone(520, 0.07, { type: 'square', vol: 0.06, slide: 300 });
    tone(480, 0.08, { type: 'square', vol: 0.05, slide: 260, at: ctx && ctx.currentTime + 0.12 });
  },
  platano: () => [523, 659, 784, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.09, { vol: 0.06, at: ctx && ctx.currentTime + i * 0.06 })),
  friend: () => [659, 880, 1046].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.08, at: ctx && ctx.currentTime + i * 0.08 })),
  bossHit: () => tone(220, 0.06, { vol: 0.06, slide: 160 }),
  pop: () => noise(0.12, { vol: 0.07, freq: 900, type: 'lowpass' }),
  bossDie: () => [196, 165, 131, 98, 65].forEach((f, i) => tone(f, 0.3, { type: 'sawtooth', vol: 0.08, at: ctx && ctx.currentTime + i * 0.18 })),
  pause: () => tone(660, 0.08, { vol: 0.05 }),
  select: () => tone(880, 0.08, { vol: 0.05, slide: 1320 }),
  lash: () => { noise(0.05, { vol: 0.26, freq: 3200, type: 'highpass' }); noise(0.16, { vol: 0.08, freq: 1400, type: 'bandpass', q: 2 }); tone(2400, 0.04, { type: 'square', vol: 0.04, slide: 900 }); },
  swing: () => noise(0.12, { vol: 0.09, freq: 1700, type: 'bandpass', q: 1.4 }),
  gunshot: () => { noise(0.18, { vol: 0.2, freq: 900, type: 'lowpass' }); tone(140, 0.12, { type: 'square', vol: 0.07, slide: 50 }); },
  bowshot: () => tone(220, 0.14, { type: 'triangle', vol: 0.09, slide: 520 }),
  rocket: () => { noise(0.4, { vol: 0.12, freq: 700, type: 'bandpass', q: 0.8 }); tone(90, 0.35, { type: 'sawtooth', vol: 0.06, slide: 220 }); },
  boom: () => { noise(0.6, { vol: 0.32, freq: 500, type: 'lowpass' }); tone(70, 0.5, { type: 'sine', vol: 0.3, slide: 30 }); },
  clang: () => { tone(1250, 0.2, { type: 'square', vol: 0.05, slide: 900 }); tone(1870, 0.16, { type: 'triangle', vol: 0.05 }); },
  flash: () => { tone(1800, 0.25, { type: 'sine', vol: 0.06, slide: 600 }); noise(0.2, { vol: 0.05, freq: 5000 }); },
  clink: () => tone(1500, 0.05, { type: 'triangle', vol: 0.04, slide: 1100 }),
};

// ---------- music ----------
// Songs are chord progressions (root midi + quality) with an accordion figure pattern.
// One bar = 16 sixteenth steps. Merengue feel: bass on 1 and the "and" of 2, güira 8ths.
const MAJ = [0, 4, 7, 12, 16];
const DOM7 = [0, 4, 7, 10, 12];
const MIN = [0, 3, 7, 12, 15];

const SONGS = {
  roots:{bpm:92,island:true,chords:[[57,MIN],[60,MAJ],[55,MAJ],[52,MIN]],
    figure:[0,-1,-1,2,-1,-1,3,-1,-1,-1,1,-1,0,-1,-1,-1]},
  surge:{bpm:128,island:true,chords:[[50,MIN],[48,MAJ],[50,MIN],[45,MIN]],
    figure:[0,-1,2,3,-1,4,2,-1,0,2,-1,3,2,-1,1,-1]},
  sea: {
    bpm: 132,
    chords: [[60, MAJ], [67, DOM7], [67, DOM7], [60, MAJ], [65, MAJ], [60, MAJ], [67, DOM7], [60, MAJ]],
    figure: [4, 3, 2, 3, 4, -1, 2, 1, 2, 3, 4, 3, 2, -1, 0, 1],
  },
  city: {
    bpm: 140,
    chords: [[62, MAJ], [62, MAJ], [69, DOM7], [69, DOM7], [67, MAJ], [62, MAJ], [69, DOM7], [62, MAJ]],
    figure: [0, 2, 4, 2, 3, 2, 1, -1, 0, 1, 2, 4, 3, 1, 2, -1],
  },
  hills: {
    bpm: 128,
    chords: [[57, MIN], [57, MIN], [64, DOM7], [64, DOM7], [62, MIN], [57, MIN], [64, DOM7], [57, MIN]],
    figure: [2, -1, 3, 4, 3, 2, -1, 1, 2, 3, 2, 1, 0, -1, 1, 2],
  },
  tempest: {
    bpm: 148,
    chords:[[50,MIN],[57,DOM7],[50,MIN],[48,MAJ],[53,MAJ],[55,MIN],[50,MIN],[57,DOM7]],
    figure:[0,-1,2,1,3,-1,4,3,2,-1,1,2,0,1,2,-1],
  },
  assembly: {
    bpm: 144,
    chords:[[55,MIN],[51,MAJ],[53,MAJ],[50,DOM7],[55,MIN],[58,MAJ],[53,MAJ],[50,DOM7]],
    figure:[4,-1,4,3,2,1,-1,0,2,3,-1,2,1,2,3,-1],
  },
  boss: {
    bpm: 156,
    chords: [[52, MIN], [52, MIN], [48, MAJ], [50, DOM7], [52, MIN], [55, MAJ], [57, MIN], [59, DOM7]],
    figure: [0, 2, 0, 3, 0, 2, 4, 3, 0, 2, 0, 3, 4, 3, 2, 1],
  },
  title: {
    bpm: 120,
    chords: [[60, MAJ], [65, MAJ], [67, DOM7], [60, MAJ]],
    figure: [2, -1, -1, 3, -1, -1, 4, -1, 3, -1, 2, -1, 1, -1, -1, -1],
  },
};

const TAMBORA = { 0: 'low', 4: 'slap', 7: 'low', 8: 'low', 12: 'slap', 14: 'roll', 15: 'roll' };
const GUIRA = [1, 0, 0.5, 0.6, 1, 0, 0.5, 0.6, 1, 0, 0.5, 0.6, 1, 0, 0.5, 0.6];

export function playSong(key) {
  if (current === key) return;
  current = key;
  step = 0;
  if (ctx) {
    nextTime = ctx.currentTime + 0.05;
    startScheduler();
  }
}

export function stopSong() {
  current = null;
  if (schedTimer) clearInterval(schedTimer);
  schedTimer = null;
}

function startScheduler() {
  if (schedTimer) clearInterval(schedTimer);
  nextTime = Math.max(nextTime, ctx.currentTime + 0.05);
  schedTimer = setInterval(schedule, 25);
}

function schedule() {
  if (!ctx || !current) return;
  const song = SONGS[current];
  const stepDur = 60 / song.bpm / 4;
  while (nextTime < ctx.currentTime + 0.12) {
    playStep(song, step, nextTime, stepDur);
    nextTime += stepDur;
    step++;
  }
}

function playStep(song, s, at, stepDur) {
  const bus = musicBus;
  const i = s % 16;
  const bar = Math.floor(s / 16) % song.chords.length;
  const [root, quality] = song.chords[bar];

  if(song.island) {
    const fast=song===SONGS.surge;
    if(i%4===0 || i===11)tone(140,.19,{bus,at,slide:58,vol:.16,type:'sine'});
    if(i%4===2 || (fast && i%2===1))noise(.07,{bus,at,freq:4600,vol:.05,q:.8,type:'bandpass'});
    const note=song.figure[(i+(bar%2)*4)%16];
    if(note>=0){
      const f=midi(root+12+quality[note]);
      tone(f,stepDur*2.9,{bus,at,vol:.09,type:'sine',slide:f*.992});
      tone(f/2,stepDur*1.8,{bus,at,vol:.028,type:'triangle'});
    }
    return;
  }
  // tambora: low drum head + slap on the other side
  const hit = TAMBORA[i];
  if (hit === 'low') tone(midi(root - 24), 0.16, { type: 'sine', vol: 0.32, slide: midi(root - 30), at, bus });
  else if (hit === 'slap') noise(0.07, { vol: 0.16, freq: 1400, type: 'bandpass', q: 1.5, at, bus });
  else if (hit === 'roll') tone(midi(root - 17), 0.08, { type: 'triangle', vol: 0.12, at, bus });

  // güira scrape
  const g = GUIRA[i];
  if (g) noise(0.05 * (g + 0.4), { vol: 0.045 * g, freq: 7000, at, bus });

  // bass: root on 1, fifth on the "and" of 2, root again on 3, approach on 4
  if (i === 0 || i === 8) tone(midi(root - 12), stepDur * 3, { type: 'triangle', vol: 0.2, at, bus });
  if (i === 6 || i === 14) tone(midi(root - 5), stepDur * 2, { type: 'triangle', vol: 0.16, at, bus });

  // accordion: chord-tone figure, two detuned squares for that reedy sound
  const idx = song.figure[i];
  if (idx >= 0) {
    const f = midi(root + 12 + quality[idx]);
    tone(f, stepDur * 0.9, { vol: 0.035, at, bus });
    tone(f * 1.006, stepDur * 0.9, { vol: 0.025, at, bus });
  }
  // off-beat chord stab
  if (i % 4 === 2) {
    for (const n of quality.slice(0, 3)) tone(midi(root + n), stepDur * 0.7, { type: 'square', vol: 0.012, at, bus });
  }
}
