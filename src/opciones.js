import {captureExtraKey, extraKey, setExtraKey} from './input.js';
import {densityNames} from './narrador.js';

const options = [
  ['difficulty', 'Dificultad', 'Difficulty'],
  ['large', 'Texto en juego', 'In-game text'],
  ['narration', 'Narración', 'Narration'],
  ['reduced', 'Menos movimiento y destellos', 'Less motion and flashing'],
  ['musicLevel', 'Música', 'Music'],
  ['sfxLevel', 'Efectos', 'Sound effects'],
  ['jump', 'Saltar', 'Jump', 'Z'],
  ['throw', 'Eco / acción', 'Echo / interact', 'X'],
  ['dash', 'Impulso', 'Dash', 'C']
];
export const optionCount = options.length;
const setting = key => 'origen.' + (key === 'reduced' ? 'motion' : key);

export function initOptions(s, store) {
  function read(key) {
    try { return store?.getItem(setting(key)); }
    catch { return null; }
  }
  const difficulty = read('difficulty');
  s.difficulty = ['0','1','2'].includes(difficulty) ? Number(difficulty) : 1;
  if (s.g) s.g.difficulty = s.difficulty;
  s.large = read('large') === '1';
  const narration = read('narration');
  s.narration = ['0','1','2'].includes(narration) ? Number(narration) : 1;
  const motion = read('reduced');
  if (motion === '0' || motion === '1') s.reduced = motion === '1';
  for (const key of ['musicLevel','sfxLevel']) {
    const level = Number(read(key) || '1');
    s[key] = level >= 0 && level <= 1 ? level : 1;
  }
  const actions = options.filter(row => row[3]).map(row => row[0]);
  for (const action of actions) setExtraKey(action, '');
  for (const action of actions) setExtraKey(action, read(action));
}

export function editOption(s, index, direction, write) {
  if (s.binding || !options[index]) return;
  s.keyBusy = false;
  const [key,,,fixed] = options[index];
  const step = direction < 0 ? -1 : 1;
  if (fixed) {
    if (step < 0) {
      setExtraKey(key, '');
      write(setting(key), '');
      return;
    }
    s.binding = key;
    s.cancelBinding = captureExtraKey(key, changed => {
      s.binding = null;
      s.cancelBinding = null;
      s.keyBusy = false;
      if (changed) write(setting(key), extraKey(key));
    }, () => { s.keyBusy = true; });
    return;
  }
  if (key === 'difficulty') {
    s.difficulty = (s.difficulty + step + 3) % 3;
    if (s.g) s.g.difficulty = s.difficulty;
  } else if (key === 'narration') {
    s.narration = (s.narration + step + 3) % 3;
  } else if (typeof s[key] === 'boolean') {
    s[key] = !s[key];
  } else {
    s[key] = Math.max(0, Math.min(10, Math.round(s[key] * 10) + step)) / 10;
  }
  write(setting(key), String(+s[key]));
}

export function drawOptions(s, {panel, rect, text, pick, gold, sea, cream}) {
  const modes = [
    pick('Historia','Story'), pick('Clásico','Classic'), pick('Experto','Expert')
  ];
  const hints = [
    [
      pick('Más protección tras golpes, jefes más lentos. El vacío no cuesta.',
           'More protection after hits, slower bosses. Pits cost nothing.'),
      pick('El reto previsto: los golpes y caídas cuestan un corazón.',
           'The intended challenge: hits and pits cost a heart.'),
      pick('Jefes más rápidos y aguantan más. Menos protección tras un golpe.',
           'Faster, tougher bosses. Less protection after hits.')
    ][s.difficulty],
    pick('Avisos, pistas y subtítulos más grandes durante el juego.',
         'Larger notices, hints and subtitles during play.'),
    [
      pick('Todo el contexto: también comentarios opcionales y reflexiones.',
           'Full context: optional commentary and reflections too.'),
      pick('Historia y descubrimientos. Lo opcional queda en el Museo.',
           'Story and discoveries. Optional lines stay in the Museum.'),
      pick('Solo diálogos e historia esencial. El resto, en el Museo.',
           'Dialogue and essential story only. The rest is in the Museum.')
    ][s.narration],
    pick('Sin temblores, destellos ni partículas animadas.',
         'No shake, flashes or animated particles.'),
    pick('Volumen de la música. M la silencia en cualquier momento.',
         'Music volume. M mutes it at any time.'),
    pick('Volumen de la guía del Museo y los efectos del juego.',
         'Volume of the Museum guide and game sound effects.')
  ];
  const keyHint = s.keyBusy
    ? pick('Tecla ocupada o inválida. Usa otra letra o número.',
           'Unavailable key. Try a different letter or digit.')
    : s.binding
      ? pick('Pulsa una letra o número libre. Esc cancela.',
             'Press a free letter or digit. Esc cancels.')
      : pick('Teclado · Izq. borra la extra. Der. asigna otra.',
             'Keyboard · Left clears the extra key. Right sets one.');

  rect(0,0,640,384,'#011125c9');
  panel(23,10,594,364);
  text(pick('AJUSTES','SETTINGS'),47,28,14,gold,'left');
  text(pick('VOLVER','BACK'),589,30,10,sea,'right');
  options.forEach(([key,es,en,fixed],i) => {
    const y = 52 + i * 25, on = i === s.cursor;
    const highlight = on ? gold : cream;
    rect(41,y,558,23,on ? '#215665' : '#102b40');
    rect(41,y,4,23,on ? gold : i<4 ? sea : i<6 ? '#ff9860' : '#9cbfff');
    text(pick(es,en),60,y+7,10,highlight,'left');
    let value;
    if (fixed) {
      const alias = extraKey(key);
      value = fixed + (key === s.binding ? ' + ?' : alias ? ' + ' + alias : '');
    } else if (key === 'difficulty') value = modes[s.difficulty];
    else if (key === 'narration') value = pick(...densityNames[s.narration]);
    else if (key === 'large') value = s.large ? pick('Grandes','Large') : 'Normal';
    else if (typeof s[key] === 'boolean') value = s[key] ? pick('Sí','On') : pick('No','Off');
    else {
      value = Math.round(s[key] * 100) + '%';
      for (let j=0; j<10; j++) {
        rect(412+j*9,y+8,7,7,j < Math.round(s[key]*10) ? (on ? gold : sea) : '#375066');
      }
    }
    text('<',384,y+7,10,on ? gold : sea);
    text(value,key.endsWith('Level') ? 532 : 480,y+7,10,on ? gold : sea);
    text('>',576,y+7,10,on ? gold : sea);
  });
  text(hints[s.cursor] || keyHint,320,314,hints[s.cursor] ? 8 : 10,s.keyBusy ? gold : cream);
  rect(42,333,554,1,'#266275');
  text(s.binding ? pick('ESC  CANCELAR','ESC  CANCEL') :
    pick('< >  CAMBIAR     ·     ESC  VOLVER','< >  CHANGE     ·     ESC  BACK'),320,348,10,gold);
}
