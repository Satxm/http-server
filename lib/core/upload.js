'use strict';
/* PATCH: 上传端点从 show-dir 上移到 http-server core 层
 *
 * 根因：http-server 14.x 的 lib/core/index.js 在 GET/HEAD 之前就把 POST 拒掉，
 *      所以写在 show-dir 里的 POST /upload 分支永远不会被调用。
 *      必须在 core/index.js 方法白名单之前插入本模块才能生效。
 */
const path = require('path');
const fsp = require('fs/promises');
const { PassThrough } = require('stream');

const UPLOAD_ENDPOINT = 'upload';

function envBool(v) {
  if (v === undefined || v === null || v === '') return undefined;
  const s = String(v).toLowerCase();
  if (['0', 'false', 'no', 'off'].indexOf(s) !== -1) return false;
  if (['1', 'true', 'yes', 'on'].indexOf(s) !== -1) return true;
  return !!v;
}

function buildUploadConfig(opts, root) {
  const o = opts || {};
  const uploadDir = o.uploadDir || process.env.UPLOAD_DIR || root;
  const uploadTmpDir = o.uploadTmpDir || process.env.UPLOAD_TMP_DIR || uploadDir;
  const pathRegExpSrc = o.pathRegExp || process.env.PATH_REGEXP;
  const off =
    envBool(o.upload) === false ||
    envBool(process.env.UPLOAD_DISABLED) === true ||
    envBool(process.env.UPLOAD_ENABLED) === false;
  return {
    enabled: !off,
    dir: path.resolve(uploadDir),
    tmpDir: path.resolve(uploadTmpDir),
    token: o.token || process.env.TOKEN || false,
    pathMatchRegExp: pathRegExpSrc ? new RegExp(pathRegExpSrc) : /^[a-zA-Z0-9-_/]*$/,
    maxFileSize: (parseInt(o.maxFileSize || process.env.MAX_FILE_SIZE, 10) || 200) * 1024 * 1024,
    enableFolderCreation:
      o.enableFolderCreation !== undefined
        ? !!o.enableFolderCreation
        : envBool(process.env.ENABLE_FOLDER_CREATION) === true,
  };
}

/* ------------------------------------------------------------------ *
 * formidable 解析
 *
 * http-server 经常是全局安装的（npm root -g），upload.js 被拷进
 * <全局 node_modules>/http-server/lib/core/ 里，此时项目里装的
 * formidable 不在这条 require 解析链上，就会报 Cannot find package。
 * 这里按 4 条路依次尝试，并在失败时打印真正有用的排查信息。
 * ------------------------------------------------------------------ */
let incomingFormPromise = null;

function pickCtor(m) {
  if (!m) return null;
  return (
    m.IncomingForm ||
    m.Formidable ||
    (m.default && (m.default.IncomingForm || m.default.Formidable || m.default)) ||
    null
  );
}

function resolveFormidable() {
  const tried = [];

  const push = (label, fn) => {
    try {
      const m = fn();
      const ctor = pickCtor(m);
      if (ctor) return { ctor: ctor, from: label };
      tried.push(label + ' -> 模块已加载但没有 IncomingForm 导出');
    } catch (e) {
      /* 每个候选都记下自己的真实错误，别只报第一条，否则会被 hoist 依赖之类的问题误导 */
      const why = (e && e.code ? e.code + ': ' : '') + (e && e.message ? e.message.split('\n')[0] : String(e));
      tried.push(label + ' -> ' + why);
    }
    return null;
  };

  const { createRequire } = require('module');

  /* 1) 本模块自身的解析链（会覆盖「装进 http-server 目录」「装在全局 root」两种情况） */
  let hit = push('[1] require 自身链路', () => require('formidable'));
  if (!hit) {
    /* 2) 显式指定：FORMIDABLE_PATH 指向 formidable 包目录或其入口文件 */
    const explicit = process.env.FORMIDABLE_PATH;
    if (explicit) {
      const p = path.resolve(explicit);
      hit = push('[2] FORMIDABLE_PATH=' + p, () => require(p));
    } else {
      tried.push('[2] FORMIDABLE_PATH 未设置');
    }
  }
  if (!hit) {
    /* 3) 从当前工作目录解析：全局 http-server + 项目本地 node_modules 的典型场景 */
    const cwd = process.cwd();
    hit = push('[3] cwd=' + cwd, () => createRequire(path.join(cwd, 'noop.js'))('formidable'));
  }
  if (!hit) {
    /* 4) 从 http-server 包根的上一级（全局 root）解析 */
    const pkgRoot = path.resolve(__dirname, '..', '..'); // .../node_modules/http-server
    hit = push('[4] http-server 包根=' + pkgRoot, () =>
      createRequire(path.join(pkgRoot, 'noop.js'))('formidable'));
  }

  if (hit) return hit;

  const hint = [
    'formidable 没找到，上传功能无法工作。',
    '排查：',
    tried.map((t) => '  - ' + t).join('\n'),
    '解决办法（任选其一）：',
    '  A. 装到 http-server 所在的全局目录：npm i -g formidable@3   （npm root -g 可确认该目录）',
    '  B. 在项目里装好后告诉脚本它在哪：set FORMIDABLE_PATH=<项目>\\node_modules\\formidable',
    '  C. 拷进 http-server 目录：xcopy /E /I <源>\\node_modules\\formidable "<npm root -g>\\http-server\\node_modules\\formidable"',
    '  （注意：formidable 自带 cuid2 / dezalgo / once 三个依赖，单独拷目录要连它们的依赖一起拷，',
    '    所以 A 或 C 里用 npm 安装最稳，别只拷顶层那一个文件夹）',
  ].join('\n');
  const out = new Error(hint);
  throw out;
}

