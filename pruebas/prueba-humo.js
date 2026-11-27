// Prueba de humo del juego + parser MIDI, con canvas y WebAudio simulados.
// uso: node prueba-humo.js <index.html> [frames] [basic|sweep] [archivo.mid]
const fs = require('fs');
const vm = require('vm');

const htmlPath = process.argv[2];
const frames = Number(process.argv[3] || 1200);
const mode = process.argv[4] || 'basic';
const midiPath = process.argv[5] || null;

const html = fs.readFileSync(htmlPath, 'utf8');
let code = html.match(/<script>([\s\S]*)<\/script>/)[1];
code = code.replace(/\n\}\)\(\);\s*$/, '\nwindow.__api = { parseMidi: parseMidi, MUSIC: MUSIC, S: S, ensureAudio: ensureAudio, musicTick: musicTick, toggleMusic: toggleMusic, toggleMute: toggleMute, loadMidiFile: loadMidiFile, loadAudioFile: loadAudioFile, applyMusicState: applyMusicState, openMenu: openMenu, closeMenu: closeMenu, getMenuOpen: function () { return menuOpen; } };\n})();');

let audioCreated = 0, oscCount = 0, bufSources = 0;
const calls = { fillText: 0, arc: 0, ellipse: 0, fillRect: 0, stroke: 0, strokeText: 0 };
const texts = new Set();

function makeCtx() {
  return new Proxy({}, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (prop === 'fillText') return (txt) => { calls.fillText++; texts.add(txt); };
      if (prop === 'strokeText') return (txt) => { calls.strokeText++; texts.add(txt); };
      return () => { if (prop in calls) calls[prop]++; };
    },
    set(t, prop, v) { t[prop] = v; return true; }
  });
}

const ctxStub = makeCtx();
const canvasStub = {
  width: 0, height: 0, style: {},
  getContext: () => ctxStub,
  addEventListener() {}, setPointerCapture() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 660 })
};

const elStubs = {};
function el(id) {
  if (id === 'game') return canvasStub;
  if (!elStubs[id]) {
    elStubs[id] = {
      id, textContent: '', files: null,
      addEventListener() {}, click() {}
    };
  }
  return elStubs[id];
}

const intervals = [];
const listeners = {};
const store = {};
let nowAudio = 0;

function audioNode(extra) {
  const n = Object.assign({
    connect() {}, start() {}, stop() {},
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
    frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }
  }, extra || {});
  return n;
}

function FakeAudioContext() {
  audioCreated++;
  return {
    state: 'running', sampleRate: 44100,
    get currentTime() { return nowAudio; },
    destination: {},
    resume() {},
    createGain: () => audioNode(),
    createOscillator: () => { oscCount++; return audioNode({ type: '' }); },
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => { bufSources++; return audioNode({ buffer: null }); },
    createBiquadFilter: () => audioNode({ type: '' })
  };
}

const sandbox = {
  console, Math, Date, JSON, DataView, Uint8Array, Float32Array,
  setTimeout: (fn) => { try { fn(); } catch (e) { throw e; } },
  setInterval: (fn) => { intervals.push(fn); return intervals.length; },
  clearInterval() {},
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  },
  document: { getElementById: el },
  requestAnimationFrame: (fn) => { sandbox.__raf.push(fn); return 1; },
  devicePixelRatio: 2,
  AudioContext: FakeAudioContext
};
sandbox.__raf = [];
sandbox.window = sandbox;
sandbox.window.addEventListener = (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); };
sandbox.FileReader = function () {
  this.readAsArrayBuffer = (file) => {
    this.result = file.__buffer;
    if (this.onload) this.onload();
  };
};
let playedCount = 0, pausedCount = 0;
sandbox.URL = { createObjectURL: () => 'blob:prueba', revokeObjectURL() {} };
sandbox.Audio = function () {
  const el = { loop: false, volume: 1, src: '', pause() { pausedCount++; } };
  el.play = () => { playedCount++; return Promise.resolve(); };
  return el;
};

vm.createContext(sandbox);
vm.runInContext(code, sandbox, { filename: 'matachuncho.js' });

function fire(type, ev) { (listeners[type] || []).forEach((fn) => fn(ev)); }

// ---- juego: iniciar y correr frames
fire('keydown', { code: 'Enter', key: 'Enter', preventDefault() {}, repeat: false });
fire('keydown', { code: 'Space', key: ' ', preventDefault() {}, repeat: false });
fire('keydown', { code: 'ArrowLeft', key: 'ArrowLeft', preventDefault() {}, repeat: false });

