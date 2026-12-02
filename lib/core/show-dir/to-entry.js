'use strict';

// [name, stat] 元组 -> 前端条目
module.exports = function toEntry(tuple) {
  const name = String(tuple[0]);
  const st = tuple[1];
  const isDir = !!(
    st &&
    typeof st.isDirectory === "function" &&
    st.isDirectory()
  );
  const size = isDir
    ? null
    : st && typeof st.size === "number"
      ? st.size
      : null;
  let mtime = 0;
  if (st && st.mtime) mtime = new Date(st.mtime).getTime();
  else if (st && typeof st.mtimeMs === "number") mtime = st.mtimeMs;
  if (isNaN(mtime)) mtime = 0;
  return { name, path: name, dir: isDir, size, mtime };
}