function loadIncomingForm() {
  if (!incomingFormPromise) {
    incomingFormPromise = (async () => {
      const hit = resolveFormidable();
      console.log('[upload] formidable 来自 ' + hit.from);
      return hit.ctor;
    })().catch((err) => {
      incomingFormPromise = null; // 失败后允许下次重试（补装完不用重启也能生效）
      throw err;
    });
  }
  return incomingFormPromise;
}

function asList(v) {
  if (!v) return [];
  return Array.isArray(v) ? v.filter(Boolean) : [v];
}

async function cleanupUploads(files) {
  for (const file of asList(files)) {
    if (!file.filepath) continue;
    try { await fsp.unlink(file.filepath); } catch (e) { console.log('Error removing temp file! ' + file.filepath + ' ' + e); }
  }
}

function first(v) { return Array.isArray(v) ? v[0] : v; }

function renderUploadForm(actionUrl, maxFileSize) {
  return [
    '<!doctype html><html><head><meta charset=utf-8><title>Upload</title></head><body>',
    '<form method=post enctype=multipart/form-data>',
    'Files: <input type=file name=uploads multiple><br>',
    'Upload path: <input type=text name=path value=""><br>',
    '<input type=submit value=Upload>',
    '</form>',
    '<p><a href=./>Back to directory listing</a></p>',
    '<p>Limit: ' + Math.round(maxFileSize / 1024 / 1024) + ' MB</p>',
    '</body></html>',
  ].join('');
}

