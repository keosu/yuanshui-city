/* global __VER__ */
// 数据文件网址加内容指纹（见 vite.config.js）
export const asset = u => __VER__[u] ? `${u}?v=${__VER__[u]}` : u;
