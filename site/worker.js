// Runs the WebAssembly engine off the page thread.
// Carry the ?v= build id (from app.js) onto the engine URLs so a new deploy's WASM
// is fetched fresh rather than served stale from the browser cache.
const V = new URLSearchParams(self.location.search).get('v');
const q = V ? '?v=' + V : '';
importScripts('pkg/metadata_decryptor_web.js' + q);
const ready = wasm_bindgen('pkg/metadata_decryptor_web_bg.wasm' + q);
ready.then(() => self.postMessage({ type: 'ready' }));

self.onmessage = async (e) => {
  const m = e.data;
  await ready;
  try {
    if (m.cmd === 'open') {
      const bytes = new Uint8Array(await m.file.arrayBuffer());
      const info = JSON.parse(wasm_bindgen.open_apk(bytes, (step, frac, text) => {
        self.postMessage({ type: 'progress', frac, text });
      }));
      self.postMessage({ type: 'opened', info });
    } else if (m.cmd === 'strings') {
      self.postMessage({ type: 'strings', data: JSON.parse(wasm_bindgen.strings_json()) });
    } else if (m.cmd === 'decrypted') {
      const b = wasm_bindgen.decrypted();
      self.postMessage({ type: 'file', name: 'global-metadata.dat', bytes: b }, [b.buffer]);
    } else if (m.cmd === 'build') {
      const r = wasm_bindgen.build(JSON.stringify(m.edits));
      const enc = r.encrypted(), dec = r.standard();
      self.postMessage({ type: 'built', report: JSON.parse(r.report()), enc, dec }, [enc.buffer, dec.buffer]);
      r.free();
    }
  } catch (err) {
    self.postMessage({ type: 'error', cmd: m.cmd, message: String(err && err.message || err) });
  }
};
