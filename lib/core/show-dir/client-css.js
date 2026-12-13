'use strict';

// 文件列表页面的完整样式（深色 / 浅色主题 + 响应式）
// 从 index.js 拆出，index.js 只保留服务端逻辑
module.exports = String.raw`
/* SECTION: tokens -- 默认亮色，未手动设置时跟随系统 */
:root,
html[data-theme="light"] {
  --bg: #f4f6fa;
  --bg-soft: #fff;
  --panel: #fff;
  --panel-2: #f7f9fc;
  --line: #e2e7ef;
  --line-soft: #eef1f6;
  --text: #1c2430;
  --muted: #66738a;
  --dim: #8b97aa;
  --accent: #2563eb;
  --accent-soft: rgba(37, 99, 235, 0.1);
  --shadow: 0 18px 45px rgba(24, 40, 70, 0.12);
  --ok: #3ecf8e;
  --warn: #f0b44c;
  --radius: 12px;
}
/* 未手动切换主题时，跟随系统暗色偏好 */
@media (prefers-color-scheme: dark) {
  html:not([data-theme]) {
  --bg: #0f1218;
  --bg-soft: #151a23;
  --panel: #171d27;
  --panel-2: #1d2532;
  --line: #252e3d;
  --line-soft: #1e2632;
  --text: #e7ecf3;
  --muted: #8b97aa;
  --dim: #67738a;
  --accent: #4d8dff;
  --accent-soft: rgba(77, 141, 255, 0.14);
  --shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
    --ok: #3ecf8e;
    --warn: #f0b44c;
    --radius: 12px;
  }
}
html[data-theme="dark"] {
  --bg: #0f1218;
  --bg-soft: #151a23;
  --panel: #171d27;
  --panel-2: #1d2532;
  --line: #252e3d;
  --line-soft: #1e2632;
  --text: #e7ecf3;
  --muted: #8b97aa;
  --dim: #67738a;
  --accent: #4d8dff;
  --accent-soft: rgba(77, 141, 255, 0.14);
  --shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
  --ok: #3ecf8e;
  --warn: #f0b44c;
  --radius: 12px;
}
* {
  box-sizing: border-box;
}
html,
body {
  margin: 0;
  padding: 0;
}
body {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family:
    -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
button,
input,
select {
  font: inherit;
  color: inherit;
}
button {
  cursor: pointer;
}
a {
  color: var(--accent);
}

/* SECTION: layout */
.app {
  max-width: 1180px;
  margin: 0 auto;
  padding: 22px 20px 44px;
  min-width: 0;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.logo {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  flex: 0 0 auto;
  background: linear-gradient(140deg, #4d8dff, #7a5cff);
  display: flex;
  align-items: center;
  justify-content: center;
}
.logo svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: #fff;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.brand h1 {
  font-size: 16px;
  margin: 0;
  font-weight: 600;
  letter-spacing: 0.2px;
  white-space: nowrap;
}
.brand span {
  font-size: 12px;
  color: var(--dim);
  white-space: nowrap;
}
.spacer {
  flex: 1 1 auto;
  min-width: 0;
}
.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--panel);
  color: var(--text);
  font-size: 13px;
  transition: 0.15s ease;
  white-space: nowrap;
}
.btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.btn.primary {
  background: var(--accent);
  border-color: transparent;
  color: #fff;
}
.btn.primary:hover {
  filter: brightness(1.08);
  color: #fff;
}
.btn.icon {
  width: 40px;
  padding: 0;
  justify-content: center;
}
.btn svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* SECTION: panel */
.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  overflow: hidden;
}
.pathbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line-soft);
}
.crumbs {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1 1 260px;
  min-width: 0;
  flex-wrap: wrap;
}
.crumb {
  border: 0;
  background: none;
  padding: 5px 8px;
  border-radius: 7px;
  color: var(--muted);
  font-size: 13px;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.crumb:hover {
  background: var(--panel-2);
  color: var(--text);
}
.crumb.current {
  color: var(--text);
  font-weight: 600;
}
.crumb-sep {
  color: var(--dim);
  font-size: 12px;
  user-select: none;
}
.stats {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: var(--dim);
  white-space: nowrap;
  flex-wrap: wrap;
}
.stats b {
  color: var(--muted);
  font-weight: 600;
}

.toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line-soft);
  background: var(--panel-2);
}
.search {
  position: relative;
  flex: 1 1 210px;
  min-width: 0;
  display: flex;
  align-items: center;
}
.search svg {
  position: absolute;
  left: 11px;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--dim);
  stroke-width: 2;
  pointer-events: none;
}
.search input {
  width: 100%;
  min-height: 40px;
  padding: 0 34px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--panel);
  font-size: 14px;
  outline: none;
}
.search input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
/* hide browser native search clear button (the second "x"),
keep only the custom .clear button defined below */
.search input::-webkit-search-cancel-button,
.search input::-webkit-search-decoration,
.search input::-webkit-search-results-button,
.search input::-webkit-search-results-decoration {
  -webkit-appearance: none;
  appearance: none;
  display: none;
  width: 0;
  height: 0;
  margin: 0;
  border: 0;
}
.search input::-ms-clear,
.search input::-ms-reveal {
  display: none;
  width: 0;
  height: 0;
}
.search .clear {
  position: absolute;
  right: 6px;
  width: 28px;
  height: 28px;
  border: 0;
  background: none;
  border-radius: 6px;
  color: var(--dim);
  display: none;
  align-items: center;
  justify-content: center;
}
.search .clear.on {
  display: flex;
}
.search .clear:hover {
  background: var(--line-soft);
  color: var(--text);
}
.control {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dim);
}
.control select {
  min-height: 40px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--panel);
  font-size: 13px;
  outline: none;
}
.seg {
  display: flex;
  border: 1px solid var(--line);
  border-radius: 9px;
  overflow: hidden;
  background: var(--panel);
}
.seg button {
  min-height: 38px;
  min-width: 40px;
  padding: 0 10px;
  border: 0;
  background: none;
  color: var(--dim);
  display: flex;
  align-items: center;
  justify-content: center;
}
.seg button svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.seg button.on {
  background: var(--accent-soft);
  color: var(--accent);
}
.seg button + button {
  border-left: 1px solid var(--line);
}

/* SECTION: list */
.list-head,
.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 104px 148px 104px;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
}
.list-head {
  height: 40px;
  font-size: 11px;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--dim);
  border-bottom: 1px solid var(--line-soft);
}
.list-head button {
  border: 0;
  background: none;
  padding: 0;
  text-align: left;
  color: inherit;
  font-size: inherit;
  letter-spacing: inherit;
}
.list-head button:hover {
  color: var(--text);
}
.list-head button.active {
  color: var(--accent);
}
.list-head .right {
  text-align: right;
}
.row {
  min-height: 52px;
  border-bottom: 1px solid var(--line-soft);
  transition: background 0.12s ease;
}
.row:last-child {
  border-bottom: 0;
}
.row:hover {
  background: var(--panel-2);
}
.name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.badge {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.2px;
  text-transform: uppercase;
  background: var(--panel-2);
  color: var(--muted);
  border: 1px solid var(--line);
}
.badge.dir {
  background: var(--accent-soft);
  border-color: transparent;
  color: var(--accent);
}
.name-btn {
  border: 0;
  background: none;
  padding: 4px 0;
  text-align: left;
  min-width: 0;
  color: var(--text);
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.name-btn:hover {
  color: var(--accent);
}
.name-wrap {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.name-wrap .sub {
  font-size: 11px;
  color: var(--dim);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: none;
}
.dim {
  color: var(--dim);
  font-size: 12.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.right {
  text-align: right;
}
.row-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.mini {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dim);
}
.mini:hover {
  background: var(--panel);
  border-color: var(--line);
  color: var(--accent);
}
.mini svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* SECTION: grid */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 12px;
  padding: 16px;
}
.card {
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--panel-2);
  padding: 14px 12px;
  min-height: 118px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  transition: 0.14s ease;
  text-align: left;
}
.card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}
.card .badge {
  width: 38px;
  height: 38px;
}
.card .cname {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-all;
}
.card .cmeta {
  font-size: 11px;
  color: var(--dim);
  margin-top: auto;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* SECTION: states */
.state {
  padding: 52px 22px;
  text-align: center;
}
.state .ico {
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  border-radius: 16px;
  background: var(--accent-soft);
  display: flex;
  align-items: center;
  justify-content: center;
}
.state .ico svg {
  width: 28px;
  height: 28px;
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.state h2 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
}
.state p {
  margin: 0 auto 18px;
  max-width: 520px;
  color: var(--muted);
  font-size: 13px;
}
.state .actions {
  justify-content: center;
}
.state .note {
  margin-top: 20px;
  text-align: left;
  max-width: 680px;
  margin-left: auto;
  margin-right: auto;
}
.state .note h3 {
  font-size: 12.5px;
  color: var(--muted);
  margin: 0 0 8px;
  font-weight: 600;
}
.state pre {
  margin: 0 0 10px;
  padding: 13px 14px;
  background: var(--panel-2);
  border: 1px solid var(--line);
  border-radius: 9px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.65;
  overflow: auto;
  white-space: pre;
  color: var(--text);
}
.state .tip {
  font-size: 12px;
  color: var(--dim);
  line-height: 1.7;
}
.skeleton {
  padding: 16px;
}
.sk {
  height: 46px;
  border-radius: 9px;
  background: linear-gradient(
    90deg,
    var(--panel-2),
    var(--line-soft),
    var(--panel-2)
  );
  background-size: 200% 100%;
  animation: sk 1.2s ease-in-out infinite;
  margin-bottom: 10px;
}
@keyframes sk {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* SECTION: modal */
.modal {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: none;
  padding: 18px;
  background: rgba(6, 10, 18, 0.72);
  backdrop-filter: blur(3px);
}
.modal.open {
  display: flex;
  align-items: center;
  justify-content: center;
}
.modal-box {
  width: min(880px, 100%);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: var(--shadow);
}
.modal-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line-soft);
}
.modal-head .title {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.modal-body {
  padding: 14px;
  overflow: auto;
  min-height: 120px;
  background: var(--bg-soft);
}
.modal-body img,
.modal-body video {
  max-width: 100%;
  max-height: 64vh;
  display: block;
  margin: 0 auto;
  border-radius: 8px;
}
.modal-body audio {
  width: 100%;
}
.modal-body iframe {
  width: 100%;
  height: 66vh;
  border: 0;
  border-radius: 8px;
  background: #fff;
}
.modal-body pre {
  margin: 0;
  padding: 14px;
  background: var(--panel-2);
  border: 1px solid var(--line);
  border-radius: 9px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  overflow: auto;
  max-height: 62vh;
  white-space: pre-wrap;
  word-break: break-word;
}
.modal-meta {
  font-size: 12px;
  color: var(--dim);
  padding: 10px 14px;
  border-top: 1px solid var(--line-soft);
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

/* SECTION: toast */
.toast {
  position: fixed;
  left: 50%;
  bottom: 26px;
  transform: translate(-50%, 20px);
  background: var(--panel-2);
  border: 1px solid var(--line);
  color: var(--text);
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  opacity: 0;
  pointer-events: none;
  transition: 0.22s ease;
  z-index: 80;
  box-shadow: var(--shadow);
  max-width: 88vw;
  text-align: center;
}
.toast.on {
  opacity: 1;
  transform: translate(-50%, 0);
}

/* SECTION: footer */
.foot {
  margin-top: 14px;
  padding: 0 4px;
  font-size: 11.5px;
  color: var(--dim);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.foot a {
  color: var(--dim);
  text-decoration: none;
}
.foot a:hover {
  color: var(--accent);
}

/* SECTION: responsive */
@media (max-width: 720px) {
  .app {
    padding: 16px 12px 34px;
  }
  .brand span {
    display: none;
  }
  .list-head {
    display: none;
  }
  .row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: 0 12px;
    min-height: 56px;
  }
  .row .size-cell,
  .row .time-cell {
    display: none;
  }
  .name-wrap .sub {
    display: block;
  }
  .grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
    padding: 12px;
  }
  .control .label {
    display: none;
  }
  .stats {
    font-size: 11.5px;
    gap: 10px;
  }
  .search input,
  .control select {
    font-size: 16px;
  }
  .state pre {
    font-size: 11px;
  }
}
`;
