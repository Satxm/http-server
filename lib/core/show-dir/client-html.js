'use strict';

// <body> 内的页面骨架：顶栏 / 路径条 / 工具栏 / 内容容器 / 预览弹窗 / toast
// 从 index.js 拆出；静态结构，无任何服务端变量
module.exports = String.raw`<div class="app">
  <div class="topbar">
    <div class="brand">
      <div class="logo">
        <svg viewBox="0 0 24 24">
          <path
            d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l1.7 2H18.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z"
          />
        </svg>
      </div>
      <h1>文件列表</h1>
      <span id="sourceTag">索引目录</span>
    </div>
    <div class="spacer"></div>
    <div class="actions">
      <button class="btn" id="btnUpload" type="button" title="上传文件到当前目录">
        <svg viewBox="0 0 24 24">
          <path d="M12 20V8.5" />
          <path d="m7.5 13 4.5-4.5 4.5 4.5" />
          <path d="M5 4.5h14" />
        </svg>
        <span class="btn-label">上传</span>
      </button>
      <input id="uploadInput" type="file" multiple hidden />
      <button class="btn" id="btnReload" type="button">
        <svg viewBox="0 0 24 24">
          <path d="M20 11a8 8 0 1 0-2.3 6.3" />
          <path d="M20 4.5V11h-6.5" />
        </svg>
        刷新
      </button>
      <button
        class="btn icon"
        id="btnTheme"
        type="button"
        title="切换主题"
        aria-label="切换主题"
      >
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4.2" />
          <path
            d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"
          />
        </svg>
      </button>
    </div>
  </div>

  <div class="panel">
    <div class="pathbar">
      <div class="crumbs" id="crumbs"></div>
      <div class="stats" id="stats"></div>
    </div>
    <div class="toolbar">
      <label class="search">
        <svg viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" />
        </svg>
        <input
          id="q"
          type="search"
          placeholder="在当前目录中搜索…"
          autocomplete="off"
          spellcheck="false"
        />
        <button class="clear" id="qClear" type="button" aria-label="清空">
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </label>
      <div class="control">
        <span class="label">排序</span>
        <select id="sort">
          <option value="name">名称</option>
          <option value="time">修改时间</option>
          <option value="size">大小</option>
          <option value="type">类型</option>
        </select>
      </div>
      <div class="control">
        <span class="label">顺序</span>
        <select id="order">
          <option value="asc">升序</option>
          <option value="desc">降序</option>
        </select>
      </div>
      <div class="seg" role="group" aria-label="视图">
        <button id="viewList" class="on" type="button" aria-label="列表">
          <svg viewBox="0 0 24 24">
            <path d="M8 6h13M8 12h13M8 18h13" />
            <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
          </svg>
        </button>
        <button id="viewGrid" type="button" aria-label="网格">
          <svg viewBox="0 0 24 24">
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </svg>
        </button>
      </div>
    </div>
    <div id="content"></div>
  </div>
  <div class="foot" id="foot"></div>
</div>

<div class="modal" id="modal">
  <div class="modal-box">
    <div class="modal-head">
      <div class="title" id="modalTitle"></div>
      <button class="mini" id="modalOpen" type="button" title="新窗口打开">
        <svg viewBox="0 0 24 24">
          <path d="M14 4h6v6" />
          <path d="M20 4 10 14" />
          <path
            d="M19 14.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3.5"
          />
        </svg>
      </button>
      <button class="mini" id="modalClose" type="button" title="关闭">
        <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </div>
    <div class="modal-body" id="modalBody"></div>
    <div class="modal-meta" id="modalMeta"></div>
  </div>
</div>

<div class="toast" id="toast"></div>
`;
