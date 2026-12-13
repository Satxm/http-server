# http-server 上传补丁（14.x）

给 http-server 的目录列表加一个能用的文件上传端点，并且**上传后保留文件原本的修改日期**。

---

## 一、原来的 404 是怎么回事

```
[2026/12/13 17:13:05]  "POST /upload" Error (404): "Not found"
```

问题不在改过的 `show-dir/index.js`，而在 http-server 自己的 `lib/core/index.js`。它的处理顺序是：

```
请求进来 → URL / 越界校验 → ★ 方法不是 GET/HEAD → status[405] + next()
         → fs.stat → 是目录才 showDir(opts, stat)(req, res)
```

`status[405]` 只做 `res.statusCode = 405; next()`，没有 `res.end()`，于是请求继续落到 union 的
"没有任何处理器" 分支，最终以 `Error (404): "Not found"` 收尾。

**结论：show-dir 只在 GET 一个已存在目录时才被调用，写在里面的 POST /upload 分支永远进不去。**

## 二、修复方式

上传逻辑整体搬到 **core 层**，在方法白名单**之前**拦截 `/upload`：

```js
// lib/core/index.js
const createUpload = require('./upload');                       // ①
opts.uploadEndpoint = createUpload(options, path.resolve(dir), opts.baseDir); // ②

if (opts.uploadEndpoint && pathname === opts.uploadEndpoint.url) {   // ③
  opts.uploadEndpoint.handle(req, res);
  return;
}
if (req.method && (req.method !== 'GET' && req.method !== 'HEAD')) { ... }
```

`show-dir/index.js` 里的上传实现全部删掉（**334 行 → 127 行**），只保留一行：从 core 建好的
`opts.uploadEndpoint` 取同一个 URL 给前端按钮用，两处不可能再算歪。

## 三、文件结构

```
http-server-upload-patch/
├── upload.js              → node_modules/http-server/lib/core/upload.js
├── show-dir/index.js      → .../lib/core/show-dir/index.js      （已剥离上传代码）
├── show-dir/client-js.js  → .../lib/core/show-dir/client-js.js  （上传时带上 lastModified）
├── patch-core-index.js    一键安装（幂等，自动备份）
└── README.md
```

安装：

```powershell
node patch-core-index.js D:\Tools\node\node_modules\http-server
npm i -g formidable@3
:: 重启 http-server
```

脚本会检查 show-dir 的兄弟模块（`render-page.js` / `client-css.js` 等）是否齐全，
缺了只跳过 show-dir 部分、不会把目录页搞崩；也可显式加 `--keep-show-dir` 跳过。

## 四、保留原始修改日期

**multipart/form-data 协议本身不携带文件修改时间**，浏览器不会主动发 `mtime`。所以分两步：

前端（`client-js.js` 的 `doUpload`）把每个文件的 `File.lastModified` 打成 JSON 映射一起上传：

```js
var mtimes = {};
files.forEach(function (f) {
  fd.append("uploads", f, f.name);
  if (f.lastModified) mtimes[f.name] = f.lastModified;   // { "a.png": 1614834367000 }
});
fd.append("mtimes", JSON.stringify(mtimes));
```

服务端（`upload.js`）落盘后用 `fs.utimes` 回写，只改 mtime、不动 atime：

```js
const st = await fsp.stat(newPath);
await fsp.utimes(newPath, st.atime, new Date(ms));
```

几条边界处理：

- 没有 `mtimes` 字段（curl、内置 HTML 表单）→ 跳过，mtime 就是上传时间，不影响上传本身
- 时间戳非法 / 非正数 / 超过「现在 + 1 天」→ 忽略该值，不污染文件
- `mtimes` 是坏 JSON → 整个字段作废，文件照常落地
- 同名覆盖上传 → 覆盖后重新回写，日期仍然是原文件的

成功的响应会带上回写数量，例如 `File uploaded! (mtime kept: 1)`。

> 注意：这样列表页显示的、以及 `dir /T:W` 看到的都是文件原始日期，不再是"刚上传"的时间。

## 五、配置（环境变量）

`lib/core/opts.js` 是白名单解析，CLI 上的 `--uploadDir` 这类未知参数会被丢掉，**用环境变量**：

| 变量                       | 作用                                        | 默认          |
| -------------------------- | ------------------------------------------- | ------------- |
| `UPLOAD_DIR`               | 上传落地根目录（绝对路径）                  | 服务根目录    |
| `UPLOAD_TMP_DIR`           | 临时目录                                    | 同 UPLOAD_DIR |
| `TOKEN`                    | 上传口令（字段 `token` 或头 `x-upload-token`）| 不校验      |
| `MAX_FILE_SIZE`            | 单次上传上限，单位 MB                       | 200           |
| `PATH_REGEXP`              | 子路径校验正则                              | `^[a-zA-Z0-9-_/]*$` |
| `ENABLE_FOLDER_CREATION=1` | 目标目录不存在时自动创建                    | 关闭          |
| `UPLOAD_DISABLED=1`        | 全局关闭上传                                | 开启          |
| `FORMIDABLE_PATH`          | 手动指定 formidable 包路径                  | 自动解析      |

## 六、formidable 找不到怎么办

http-server 常常是全局装的，项目里装的 formidable 不在它的 require 链上。`upload.js` 按 4 条路依次试：

| 顺序 | 来源 | 适用 |
| --- | --- | --- |
| [1] | `upload.js` 自身 require 链 | 装进 http-server 目录 / 装在全局 root（推荐） |
| [2] | `FORMIDABLE_PATH` | 已有装好的副本 |
| [3] | 启动时的当前目录 | 全局 http-server + 项目内 node_modules |
| [4] | http-server 包根 | 兜底 |

全失败返回 501，并把每条路径的**真实错误**分别打出来。

> 别只手动拷 `formidable` 一个文件夹——它还依赖 `@paralleldrive/cuid2`、`dezalgo`、`once`，
> npm 通常把它们提升到了上层 `node_modules`，单拷目录必然缺依赖。

## 七、实测结果

干净环境（http-server 14.1.1 + formidable 3.5.4 + Node 24）：

```
1)  GET /                200  uploadUrl=/upload，前端已含 lastModified 逻辑
2)  带 mtime 上传        200  "File uploaded! (mtime kept: 1)"  盘上 mtime = 2021-03-04T05:06:07.000Z  ✅
3)  不带 mtime 上传      200  mtime 回退为上传时间              ✅
4)  未来时间戳           200  该值被忽略，文件时间未被污染      ✅
5)  子目录 + mtime       200  落到 docs/，mtime 一致            ✅
6)  同名覆盖             200  内容已替换，mtime 仍为原始值      ✅
7)  路径穿越 ../escape   400  "Invalid path!"，无逃逸文件       ✅
8)  mtimes 坏 JSON       200  字段作废，文件照常落地            ✅
9)  GET /upload          200  内置表单页正常
10) 列表页显示日期       2021-03-04T05:06:07.000Z  前端也显示原始日期 ✅
```

## 八、快速验证

```bash
curl -F "path=" -F "uploads=@test.txt" http://localhost:8080/upload
# File uploaded!

# 带原始修改时间（毫秒）
curl -F "path=" -F "uploads=@test.txt" -F "mtimes={\"test.txt\":1614834367000}" http://localhost:8080/upload
# File uploaded! (mtime kept: 1)
```

浏览器侧：进任意目录 → 点顶栏「上传」→ 选文件，会 POST 到 `/upload` 并保留原修改日期。
