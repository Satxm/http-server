'use strict';

// 浏览器端脚本：读取注入的 DIR 数据，渲染目录列表、搜索、排序、视图切换、预览
// 从 index.js 拆出；依赖 index.js 注入的全局变量 DIR
module.exports = String.raw`/* ---- 服务端注入的目录数据 ---- *
 * DIR.url    : 当前目录的 URL（已编码，以 / 结尾）
 * DIR.parent : 上级目录 URL，根目录时为 null
 * DIR.entries: [{ name, path, dir, size, mtime }]，size 单位字节，mtime 单位毫秒
 */
var state = {
  baseDir: DIR.url,
  entries: DIR.entries,
  query: "",
  sort: "name",
  order: "asc",
  view: "list",
};
function $(s) {
  return document.querySelector(s);
}

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}
function svgIcon(name) {
  var ns = "http://www.w3.org/2000/svg";
  var s = document.createElementNS(ns, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "1.9");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  var d =
    {
      eye: [
        "M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z",
        "M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
      ],
      down: ["M12 4v11", "m7.5 10.5 4.5 4.5 4.5-4.5", "M4.5 20h15"],
      link: [
        "M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.3 1.3",
        "M14 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.3-1.3",
      ],
    }[name] || [];
  d.forEach(function (p) {
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", p);
    s.appendChild(path);
  });
  return s;
}
function fmtSize(bytes) {
  if (bytes === null || bytes === undefined || isNaN(bytes)) return "—";
  if (bytes < 1024) return bytes + " B";
  var units = ["KB", "MB", "GB", "TB"];
  var v = bytes / 1024,
    i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return (v >= 10 ? v.toFixed(0) : v.toFixed(1)) + " " + units[i];
}
function pad(n) {
  return n < 10 ? "0" + n : String(n);
}
function fmtTime(ts) {
  if (!ts) return "—";
  var d = new Date(ts);
  if (isNaN(d.getTime())) return "—";
  return (
    d.getFullYear() +
    "-" +
    pad(d.getMonth() + 1) +
    "-" +
    pad(d.getDate()) +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes())
  );
}
function extOf(name) {
  var i = name.lastIndexOf(".");
  if (i <= 0 || i === name.length - 1) return "";
  return name.slice(i + 1).toLowerCase();
}
var KIND = {
  txt: "TXT",
  md: "MD",
  log: "LOG",
  csv: "CSV",
  tsv: "TSV",
  json: "JSON",
  xml: "XML",
  yaml: "YML",
  yml: "YML",
  html: "HTML",
  htm: "HTML",
  css: "CSS",
  js: "JS",
  mjs: "JS",
  ts: "TS",
  jsx: "JSX",
  tsx: "TSX",
  py: "PY",
  go: "GO",
  c: "C",
  h: "H",
  cpp: "C++",
  cc: "C++",
  java: "JAVA",
  rs: "RS",
  rb: "RB",
  php: "PHP",
  sh: "SH",
  ps1: "PS1",
  sql: "SQL",
  vue: "VUE",
  toml: "TOML",
  ini: "INI",
  conf: "CONF",
  env: "ENV",
  png: "PNG",
  jpg: "JPG",
  jpeg: "JPG",
  gif: "GIF",
  webp: "WEBP",
  svg: "SVG",
  bmp: "BMP",
  ico: "ICO",
  avif: "AVIF",
  mp4: "MP4",
  mov: "MOV",
  webm: "WEBM",
  mkv: "MKV",
  avi: "AVI",
  mp3: "MP3",
  wav: "WAV",
  flac: "FLAC",
  m4a: "M4A",
  ogg: "OGG",
  pdf: "PDF",
  doc: "DOC",
  docx: "DOC",
  xls: "XLS",
  xlsx: "XLS",
  ppt: "PPT",
  pptx: "PPT",
  zip: "ZIP",
  rar: "RAR",
  "7z": "7Z",
  gz: "GZ",
  tar: "TAR",
  exe: "EXE",
  apk: "APK",
  dmg: "DMG",
  iso: "ISO",
  ttf: "TTF",
  otf: "OTF",
  woff: "WOFF",
  woff2: "WOFF",
};
function badgeOf(item) {
  if (item.dir) return { label: "DIR", cls: "badge dir" };
  var e = extOf(item.name);
  return {
    label: KIND[e] || (e ? e.slice(0, 4).toUpperCase() : "FILE"),
    cls: "badge",
  };
}
function toast(msg) {
  var t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(function () {
    t.classList.remove("on");
  }, 2200);
}
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(
      function () {
        toast("链接已复制");
      },
      function () {
        fallbackCopy(text);
      },
    );
  } else {
    fallbackCopy(text);
  }
}
function fallbackCopy(text) {
  var ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;left:-9999px;top:0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    toast("链接已复制");
  } catch (e) {
    toast("复制失败，请手动复制");
  }
  ta.remove();
}

/* ---- urls ---- */
function encodePath(p) {
  return String(p)
    .split("/")
    .filter(Boolean)
    .map(function (seg) {
      return encodeURIComponent(seg);
    })
    .join("/");
}
/* 修复：改用相对当前目录的路径（等价于原版 http-server 的 ./name），
   浏览器基于真实 location 解析，避免服务端 DIR.url 前缀与主逻辑 baseDir 前缀
   二次叠加导致子目录 404。 */
function relUrl(p) {
  return encodePath(p);
}
function fileUrl(p) {
  return relUrl(p);
}
function dirUrl(p) {
  return relUrl(p) + "/";
}

/* ---- 当前目录条目 ----
 * 服务端每次只列出这一层，进入子目录是真实的 URL 导航，由 Node 再渲染一次。
 */
function currentItems() {
  return state.entries;
}
function sortedItems(items) {
  var cmp = function (x, y) {
    var r = 0;
    if (state.sort === "name")
      r = x.name.localeCompare(y.name, "zh-Hans-CN", {
        numeric: true,
        sensitivity: "base",
      });
    else if (state.sort === "time") r = (x.mtime || 0) - (y.mtime || 0);
    else if (state.sort === "size") r = (x.size || 0) - (y.size || 0);
    else r = badgeOf(x).label.localeCompare(badgeOf(y).label);
    if (r === 0)
      r = x.name.localeCompare(y.name, "zh-Hans-CN", { numeric: true });
    return state.order === "asc" ? r : -r;
  };
  var dirs = items
    .filter(function (i) {
      return i.dir;
    })
    .sort(cmp);
  var files = items
    .filter(function (i) {
      return !i.dir;
    })
    .sort(cmp);
  return dirs.concat(files);
}

/* ---- render ---- */
function render() {
  renderCrumbs();
  renderStats();
  renderContent();
}
function renderCrumbs() {
  var box = $("#crumbs");
  box.textContent = "";
  var urlParts = state.baseDir
    .split("/")
    .filter(Boolean)
    .map(function (seg) {
      var label = seg;
      try {
        label = decodeURIComponent(seg);
      } catch (e) {}
      return { label: label, seg: seg };
    });
  var add = function (label, href, current) {
    var b = el("button", "crumb" + (current ? " current" : ""), label);
    b.type = "button";
    b.title = label;
    if (!current)
      b.addEventListener("click", function () {
        location.href = href;
      });
    box.appendChild(b);
  };
  var acc = "";
  add("根目录", DIR.root || "/", urlParts.length === 0);
  urlParts.forEach(function (p, idx) {
    acc += "/" + p.seg;
    box.appendChild(el("span", "crumb-sep", "/"));
    add(p.label, acc + "/", idx === urlParts.length - 1);
  });
}
function renderStats() {
  var box = $("#stats");
  box.textContent = "";
  var items = currentItems();
  var dirs = items.filter(function (i) {
    return i.dir;
  }).length;
  var files = items.length - dirs;
  var total = items.reduce(function (s, i) {
    return s + (i.dir ? 0 : i.size || 0);
  }, 0);
  var a = el("span");
  a.append("目录 ", el("b", null, String(dirs)));
  var b = el("span");
  b.append("文件 ", el("b", null, String(files)));
  var c = el("span");
  c.append("合计 ", el("b", null, fmtSize(total)));
  box.append(a, b, c);
}
function renderContent() {
  var box = $("#content");
  box.textContent = "";
  var searching = !!state.query.trim();
  var list;
  if (searching) {
    var q = state.query.trim().toLowerCase();
    list = sortedItems(
      currentItems().filter(function (e) {
        return e.name.toLowerCase().indexOf(q) !== -1;
      }),
    );
  } else {
    list = sortedItems(currentItems());
  }

  if (!list.length) {
    box.appendChild(emptyState(searching ? "search" : "dir"));
    return;
  }

  if (state.view === "grid") {
    var grid = el("div", "grid");
    if (!searching && DIR.parent)
      grid.appendChild(buildCard(parentItem(), true));
    list.forEach(function (item) {
      grid.appendChild(buildCard(item, false));
    });
    box.appendChild(grid);
    return;
  }

  var head = el("div", "list-head");
  var c1 = el("button", null, "名称");
  var c2 = el("button", "right", "大小");
  var c3 = el("button", null, "修改时间");
  var c4 = el("div", "right", "操作");
  c1.type = "button";
  c2.type = "button";
  c3.type = "button";
  [
    ["name", c1],
    ["size", c2],
    ["time", c3],
  ].forEach(function (pair) {
    var key = pair[0],
      btn = pair[1];
    if (state.sort === key) btn.classList.add("active");
    btn.addEventListener("click", function () {
      if (state.sort === key)
        state.order = state.order === "asc" ? "desc" : "asc";
      else {
        state.sort = key;
        state.order = "asc";
      }
      $("#sort").value = state.sort;
      $("#order").value = state.order;
      renderContent();
    });
  });
  head.append(c1, c2, c3, c4);
  var frag = document.createDocumentFragment();
  frag.appendChild(head);
  if (!searching && DIR.parent) frag.appendChild(buildRow(parentItem(), true));
  list.forEach(function (item) {
    frag.appendChild(buildRow(item, false));
  });
  box.appendChild(frag);
}
function parentItem() {
  return { dir: true, name: "..", path: "" };
}
function buildRow(item, isParent) {
  var row = el("div", "row");
  var nameCell = el("div", "name-cell");
  var badge = badgeOf(item);
  var badgeEl = el("div", badge.cls, badge.label);
  var wrap = el("div", "name-wrap");
  var btn = el("button", "name-btn", isParent ? "返回上级目录" : item.name);
  btn.type = "button";
  btn.title = isParent ? "返回上级目录" : item.name;
  btn.addEventListener("click", function () {
    openItem(item, isParent);
  });
  wrap.appendChild(btn);
  if (isParent) wrap.appendChild(el("div", "sub", "上一级"));
  else if (item.dir) wrap.appendChild(el("div", "sub", "文件夹"));
  nameCell.append(badgeEl, wrap);

  var sizeCell = el(
    "div",
    "dim size-cell right",
    item.dir ? "—" : fmtSize(item.size),
  );
  var timeCell = el("div", "dim time-cell", fmtTime(item.mtime));
  var actCell = el("div", "row-actions");
  if (!isParent && !item.dir) {
    if (previewType(item.name)) {
      var eye = el("button", "mini");
      eye.type = "button";
      eye.title = "预览";
      eye.appendChild(svgIcon("eye"));
      eye.addEventListener("click", function (ev) {
        ev.stopPropagation();
        preview(item);
      });
      actCell.appendChild(eye);
    }
    var dl = el("button", "mini");
    dl.type = "button";
    dl.title = "下载";
    dl.appendChild(svgIcon("down"));
    dl.addEventListener("click", function (ev) {
      ev.stopPropagation();
      download(item);
    });
    var lk = el("button", "mini");
    lk.type = "button";
    lk.title = "复制链接";
    lk.appendChild(svgIcon("link"));
    lk.addEventListener("click", function (ev) {
      ev.stopPropagation();
      copyText(new URL(fileUrl(item.path), location.href).href);
    });
    actCell.append(dl, lk);
  }
  row.append(nameCell, sizeCell, timeCell, actCell);
  return row;
}
function buildCard(item, isParent) {
  var card = el("button", "card");
  card.type = "button";
  var badge = badgeOf(item);
  card.appendChild(el("div", badge.cls, badge.label));
  card.appendChild(el("div", "cname", isParent ? "返回上级" : item.name));
  card.appendChild(
    el(
      "div",
      "cmeta",
      isParent ? "上一级" : item.dir ? "文件夹" : fmtSize(item.size),
    ),
  );
  card.addEventListener("click", function () {
    openItem(item, isParent);
  });
  return card;
}
function emptyState(kind) {
  var wrap = el("div", "state");
  var ico = el("div", "ico");
  ico.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l1.7 2H18.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z"/><path d="M9 13h6"/></svg>';
  wrap.appendChild(ico);
  if (kind === "search") {
    wrap.appendChild(el("h2", null, "没有匹配的文件"));
    wrap.appendChild(el("p", null, "换个关键词试试，或清空搜索查看整个目录。"));
    var act = el("div", "actions");
    var b = el("button", "btn", "清空搜索");
    b.type = "button";
    b.addEventListener("click", clearQuery);
    act.appendChild(b);
    wrap.appendChild(act);
    return wrap;
  }
  wrap.appendChild(el("h2", null, "这个目录是空的"));
  wrap.appendChild(el("p", null, "当前路径下没有任何文件。"));
  return wrap;
}

/* ---- actions ---- */
function openItem(item, isParent) {
  if (isParent) {
    location.href = DIR.parent;
    return;
  }
  if (item.dir) {
    location.href = dirUrl(item.name);
    return;
  }
  if (previewType(item.name)) preview(item);
  else download(item);
}
function download(item) {
  var a = document.createElement("a");
  a.href = fileUrl(item.path);
  a.download = item.name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
function clearQuery() {
  state.query = "";
  $("#q").value = "";
  $("#qClear").classList.remove("on");
  renderContent();
}
var PREVIEWABLE = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif", "ico"],
  video: ["mp4", "webm", "mov", "mkv"],
  audio: ["mp3", "wav", "flac", "m4a", "ogg"],
  pdf: ["pdf"],
  text: [
    "txt",
    "md",
    "log",
    "csv",
    "tsv",
    "json",
    "xml",
    "yaml",
    "yml",
    "html",
    "htm",
    "css",
    "js",
    "mjs",
    "ts",
    "jsx",
    "tsx",
    "py",
    "go",
    "c",
    "h",
    "cpp",
    "cc",
    "java",
    "rs",
    "rb",
    "php",
    "sh",
    "ps1",
    "sql",
    "vue",
    "toml",
    "ini",
    "conf",
    "env",
          "bat",
          "cmd",
          "reg",
          "vbs",
          "inf",
  ],
};
function previewType(name) {
  var e = extOf(name);
  for (var k in PREVIEWABLE) {
    if (PREVIEWABLE[k].indexOf(e) !== -1) return k;
  }
  return "";
}
      /* 文本预览解码。.reg 默认是 UTF-16LE（首行 "Windows Registry Editor
         Version 5.00"），.bat/.cmd/.ps1 在中文 Windows 下常存成 GBK，
         直接 res.text() 按 UTF-8 解会满屏乱码。
         嗅探顺序：BOM → 无 BOM 的 UTF-16 → GBK 兜底 → UTF-8。 */
      function decodeText(buf) {
        var u8 = new Uint8Array(buf);
        function dec(label) {
          try {
            return new TextDecoder(label).decode(u8);
          } catch (e) {
            return null;
          }
        }
        var text, enc;
        if (u8.length >= 2 && u8[0] === 0xff && u8[1] === 0xfe) {
          text = dec("utf-16le");
          enc = "UTF-16LE";
        } else if (u8.length >= 2 && u8[0] === 0xfe && u8[1] === 0xff) {
          text = dec("utf-16be");
          enc = "UTF-16BE";
        } else {
          text = dec("utf-8");
          enc = "UTF-8";
          if (
            u8.length >= 3 &&
            u8[0] === 0xef &&
            u8[1] === 0xbb &&
            u8[2] === 0xbf
          )
            enc = "UTF-8 BOM";
          /* 每两个字节夹一个 NUL → 无 BOM 的 UTF-16LE */
          if (text && u8.length > 16 && text.indexOf("\x00") !== -1) {
            var u16 = dec("utf-16le");
            if (u16 && u16.indexOf("\x00") === -1) {
              text = u16;
              enc = "UTF-16LE";
            }
          }
          /* UTF-8 解出替换符 → 改试 GBK */
          if (text && text.indexOf("\ufffd") !== -1) {
            var gbk = dec("gbk");
            if (gbk && gbk.indexOf("\ufffd") === -1) {
              text = gbk;
              enc = "GBK";
            }
          }
        }
        if (!text)
          return { text: "（无法解码该文件）", enc: "未知", cut: false };
        text = text
          .replace(/^\ufeff/, "")
          .replace(/\r\n?/g, "\n")
          .replace(/\x00/g, "");
        var cut = text.length > 200000;
        return {
          text: cut ? text.slice(0, 200000) : text,
          enc: enc,
          cut: cut,
        };
      }
function preview(item) {
  var type = previewType(item.name);
  var url = fileUrl(item.path);
  var modal = $("#modal");
  var body = $("#modalBody");
  var meta = $("#modalMeta");
  body.textContent = "";
  meta.textContent = "";
  $("#modalTitle").textContent = item.name;
  modal.dataset.url = url;

  if (type === "image") {
    var img = document.createElement("img");
    img.alt = item.name;
    img.src = url;
    body.appendChild(img);
  } else if (type === "video") {
    var v = document.createElement("video");
    v.controls = true;
    v.src = url;
    body.appendChild(v);
  } else if (type === "audio") {
    var au = document.createElement("audio");
    au.controls = true;
    au.src = url;
    body.appendChild(au);
  } else if (type === "pdf") {
    var f = document.createElement("iframe");
    f.src = url;
    f.title = item.name;
    body.appendChild(f);
  } else if (type === "text") {
    var pre = el("pre", null, "读取中…");
    body.appendChild(pre);
          var encEl = el("span", null, "编码 检测中…");
          meta.appendChild(encEl);
    fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
              return res.arrayBuffer();
      })
            .then(function (buf) {
              var d = decodeText(buf);
              pre.textContent = d.text;
              encEl.textContent = "编码 " + d.enc + (d.cut ? " · 已截断" : "");
            })
            .catch(function () {
              pre.textContent = "读取失败，请直接打开或下载查看。";
              encEl.textContent = "编码 —";
      });
  } else {
    body.appendChild(
      el("div", "state", "该类型暂不支持在线预览，可直接打开或下载。"),
    );
  }
  meta.append(
    el("span", null, "大小 " + (item.dir ? "—" : fmtSize(item.size))),
    el("span", null, "修改时间 " + fmtTime(item.mtime)),
    el("span", null, "路径 " + decodeURIComponent(state.baseDir) + item.path),
  );
  modal.classList.add("open");
}
function closeModal() {
  $("#modal").classList.remove("open");
  $("#modalBody").textContent = "";
  $("#modal").dataset.url = "";
}

/* ---- 上传：POST 到服务端 <mount>/upload 端点（字段 uploads / path） ---- */
function uploadRelPath() {
  var root = DIR.root || "/";
  var cur = DIR.url || "/";
  if (root.charAt(root.length - 1) !== "/") root += "/";
  var rel = cur.indexOf(root) === 0 ? cur.slice(root.length) : "";
  rel = rel.replace(/^\/+/, "").replace(/\/+$/, "");
  try {
    rel = decodeURIComponent(rel);
  } catch (e) {}
  /* 服务端默认以 /^[a-zA-Z0-9-_/]*$/ 校验子路径，不合规则回落到根目录 */
  return /^[a-zA-Z0-9-_/]*$/.test(rel) ? rel : "";
}
function setUploadBusy(on) {
  var b = $("#btnUpload");
  if (!b) return;
  b.disabled = !!on;
  b.classList.toggle("busy", !!on);
  b.style.opacity = on ? ".55" : "";
  b.style.cursor = on ? "progress" : "";
  var t = b.querySelector(".btn-label");
  if (t) t.textContent = on ? "上传中" : "上传";
}
function doUpload(fileList) {
  var files = Array.prototype.slice.call(fileList || []);
  if (!files.length) return;
  var fd = new FormData();
  /* multipart 不带文件修改时间，浏览器也不会主动发；
     这里把每个文件的 File.lastModified 打成 { 文件名: 毫秒 } 一起传上去，
     服务端再用 fs.utimes 回写，上传后目录里看到的还是原来的日期。 */
  var mtimes = {};
  files.forEach(function (f) {
    fd.append("uploads", f, f.name);
    if (f.lastModified) mtimes[f.name] = f.lastModified;
  });
  fd.append("path", uploadRelPath());
  fd.append("mtimes", JSON.stringify(mtimes));
  setUploadBusy(true);
  toast("正在上传 " + files.length + " 个文件");
  fetch(DIR.uploadUrl, { method: "POST", body: fd })
    .then(function (res) {
      return res.text().then(function (text) {
        return { ok: res.ok, code: res.status, text: text };
      });
    })
    .then(function (r) {
      setUploadBusy(false);
      if (r.ok) {
        toast(r.text || "上传成功");
        setTimeout(function () {
          location.reload();
        }, 900);
      } else {
        toast("上传失败：" + (r.text || "HTTP " + r.code));
      }
    })
    .catch(function (err) {
      setUploadBusy(false);
      toast("上传失败：" + (err && err.message ? err.message : err));
    });
}

/* ---- events ---- */
$("#btnReload").addEventListener("click", function () {
  location.reload();
});
if ($("#btnUpload")) {
  $("#btnUpload").addEventListener("click", function () {
    if ($("#btnUpload").disabled) return;
    $("#uploadInput").click();
  });
}
if ($("#uploadInput")) {
  $("#uploadInput").addEventListener("change", function (e) {
    doUpload(e.target.files);
    e.target.value = "";
  });
}
$("#btnTheme").addEventListener("click", function () {
  var next =
    document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("fileui.theme", next);
  } catch (e) {}
});
$("#q").addEventListener("input", function (e) {
  state.query = e.target.value;
  $("#qClear").classList.toggle("on", !!state.query);
  renderContent();
});
$("#qClear").addEventListener("click", clearQuery);
$("#sort").addEventListener("change", function (e) {
  state.sort = e.target.value;
  renderContent();
});
$("#order").addEventListener("change", function (e) {
  state.order = e.target.value;
  renderContent();
});
$("#viewList").addEventListener("click", function () {
  setView("list");
});
$("#viewGrid").addEventListener("click", function () {
  setView("grid");
});
function setView(v) {
  state.view = v;
  $("#viewList").classList.toggle("on", v === "list");
  $("#viewGrid").classList.toggle("on", v === "grid");
  try {
    localStorage.setItem("fileui.view", v);
  } catch (e) {}
  renderContent();
}
$("#modalClose").addEventListener("click", closeModal);
$("#modal").addEventListener("click", function (e) {
  if (e.target.id === "modal") closeModal();
});
$("#modalOpen").addEventListener("click", function () {
  var u = $("#modal").dataset.url;
  if (u) window.open(u, "_blank", "noopener");
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeModal();
  if (e.key === "/" && document.activeElement !== $("#q")) {
    e.preventDefault();
    $("#q").focus();
  }
});

/* ---- footer：保留原 index.js 的 server 署名 ---- */
function renderFoot() {
  var f = $("#foot");
  if (!f) return;
  f.textContent = "";
  f.appendChild(el("span", null, "Node.js " + (DIR.node || "")));
  f.appendChild(el("span", null, "/"));
  var a = el("a", null, "http-server");
  a.href = "https://github.com/http-party/http-server";
  a.target = "_blank";
  a.rel = "noopener";
  f.appendChild(a);
  f.appendChild(el("span", null, "/"));
  f.appendChild(el("span", null, "server running @ " + (DIR.host || "")));
}

/* ---- init ---- */
(function init() {
  try {
    var v = localStorage.getItem("fileui.view");
    if (v === "grid" || v === "list") state.view = v;
  } catch (e) {}
  if (!DIR.uploadUrl && $("#btnUpload")) $("#btnUpload").remove();
  $("#sourceTag").textContent = DIR.host || "http-server";
  $("#viewList").classList.toggle("on", state.view === "list");
  $("#viewGrid").classList.toggle("on", state.view === "grid");
  render();
  renderFoot();
})();
`;
