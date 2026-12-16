// Minimal CDP helper: node cdp.mjs <script.js-to-eval | --upload file>
const [,, mode, arg] = process.argv;
const tabs = await (await fetch('http://127.0.0.1:9222/json')).json();
const tab = tabs.find(t => t.type==='page' && t.url.includes('flow.google.com/project'));
if (!tab) { console.error('no flow project tab'); process.exit(1); }
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params={}) => new Promise(r => { const i=++id; pend.set(i, r); ws.send(JSON.stringify({id:i, method, params})); });
const ev = async (expr) => (await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true})).result;
if (mode === '--eval') { console.log(JSON.stringify(await ev(arg), null, 1).slice(0, 4000)); }
if (mode === '--upload') {
  await send('DOM.enable'); await send('Page.enable');
  await send('Page.setInterceptFileChooserDialog', {enabled: true});
  const chosen = new Promise(r => { const old = ws.onmessage; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Page.fileChooserOpened') r(m.params); old(e); }; });
  await ev(`[...document.querySelectorAll('button')].find(b=>/Upload media/.test(b.innerText))?.click()`);
  const fc = await Promise.race([chosen, new Promise(r => setTimeout(() => r(null), 8000))]);
  if (!fc) { console.log('no chooser'); } else {
    const res = await send('DOM.setFileInputFiles', {files: [arg], backendNodeId: fc.backendNodeId});
    console.log('uploaded', JSON.stringify(res.result ?? res.error));
  }
  await send('Page.setInterceptFileChooserDialog', {enabled: false});
}
ws.close();
