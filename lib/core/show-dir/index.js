'use strict';

const fs = require('fs');
const path = require('path');
const url = require('url');
const status = require('../status-handlers');
const sortFiles = require('./sort-files');

const renderPage = require('./render-page');
const toEntry = require('./to-entry');

const etagModule = require('../etag');
const genEtag = typeof etagModule === 'function' ? etagModule : etagModule.etag;

/* 上传逻辑已整体拆到 ../upload（core 层），这里只借用它算出的端点 URL */
const createUpload = require('../upload');


module.exports = (opts) => {
  // opts are parsed by opts.js, defaults already applied
  const cache = opts.cache;
  const root = path.resolve(opts.root);
  const baseDir = opts.baseDir;
  const handleError = opts.handleError;
  const showDotfiles = opts.showDotfiles;
  const weakEtags = opts.weakEtags;

  // 上传端点 URL：core 层打过补丁时 opts.uploadEndpoint 已存在；
  // 没打补丁（比如单元测试直接调本中间件）就自己建一个，行为保持一致。
  const endpoint = opts.uploadEndpoint || createUpload(opts, root, baseDir);
  const uploadUrl = endpoint ? endpoint.url : null;

  return function middleware(req, res, next) {
    // Figure out the path for the file from the given url
    const parsed = url.parse(req.url);
    const pathname = decodeURIComponent(parsed.pathname);

    const dir = path.normalize(
      path.join(root, path.relative(path.join("/", baseDir), pathname)),
    );

    fs.stat(dir, (statErr, stat) => {
      if (statErr) {
        if (handleError) {
          status[500](res, next, { error: statErr });
        } else {
          next();
        }
        return;
      }

      // files are the listing of dir
      fs.readdir(dir, (readErr, _files) => {
        let files = _files;

        if (readErr) {
          if (handleError) {
            status[500](res, next, { error: readErr });
          } else {
            next();
          }
          return;
        }

        // Optionally exclude dotfiles from directory listing.
        if (!showDotfiles) {
          files = files.filter((filename) => filename.slice(0, 1) !== ".");
        }

        res.setHeader("content-type", "text/html; charset=utf-8");
        if (genEtag) res.setHeader("etag", genEtag(stat, weakEtags));
        res.setHeader("last-modified", new Date(stat.mtime).toUTCString());
        res.setHeader("cache-control", cache);

        /* 以原始（未解码）URL 为基准拼链接，保证带空格/中文的路径不会二次编码 */
        const rawPath = parsed.pathname || "/";
        const selfUrl = /\/$/.test(rawPath) ? rawPath : `${rawPath}/`;

        // 挂载根：baseDir 部署时，面包屑的「根目录」应指回 baseDir 而不是站点根 /
        let mountUrl = path.posix.join("/", baseDir || "/");
        if (!/\/$/.test(mountUrl)) mountUrl += "/";

        // 能否上溯：沿用原有的 root 边界判断，但不再为 .. 额外 stat 一次
        const canUp = path.resolve(dir, "..").slice(0, root.length) === root;
        let parentUrl = null;
        if (canUp) {
          const trimmed = selfUrl.replace(/\/+$/, "");
          const cut = trimmed.lastIndexOf("/");
          parentUrl = (cut <= 0 ? "" : trimmed.slice(0, cut)) + "/";
        }

        function render(dirs, renderFiles, lolwuts) {
          // each entry in the array is a [name, stat] tuple
          const entries = []
            .concat(dirs || [], renderFiles || [], lolwuts || [])
            .filter((t) => t && String(t[0]) !== ".." && String(t[0]) !== ".")
            .map(toEntry);

          const data = {
            url: selfUrl,
            parent: parentUrl,
            root: mountUrl,
            host: req.headers.host || "",
            node: process.version,
            title: pathname,
            entries,
            uploadUrl: uploadUrl,
          };

          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end(renderPage(data));
        }

        sortFiles(dir, files, (lolwuts, dirs, sortedFiles) => {
          // It's possible to get stat errors for all sorts of reasons here.
          // Unfortunately, our two choices are to either bail completely,
          // or just truck along as though everything's cool. In this case,
          // I decided to just tack them on as "??!?" items along with dirs
          // and files.
          //
          // Whatever.
          render(dirs, sortedFiles, lolwuts);
        });
      });
    });
  };
};
