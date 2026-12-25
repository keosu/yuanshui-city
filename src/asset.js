/* global __VER__ */
// 数据文件网址加内容指纹（见 vite.config.js）；开发时没有指纹，直接用原网址
export const V = typeof __VER__ === 'undefined' ? {} : __VER__;
export const asset = u => V[u] ? `${u}?v=${V[u]}` : u;
