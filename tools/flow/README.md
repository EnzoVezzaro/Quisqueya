# Google Flow over Chrome DevTools (free image backend)

Flow (Nano Banana 3) makes images at 0 credits. The `google-flow-assets` plugin
opens Chrome with its own profile on port 9222; its upload step does not match
Flow's current UI, so these scripts drive the open project tab directly.
Node 22: `export PATH="$HOME/.nvm/versions/node/v22.22.0/bin:$PATH"`.

1. `flow_launch_browser` (plugin), sign in once, open a project.
2. `node tools/flow/upload.mjs /abs/path/ref.png` — first upload asks
   "Rights to use this image": the owner must have agreed to it.
3. Pick it: `node tools/flow/cdp.mjs --eval "…"` clicking the
   `flow-add-menu-asset-item` button whose text is the file name, then
   "Add to prompt". Check the ingredient size before sending.
4. `node tools/flow/type.mjs prompt.txt`, then
   `node tools/flow/click.mjs 'button[aria-label="Start generation"]'`
   (a real mouse click; a DOM click does not send).
5. Wait ~60–90 s, `node tools/flow/shot.mjs /tmp/s.png` to check, then
   `node tools/flow/dl.mjs <out-prefix> 2` saves the two newest results
   (top of the grid) at full size.
6. `python3 -P tools/estudio.py … --palette <ref> --edge`.
