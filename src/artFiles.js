// Shipped file name for each piece of campaign art. Opaque backdrops ship as
// lossless WebP pre-scaled to the 384 px canvas height they are drawn at; the
// keyed sheets ship as lossless WebP at full size. tools/web-art.py rebuilds
// them from the PNG sources in public/assets, which stay the editable masters.
export const backdrops=['batey','colonia','patria','mill','tower','llegada',
  'isla-cave','isla-mangle','isla-storm','origen'];
export const sheets=['terrain','ledges','yai','yucayeque','vortice'];
const webp=new Set([...backdrops,...sheets,...'armas balanza cornisas destellos era-icons generaciones museo objetos pasos vecinos'.split(' ')]);
export const artFile=name=>name+(name.startsWith('bg_')?'.jpg':webp.has(name)?'.webp':'.png');
