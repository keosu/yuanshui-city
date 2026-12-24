// 精确替换：node tools/patch.mjs 补丁文件。格式：@@ 文件 / <<<< 旧 / ==== 新 / >>>>
import { readFileSync, writeFileSync } from 'node:fs';
const t = readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n'); let f = null, s = null, n = 0, bad = 0; const F = new Map();
for (const m of t.matchAll(/^@@ (.+)$|^<<<<\n([\s\S]*?)\n====\n([\s\S]*?)\n?>>>>$/gm)) { if (m[1]) { f = m[1].trim(); if (!F.has(f)) F.set(f, readFileSync(f, 'utf8').replace(/\r\n/g, '\n')); continue; } s = F.get(f); const c = s.split(m[2]).length - 1; if (c !== 1) { console.log('✗', f, '匹配', c, '次：', m[2].slice(0, 90)); bad++; continue; } F.set(f, s.replace(m[2], () => m[3])); n++; }
if (bad) { console.log('有不匹配，未写入'); process.exit(1); } for (const [k, v] of F) writeFileSync(k, v); console.log('已替换', n, '处');
