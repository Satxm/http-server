'use strict';

// 把 JSON 安全地塞进 <script>：防止文件名里的 </script>、<、> 提前闭合标签
module.exports = function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003C")
    .replace(/>/g, "\\u003E")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
};
