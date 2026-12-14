export const tune = {run:195,jump:570,dash:425,slide:86,charge:.8};
export async function loadTuning() {
  try {
    const file = await (await fetch('./tuning.json')).json();
    const limits = new Map(file.values.map(item=>[item.id,item]));
    function set(id,value) {
      const item=limits.get(id);
      if (item && Object.hasOwn(tune,id) && Number.isFinite(value))
        tune[id]=Math.min(item.max,Math.max(item.min,value));
    }
    for(const item of file.values) set(item.id,item.value);
    if(import.meta.env?.DEV)window.__OHMYGAME_TUNING__={set};
  } catch { console.warn('Ajustes locales no disponibles. Se usan los valores iniciales.'); }
}
