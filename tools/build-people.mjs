// 把 Rocketbox 原始 FBX/TGA 压缩成网页用的 glb + 动作 json（需先 npm run dev）。人物来源：Microsoft Rocketbox，MIT 许可
import puppeteer from 'puppeteer-core'; import { writeFileSync, readdirSync } from 'node:fs';
const dir = new URL('../data/raw/people/', import.meta.url), ids = readdirSync(dir).filter(f => /Adult_\d+\.fbx$/.test(f)).map(f => f.replace('.fbx', '')), out = new URL('../public/people/', import.meta.url);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'], defaultViewport: { width: 1600, height: 420 }, protocolTimeout: 90000 }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE', e.message));
await p.goto('http://127.0.0.1:5178/tools/people.html'); await p.waitForFunction('window.ready', { timeout: 20000 });
const save = (n, s) => writeFileSync(new URL(n, out), Buffer.from(s, 'base64'));
const R = await Promise.all(ids.map(async id => { const r = await p.evaluate(id => window.person(id), id); save(id + '.glb', r.glb); return `${id} ${r.info} ${(r.glb.length * .75 / 1024) | 0}KB`; })); console.log(R.join('\n'));
const a = await p.evaluate(() => window.clips()); writeFileSync(new URL('clips.json', out), a.json); console.log(a.info, (a.json.length / 1024 | 0) + 'KB'); await p.evaluate(() => window.show()); await p.screenshot({ path: 'shots/people2.jpg', type: 'jpeg', quality: 85 }); await b.close();
