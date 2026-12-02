'use strict';

const he = require('he');

const css = require('./client-css');
const bodyHtml = require('./client-html');
const clientJs = require('./client-js');
const jsonForScript = require('./json-for-script');

// 组装完整的目录列表页面 HTML（纯函数，不碰 req/res）
// data: { url, parent, root, host, node, title, entries }
module.exports = function renderPage(data) {
  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>目录 ${he.encode(data.title)}</title>`,
    '<meta name="robots" content="noindex">',
    '<link rel="shortcut icon " type="images/x-icon" href="/favicon.ico">',
    '<link rel="shortcut icon " type="images/png" href="/favicon.png">',
    `<style>${css}</style>`,
    // 主题提前落地，避免进入页面时闪一下深色
    '<script>(function(){try{var t=localStorage.getItem("fileui.theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();</script>',
    '</head>',
    '<body>',
    bodyHtml,
    `<script>var DIR = ${jsonForScript(data)};</script>`,
    `<script>${clientJs}</script>`,
    '</body>',
    '</html>',
  ].join('\n');
};
