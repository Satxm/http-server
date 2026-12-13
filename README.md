# http-server：一个简单的静态 HTTP 服务器

`http-server` 是一个简单、零配置的命令行静态 HTTP 服务器。它的性能足以支撑生产环境，同时又足够简单、易于改造，适合用于测试、本地开发和教学。

![http-server 运行示例](https://github.com/http-party/http-server/raw/master/screenshots/public.png)

---

## 目录

- [http-server：一个简单的静态 HTTP 服务器](#http-server一个简单的静态-http-服务器)
  - [目录](#目录)
  - [安装](#安装)
    - [免安装直接运行](#免安装直接运行)
    - [全局安装（npm）](#全局安装npm)
    - [全局安装（Homebrew）](#全局安装homebrew)
    - [作为依赖装入你的 npm 包](#作为依赖装入你的-npm-包)
    - [使用 Docker](#使用-docker)
  - [使用](#使用)
  - [可用选项](#可用选项)
  - [魔法文件](#魔法文件)
  - [兜底重定向（catch-all）](#兜底重定向catch-all)
  - [TLS 与 HTTPS](#tls-与-https)
  - [开发](#开发)
  - [已知文档陷阱（实测确认）](#已知文档陷阱实测确认)
  - [本项目附加改动：上传支持](#本项目附加改动上传支持)

---

## 安装

### 免安装直接运行

用 `npx` 可以在不预先安装的情况下直接运行：

```bash
npx http-server [path] [options]
```

### 全局安装（npm）

```bash
npm install --global http-server
```

安装后即可在任意目录的命令行中直接使用 `http-server`。

### 全局安装（Homebrew）

```bash
brew install http-server
```

### 作为依赖装入你的 npm 包

```bash
npm install http-server
```

### 使用 Docker

> 注意：目前没有官方公开镜像，但你可以用仓库自带的 `Dockerfile` 自行构建。

1. 构建镜像

   ```bash
   docker build -t my-image .
   ```

2. 运行容器

   ```bash
   docker run -p 8080:8080 -v "$(pwd):/public" my-image
   ```

上面的例子挂载的是当前工作目录 `./`。如果想服务 `./test`，把 `$(pwd)` 换成 `$(pwd)/test` 即可。

> ⚠️ 原文这里写的是 `"${pwd}:/public"`，但 `pwd` 是命令而不是变量——在 bash 里 `${pwd}` 展开为空，挂载会静默失效。正确写法是 `$(pwd)`（bash/zsh）或 `$PWD`（PowerShell）。

---

## 使用

```bash
http-server [path] [options]
```

`[path]` 的默认值：如果存在 `./public` 目录就服务它，否则服务 `./`。

**启动后访问 <http://localhost:8080> 即可。**

> **注意：** 缓存默认开启（`max-age=3600`）。开发时请加 `-c-1` 关闭缓存，否则改动文件后浏览器可能仍读旧内容。

常用组合：

```bash
http-server . -p 8080 -c-1 -s        # 关缓存 + 静默日志
http-server ./dist -o -c-1           # 启动后自动打开浏览器
http-server -p 0                     # 从 8080 起自动找空闲端口
```

---

## 可用选项

| 选项 | 说明 | 默认值 |
| --- | --- | --- |
| `-p` / `--port` | 指定端口。传 `-p 0` 表示从 8080 开始自动寻找空闲端口；也会读取 `process.env.PORT` | `8080` |
| `-a` | 绑定的监听地址 | `0.0.0.0` |
| `--base-dir` | 见 [已知文档陷阱](#已知文档陷阱实测确认)，命令行上无效 | `/` |
| `-c` | 设置 `cache-control: max-age` 的秒数，例如 `-c10` 表示 10 秒；`-c-1` 关闭缓存 | `3600` |
| `-t` | 连接超时秒数，例如 `-t60` 表示 1 分钟；`-t0` 关闭超时 | `120` |
| `-e` / `--ext` | 请求未带扩展时补上的默认扩展名 | `html` |
| `-g` / `--gzip` | 开启后，若存在 `./public/some-file.js.gz` 且请求接受 gzip，则直接返回压缩版本。若 brotli 同时开启，则优先尝试 brotli | `false` |
| `-b` / `--brotli` | 开启后，若存在 `./public/some-file.js.br` 且请求接受 `br`，则直接返回压缩版本。若 gzip 同时开启，则优先尝试 brotli | `false` |
| `-s` / `--silent` | 抑制日志输出 | — |
| `-U` / `--utc` | 日志时间使用 UTC 格式 | — |
| `--log-ip` | 在日志中记录客户端 IP | `false` |
| `--cors[=headers]` | 通过 `Access-Control-Allow-Origin: *` 开启 CORS；可跟逗号分隔的允许头列表 | `false` |
| `-H` / `--header` | 见 [已知文档陷阱](#已知文档陷阱实测确认)，命令行上无效 | — |
| `-o [path]` | 启动后打开浏览器；可选指定要打开的 URL 路径，例如 `-o /other/dir/` | — |
| `-d` | 见 [已知文档陷阱](#已知文档陷阱实测确认) | — |
| `-i` | 见 [已知文档陷阱](#已知文档陷阱实测确认) | — |
| `-P` / `--proxy` | 把本地无法解析的请求转发到指定 URL，例如 `-P http://someurl.com` | — |
| `--proxy-options` | 以点号嵌套形式给代理传 [选项](https://github.com/http-party/node-http-proxy#options)，例如 `--proxy-options.secure false` | — |
| `--username` | 基本认证用户名；也可用环境变量 `NODE_HTTP_SERVER_USERNAME` | 无 |
| `--password` | 基本认证密码；也可用环境变量 `NODE_HTTP_SERVER_PASSWORD` | 无 |
| `-S` / `--tls` / `--ssl` | 启用 TLS/SSL（HTTPS） | `false` |
| `-C` / `--cert` | TLS 证书文件路径 | `cert.pem` |
| `-K` / `--key` | TLS 私钥文件路径 | `key.pem` |
| `-r` / `--robots` | 自动提供 `/robots.txt`，内容默认为 `User-agent: *` + `Disallow: /` | `false` |
| `--no-dotfiles` | 目录列表中不显示隐藏文件（以 `.` 开头） | 显示 |
| `--mimetypes` | 指定 `.types` 文件路径，自定义 MIME 类型映射 | — |
| `-h` / `--help` | 打印帮助并退出 | — |
| `-v` / `--version` | 打印版本号并退出 | — |

> 基本认证的用户名/密码也可以用环境变量注入，适合 CI / 容器场景，避免把口令写进命令行历史。

---

## 魔法文件

- `index.html`：任何目录请求都会优先返回它。
- `404.html`：文件找不到时返回它。做单页应用（SPA）托管时，可以用它来兜底返回入口页。

---

## 兜底重定向（catch-all）

要实现"所有未命中的路径都回落到首页"（典型的 SPA 路由需求），把服务器自己作为代理目标：

```bash
http-server --proxy http://localhost:8080?
```

注意代理 URL 结尾那个 `?`，它是关键。感谢 [@houston3](https://github.com/houston3) 提供的这个巧妙技巧。

---

## TLS 与 HTTPS

首先确认已正确安装 [openssl](https://github.com/openssl/openssl)，并准备好 `key.pem` 和 `cert.pem`。可以用下面这条命令生成：

```bash
openssl req -newkey rsa:2048 -new -nodes -x509 -days 3650 -keyout key.pem -out cert.pem
```

执行后会问你几个问题。如果你希望这张证书能被系统根证书库或浏览器信任，把 `Common name` 填成 `127.0.0.1`。

这样生成的证书密钥对有效期为 3650 天（约 10 年）。

然后用 `-S` 启用 SSL、`-C` 指定证书启动服务：

```bash
http-server -S -C cert.pem
```

如果你想给私钥加口令，可以在 openssl 命令里用 `-passout` 参数指定（下例口令为 `foobar`）：

```bash
openssl req -newkey rsa:2048 -passout pass:foobar -keyout key.pem -x509 -days 365 -out cert.pem
```

出于安全考虑，服务端只从环境变量 `NODE_HTTP_SERVER_SSL_PASSPHRASE` 读取该口令。

启动成功后的输出大致如下：

```text
Starting up http-server, serving ./ through https

http-server settings:
CORS: disabled
Cache: 3600 seconds
Connection Timeout: 120 seconds
Directory Listings: visible
AutoIndex: visible
Serve GZIP Files: false
Serve Brotli Files: false
Default File Extension: none

Available on:
  https://127.0.0.1:8080
  https://192.168.1.101:8080
  https://192.168.1.104:8080
Hit CTRL-C to stop the server
```

---

## 开发

克隆本仓库后执行：

```bash
npm i
npm start
```

**然后访问 <http://localhost:8080>。**

你应该能看到上面截图里的乌龟图片。示例内容见 `./public` 目录。

---

## 已知文档陷阱（实测确认）

以下三条在 **v14.1.1** 上用真实请求验证过，与官方文档/内置帮助的描述不一致，使用时请以实际行为为准：

1. **`-d` 并不能关闭目录列表。**
   加上 `-d` 后访问 `/`，返回的仍然是完整的目录列表页（与不加时字节数完全一致）。它唯一的可见效果是让启动横幅打印 `Directory Listings: not visible` —— 也就是说横幅的判断逻辑是反的（`argv.d ? 'not visible' : 'visible'`），而 `showDir` 的实际取值没有改变。

2. **`-i` 同理，不能关闭 autoIndex。**
   横幅会显示 `AutoIndex: not visible`，但 `index.html` 的优先索引行为不受影响。

3. **`-H` / `--header` 在命令行上目前无效。**
   虽然 core 的选项解析里存在 `headers` 的别名（`H` / `header` / `headers`），但 `bin/http-server` 组装传给 core 的 options 时并没有带上它。实测 `http-server -H "X-Test: hello"` 后，响应头里**不会**出现 `X-Test`。需要自定义响应头时，请改用 API 方式启动，或在反向代理层（Nginx / Caddy）添加。

4. **`--base-dir` 在命令行上同样无效。**
   实测 `http-server <dir> --base-dir /files` 后，访问 `/files/` 返回 404，访问 `/` 的表现与完全不传该参数时一模一样——说明它被直接忽略了。原因是 `bin/http-server` 组装 options 时根本没有读取 `--base-dir`，所以它在 CLI 这一层就丢了；`lib/core/opts.js` 里的 `baseDir` 只有走编程接口时才用得上。需要挂载子路径时，请改用 Nginx / Caddy 的 `location` 前缀。

> 结论：想真正关闭目录列表或挂载到子路径，v14.1.1 都没有可用的命令行开关，只能走编程接口（`showDir: false` / `baseDir`）或换用其他静态服务器。

---

## 本项目附加改动：上传支持

本仓库的 `lib/core/show-dir` 已改造为带上传能力的目录页，并额外打了一个补丁：

- 上传端点：`POST /upload`（`GET /upload` 返回内置表单页）
- 上传后**保留文件原始修改日期**（前端带 `File.lastModified`，服务端 `fs.utimes` 回写）
- 配置项走环境变量：`UPLOAD_DIR`、`UPLOAD_TMP_DIR`、`TOKEN`、`MAX_FILE_SIZE`、`PATH_REGEXP`、`ENABLE_FOLDER_CREATION`、`UPLOAD_DISABLED`
- 依赖 `formidable@3`

详细说明见 `README-upload-patch.md`。
