// 安装到桌面和离线游玩。缓存由 public/sw.js 负责；这里管注册、清理旧文件、下载离线包
/* global __MB__ */
import { V, asset } from './asset.js';
const CACHE = 'yuanshui', ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, abs = u => new URL(u, location.href.split(/[?#]/)[0]).href, files = () => Object.keys(V).filter(f => !/^sw\.js|webmanifest$|^ui\/(icon2?|key)/.test(f));
// sw 可以离线；ask 浏览器给了安装机会；own 已经是安装后的窗口；off 离线包进度 0–1；mb 大小
export const app = { sw: false, ask: null, own: matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true, off: 0, mb: __MB__, cb: null };
const tell = () => app.cb?.();
export function pwa() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.ask = e; tell(); }); addEventListener('appinstalled', () => { app.ask = null; app.own = true; tell(); });
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return; navigator.serviceWorker.register('./sw.js').then(() => { app.sw = true; tell(); }).catch(e => console.warn('离线功能没有启用', e.message));
}
// 进入游戏后：删掉旧版本的文件，把这次已经用到的文件补进缓存
export async function tidy() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.caches) return; await navigator.serviceWorker.ready; const c = await caches.open(CACHE), root = abs('./'), used = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(root) && !u.endsWith('sw.js')), tags = [...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=manifest]')].map(e => e.src || e.href), all = new Set([...files().map(f => abs(asset(f))), ...used, ...tags, root]);
  const have = new Set(); for (const r of await c.keys()) all.has(r.url) ? have.add(r.url) : await c.delete(r); for (const u of new Set([root, ...tags, ...used])) if (!have.has(u) && !/\.m4a/.test(u)) await c.add(u).catch(() => {}); if (files().every(f => have.has(abs(asset(f))))) app.off = 1; tell();
}
export async function install() {
  if (app.ask) { const e = app.ask; app.ask = null; e.prompt(); const r = await e.userChoice; tell(); return r.outcome === 'accepted' ? '正在安装，稍后可以从桌面打开。' : ''; }
  return ios ? '点浏览器的“分享”按钮，再选“添加到主屏幕”。' : '请打开浏览器菜单，选“安装应用”或“添加到主屏幕”。';
}
let busy = 0;
export async function offline() {
  if (busy || app.off === 1) return ''; busy = 1; const c = await caches.open(CACHE), L = files().map(f => abs(asset(f))), n = L.length; let i = 0, k = 0, bad = 0; navigator.storage?.persist?.().catch(() => {}); const run = async () => { while (i < n) { const u = L[i++]; try { if (!await c.match(u)) await c.add(u); } catch { bad++; } k++; app.off = Math.min(.99, k / n); tell(); } };
  await Promise.all([run(), run(), run(), run()]); busy = 0; app.off = bad ? 0 : 1; tell(); return bad ? `有 ${bad} 个文件没有下载成功，请检查网络后再点一次。` : '下载完成，断网也能打开。';
}
