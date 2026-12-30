// 隐藏文件（任一级目录或文件名以 `.` 开头）不进原型，也不对外提供。
// 原型内容匿名可访问，`.env` / `.git` 传上去就等于公开。
// 浏览器端另有同一判据的实现：src/proto-upload-engine.js 的 _protoIsHidden。

export function isHiddenPath(p) {
  return String(p).split(/[\\/]/).some(s => s.startsWith('.') && s !== '.' && s !== '..');
}

/** 系统自动生成的杂项和目录条目：跳过它们不值得告诉用户。 */
export function isSystemJunk(p) {
  const path = String(p);
  return path.endsWith('/') || path.startsWith('__MACOSX/') || /(^|\/)(\.DS_Store|\._[^/]*)$/.test(path);
}