let t = 0;
for (let i = 0; i < frames; i++) {
  t += 16.7;
  nowAudio += 0.0167;
  const q = sandbox.__raf; sandbox.__raf = [];
  if (!q.length) { console.error('bucle detenido en frame', i); process.exit(1); }
  q.forEach((fn) => fn(t));
  if (i % 6 === 0) intervals.forEach((fn) => fn());   // reloj de la música
  if (i === 200 && mode === 'basic') fire('keyup', { code: 'Space' });
  if (i === 300 && mode !== 'basic') fire('keyup', { code: 'ArrowLeft' });
  if (mode === 'sweep') {
    if (i === 5) fire('pointerdown', { clientX: 450, pointerId: 1, preventDefault() {} });
    if (i > 5) fire('pointermove', { clientX: 450 + 210 * Math.sin(i / 35) });
  }
  if (i === 400) fire('keydown', { code: 'KeyN' });   // música on/off
  if (i === 420) fire('keydown', { code: 'KeyN' });
}
console.log('frames:', frames, '| audio ctx:', audioCreated, '| osciladores:', oscCount, '| bufferSources:', bufSources);
console.log('textos:', [...texts].sort().slice(0, 8).join(' | '));

// ---- menú táctil: abrir pausa, cerrar reanuda
const A = sandbox.__api;
A.S.mode = 'play';
A.openMenu();
if (!A.getMenuOpen() || A.S.mode !== 'pause') { console.error('MENU: no pausó al abrir'); process.exit(1); }
if (elStubs['menu'] && elStubs['menu'].hidden !== false) { console.error('MENU: no se mostró'); process.exit(1); }
A.closeMenu();
if (A.getMenuOpen() || A.S.mode !== 'play') { console.error('MENU: no reanudó al cerrar'); process.exit(1); }
if (elStubs['menu'] && elStubs['menu'].hidden !== true) { console.error('MENU: no se ocultó'); process.exit(1); }
A.S.muted = false;
A.toggleMute();
if (!elStubs['btn-sonido'] || elStubs['btn-sonido'].textContent !== 'Sonido: no') {
  console.error('MENU: botón sonido no refleja mute'); process.exit(1);
}
A.toggleMute();
if (elStubs['btn-sonido'].textContent !== 'Sonido: sí') {
  console.error('MENU: botón sonido no refleja unmute'); process.exit(1);
}
console.log('menú: abrir/cerrar OK | botón sonido OK');
A.S.mode = 'play';

// ---- música: alternar y no fallar
sandbox.__api.toggleMusic();
sandbox.__api.toggleMusic();
intervals.forEach((fn) => fn());

// ---- parser MIDI
if (midiPath) {
  const buf = fs.readFileSync(midiPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const track = sandbox.__api.parseMidi(ab);
  if (!track) { console.error('MIDI: parse devolvio null'); process.exit(1); }
  console.log('MIDI notas:', track.notes.length, '| duracion:', track.duration.toFixed(2), 's');
  track.notes.forEach((n) =>
    console.log('  nota', n.note, 't=' + n.time.toFixed(2), 'dur=' + n.dur.toFixed(2), 'vel=' + n.vel));

  // cargar por el flujo real del juego (FileReader simulado)
  const file = { name: 'himno-de-prueba.mid', __buffer: ab };
  sandbox.__api.loadMidiFile(file);
  const M = sandbox.__api.MUSIC;
  if (M.mode !== 'midi' || !M.track) { console.error('MUSIC no cambio a modo midi'); process.exit(1); }
  intervals.forEach((fn) => fn());
  console.log('MODO MIDI OK | etiqueta:', elStubs['midi-nombre'] ? elStubs['midi-nombre'].textContent : '(sin stub)');
}

// ---- reproductor de audio
sandbox.__api.loadAudioFile({ name: 'himno.mp3' });
console.log('audio: modo=', sandbox.__api.MUSIC.mode, '| play()=', playedCount);
sandbox.__api.toggleMusic();                       // apagar
sandbox.__api.toggleMusic();                       // encender
console.log('audio tras N x2: play()=', playedCount, 'pause()=', pausedCount, '| enabled=', sandbox.__api.MUSIC.enabled);
sandbox.__api.S.muted = true;
sandbox.__api.applyMusicState();
console.log('audio con mute: pause()=', pausedCount);
sandbox.__api.S.muted = false;

if (store.spaceChunchosBest === undefined) console.log('record no guardado (sin game over)');
else console.log('record guardado:', store.spaceChunchosBest);
console.log('SMOKE OK');


