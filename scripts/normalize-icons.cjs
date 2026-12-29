// Current ratio: 0.8333 (20/24, measured from ApexLegendsIcon). Override with --ratio=<value>.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { chromium } = require(path.join(root, 'node_modules/playwright'));
const dir = path.join(root, 'src/svelte/components/icons');
const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const ratioArg = args.find(a => a.startsWith('--ratio='));
const REF = 'ApexLegendsIcon.svelte';
const EXCLUDED = new Set(['AngleIcon', 'CrossIcon']);
const SHAPES = 'path,circle,ellipse,rect,polygon,polyline,line,text,use';
const COMMENT_OR_SVG = /<!--[\s\S]*?-->|<svg[\s\S]*?<\/svg>/g;

const indexSrc = fs.readFileSync(path.join(dir, 'index.ts'), 'utf8');
const fileOf = {};
for (const m of indexSrc.matchAll(/import (\w+) from '\.\/(\w+)\.svelte'/g)) fileOf[m[1]] = m[2];
const targets = [...new Set([...indexSrc.matchAll(/component: (\w+)/g)].map(m => fileOf[m[1]]))]
  .filter(n => n && !EXCLUDED.has(n) && fs.existsSync(path.join(dir, n + '.svelte')));

const activeSvgs = src => [...src.matchAll(COMMENT_OR_SVG)].map(m => m[0]).filter(s => s.startsWith('<svg'));

async function measure(page, svg) {
  return page.evaluate(([markup, SHAPES]) => {
    const holder = document.createElement('div');
    holder.innerHTML = markup;
    document.body.appendChild(holder);
    const el = holder.querySelector('svg');
    const vb = el.viewBox.baseVal;
    const scale = 10;
    el.setAttribute('width', vb.width * scale);
    el.setAttribute('height', vb.height * scale);
    const o = el.getBoundingClientRect();
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    el.querySelectorAll(SHAPES).forEach(s => {
      const r = s.getBoundingClientRect();
      if (!r.width && !r.height) return;
      a = Math.min(a, (r.left - o.left) / scale + vb.x);
      b = Math.min(b, (r.top - o.top) / scale + vb.y);
      c = Math.max(c, (r.right - o.left) / scale + vb.x);
      d = Math.max(d, (r.bottom - o.top) / scale + vb.y);
    });
    holder.remove();
    return { minX: a, minY: b, maxX: c, maxY: d, vbW: vb.width };
  }, [svg, SHAPES]);
}

const round = n => Math.round(n * 1000) / 1000;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const refSvg = activeSvgs(fs.readFileSync(path.join(dir, REF), 'utf8'))[0];
  const rm = await measure(page, refSvg);
  const refRatio = Math.max(rm.maxX - rm.minX, rm.maxY - rm.minY) / rm.vbW;
  const ratio = ratioArg ? parseFloat(ratioArg.split('=')[1]) : refRatio;
  const refTag = refSvg.match(/<svg\b[^>]*>/)[0];
  const refW = refTag.match(/\swidth="([^"]*)"/)?.[1];
  const refH = refTag.match(/\sheight="([^"]*)"/)?.[1];
  console.log(`ratio=${ratio.toFixed(4)} (ref ${REF}: ${refRatio.toFixed(4)}) size=${refW}x${refH} ${dry ? '[dry-run]' : ''}`);

  const setAttr = (tag, name, value) => {
    const re = new RegExp(`\\s${name}="[^"]*"`);
    return re.test(tag) ? tag.replace(re, ` ${name}="${value}"`) : tag.replace(/^<svg/, `<svg ${name}="${value}"`);
  };

  for (const name of targets) {
    const file = path.join(dir, name + '.svelte');
    const src = fs.readFileSync(file, 'utf8');
    let out = '';
    let last = 0;
    let changed = false;
    for (const m of src.matchAll(COMMENT_OR_SVG)) {
      out += src.slice(last, m.index);
      last = m.index + m[0].length;
      if (m[0].startsWith('<!--')) { out += m[0]; continue; }
      let svg = m[0];
      const box = await measure(page, svg);
      if (!isFinite(box.minX)) { console.log(`${name}: no measurable shape, skipped`); out += svg; continue; }
      const w = box.maxX - box.minX, h = box.maxY - box.minY;
      const side = Math.max(w, h) / ratio;
      const vb = [round((box.minX + box.maxX) / 2 - side / 2), round((box.minY + box.maxY) / 2 - side / 2), round(side), round(side)].join(' ');
      let tag = svg.match(/<svg\b[^>]*>/)[0];
      let newTag = setAttr(tag, 'viewBox', vb);
      if (refW) newTag = setAttr(newTag, 'width', refW);
      if (refH) newTag = setAttr(newTag, 'height', refH);
      newTag = newTag.replace(/\sfill="[^"]*"/g, '');
      let body = svg.slice(tag.length).replace(/\sfill="[^"]*"/g, '').replace(/(style="[^"]*?)\bfill:[^;"]*;?\s*/g, '$1');
      const next = newTag + body;
      if (next !== svg) changed = true;
      console.log(`${name}: ${tag.match(/viewBox="([^"]*)"/)?.[1]} -> ${vb}`);
      out += next;
    }
    out += src.slice(last);
    if (changed && !dry) fs.writeFileSync(file, out);
  }
  await browser.close();
})();
