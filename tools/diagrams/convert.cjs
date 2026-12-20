// Convert tools/diagrams/end_to_end.py's skeleton.json into a real .excalidraw file with the Excalidraw library (D33).
// Usage: node tools/diagrams/convert.cjs <skeleton.json> docs/diagrams/end-to-end.excalidraw
// Needs Playwright (preinstalled in Claude sessions) and the packages unpacked in $EXCALIDRAW_NPM (default: <tmp>/excalidraw-npm);
// fetch them once with the commands in docs/diagrams/README.md → "Update the canvas".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const NPM = process.env.EXCALIDRAW_NPM || path.join(require("os").tmpdir(), "excalidraw-npm");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('console', m => console.log('page:', m.text()));
  await p.setContent('<div id=root></div>');
  for (const f of ['react-18.2.0/package/umd/react.production.min.js','react-dom-18.2.0/package/umd/react-dom.production.min.js','excalidraw-excalidraw-0.17.6/package/dist/excalidraw.production.min.js'])
    await p.addScriptTag({ content: fs.readFileSync(path.join(NPM, f), 'utf8') });
  const skel = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const out = await p.evaluate(skel => {
    const L = window.ExcalidrawLib;
    const els = L.convertToExcalidrawElements(skel, { regenerateIds: false });
    return L.serializeAsJSON(els, { viewBackgroundColor: '#ffffff', gridSize: null }, {}, 'local');
  }, skel);
  fs.writeFileSync(process.argv[3], out);
  const j = JSON.parse(out);
  j.source = 'https://veranzy.github.io/ServiceNowARdemo/diagram.html'; fs.writeFileSync(process.argv[3], JSON.stringify(j, null, 2));
  console.log(j.elements.length, 'elements;', j.elements.filter(e => e.link).length, 'with links;', j.elements.filter(e => e.type === 'text').length, 'text');
  await b.close();
})();