module.exports = function createUpload(options, root, baseDir) {
  const cfg = buildUploadConfig(options, root);
  if (!cfg.enabled) return null;

  const uploadUrl = path.posix.join('/', baseDir || '/', UPLOAD_ENDPOINT).replace(/\/+$/, '');

  async function handle(req, res) {
    /* GET 显示简单表单；POST 走上传 */
    if (String(req.method).toLowerCase() !== 'post') {
      res.statusCode = 200;
      res.setHeader('content-type', 'text/html; charset=utf-8');
      return res.end(renderUploadForm(uploadUrl, cfg.maxFileSize));
    }

    /* ---- 关键点 1：先抢在 await 之前把请求体挂到 PassThrough ----
     * union 的 RoutingStream（即此处的 req）把原始 IncomingMessage 挂在 req.request，
     * 但只 pipe 到自己身上，不会主动重放给后来的监听。
     * 在这里同步 src.pipe(bodyReq) 一次，字节就会被缓冲到 bodyReq 里，
     * 等 formidable.parse(bodyReq) 时 attach 监听就能正常读到完整体。
     * 同时给 bodyReq 加上 headers/method/url，让 formidable 当作 IncomingMessage 用。 */
    const src = req.request || req;
    const bodyReq = new PassThrough();
    bodyReq.headers = req.headers;
    bodyReq.method = req.method;
    bodyReq.url = req.url;
    src.pipe(bodyReq);

    let IncomingForm;
    try {
      IncomingForm = await loadIncomingForm();
    } catch (err) {
      console.log('[upload] ' + err.message);
      res.statusCode = 501;
      res.setHeader('content-type', 'text/plain; charset=utf-8');
      return res.end(err.message);
    }

    const form = new IncomingForm({
      uploadDir: cfg.tmpDir,
      multiples: true,
      maxFileSize: cfg.maxFileSize,
    });

    let fields = {};
    let files = {};
    try {
      const parsed = await form.parse(bodyReq);
      fields = parsed[0] || {};
      files = parsed[1] || {};
    } catch (err) {
      console.log(new Date().toUTCString() + ' - Error parsing form data: ' + err.message);
      res.statusCode = 400;
      return res.end('Error parsing form data! ' + err.message);
    }

    const token = first(fields.token) || req.headers['x-upload-token'];
    if (cfg.token && token !== cfg.token) {
      res.statusCode = 401;
      await cleanupUploads(files.uploads);
      return res.end('Wrong token!');
    }

    const uploads = asList(files.uploads);
    if (!uploads.length) {
      res.statusCode = 400;
      await cleanupUploads(files.uploads);
      return res.end('No files uploaded!');
    }

    /* ---- 原始修改日期 ----
     * multipart 协议本身不携带文件的 mtime，浏览器也不会主动发；
     * 由前端把 File.lastModified 打成 JSON 映射放在 mtimes 字段里带上来。
     * 结构：{ "文件名": 毫秒时间戳 }。没有这个字段（比如用 curl 或内置表单）
     * 就跳过，落盘时间即为上传时间。 */
    let mtimes = {};
    try {
      const raw = first(fields.mtimes);
      if (raw) mtimes = JSON.parse(raw) || {};
    } catch (e) {
      mtimes = {};
    }
    /* 只接受合理值：正数、不超过「现在 + 1 天」的容错上限，避免把时间戳写成垃圾值 */
    const maxAcceptable = Date.now() + 24 * 3600 * 1000;

    let targetPath = cfg.dir;
    const sub = first(fields.path);
    if (typeof sub === 'string' && sub !== '') {
      if (!sub.match(cfg.pathMatchRegExp)) {
        res.statusCode = 400;
        await cleanupUploads(uploads);
        return res.end('Invalid path!');
      }
      targetPath = path.resolve(path.join(cfg.dir, sub));
      /* 兜底：解析后仍必须落在上传根目录内（防 ../ 与绝对路径逃逸） */
      if (targetPath !== cfg.dir && targetPath.indexOf(cfg.dir + path.sep) !== 0) {
        res.statusCode = 400;
        await cleanupUploads(uploads);
        return res.end('Invalid path!');
      }
    }

    try {
      await fsp.stat(targetPath);
    } catch (e) {
      if (!cfg.enableFolderCreation) {
        res.statusCode = 400;
        await cleanupUploads(uploads);
        return res.end('Path does not exist!');
      }
      try {
        await fsp.mkdir(targetPath, { recursive: true });
      } catch (e2) {
        res.statusCode = 500;
        await cleanupUploads(uploads);
        return res.end('Error creating target path! ' + e2.message);
      }
    }

    let count = 0;
    let stamped = 0;
    for (const file of uploads) {
      const name = path.basename(file.originalFilename || file.newFilename || 'unnamed');
      const newPath = path.join(targetPath, name);
      let ok = false;
      try {
        await fsp.rename(file.filepath, newPath);
        ok = true;
      } catch (err) {
        try {
          if (err.code === 'EXDEV') {
            await fsp.copyFile(file.filepath, newPath);
            await fsp.unlink(file.filepath);
          } else {
            /* Windows: 目标已存在 → EPERM；先 rm 再 rename（覆盖） */
            await fsp.rm(newPath, { force: true });
            await fsp.rename(file.filepath, newPath);
          }
          ok = true;
        } catch (err2) {
          console.log('Error moving temporary file to target path! ' + err2);
        }
      }
      if (!ok) { await cleanupUploads(file); continue; }
      count++;

      /* 回写原始修改日期（atime 保持不动，只改 mtime） */
      const ms = Number(mtimes[name]);
      if (Number.isFinite(ms) && ms > 0 && ms <= maxAcceptable) {
        try {
          const st = await fsp.stat(newPath);
          await fsp.utimes(newPath, st.atime, new Date(ms));
          stamped++;
        } catch (e3) {
          console.log('[upload] 设置修改日期失败 ' + name + ': ' + e3.message);
        }
      }
      console.log(new Date().toUTCString() + ' - File uploaded ' + newPath);
    }

    res.statusCode = count ? 200 : 500;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    if (!count) return res.end('Upload failed, see server log.');
    const msg = (count > 1 ? count + ' files uploaded!' : 'File uploaded!') +
      (stamped ? ' (mtime kept: ' + stamped + ')' : '');
    return res.end(msg);
  }

  return { cfg: cfg, url: uploadUrl, handle: handle };
};
