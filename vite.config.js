import { createHash } from 'node:crypto'; import { readFileSync, readdirSync } from 'node:fs';
// 数据文件的内容指纹：内容一变网址就变，避免浏览器拿旧缓存配新程序
const ver = () => Object.fromEntries(readdirSync('public', { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => { const p = `${f.parentPath}/${f.name}`.replace(/\\/g, '/'); return [p.replace(/^public\//, ''), createHash('md5').update(readFileSync(p)).digest('hex').slice(0, 8)]; }));
export default ({ command }) => ({ base: './', define: { __VER__: JSON.stringify(command === 'build' ? ver() : {}) }, server: { host: '127.0.0.1', port: 5178, strictPort: true }, preview: { host: '127.0.0.1', port: 5179 }, build: { chunkSizeWarningLimit: 1500 } });
