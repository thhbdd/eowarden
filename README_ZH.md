<p align="center">
  <img src="./eowarden.svg" width="440" alt="eowarden" />
</p>

<p align="center">
  部署在腾讯云 EdgeOne Makers 上的自托管密码库，兼容 Bitwarden 客户端
</p>
<p align="center">
  <a href="./README.md">English</a> ·
  <a href="#部署到-edgeone-makers">部署指南</a> ·
  <a href="./LICENSE">LGPL-3.0</a>
</p>

**eowarden** 是 [NodeWarden](https://github.com/shuaiplus/nodewarden) 的 EdgeOne Makers 适配版。你可以直接使用内置网页密码库，也可以在 Bitwarden 客户端中填写自己的 HTTPS 域名。后端 API 运行在云函数中，密码库记录由 PostgreSQL 保存，加密文件由 Blob 保存。

## 数据存在哪里

| 数据 | 存储位置 |
| --- | --- |
| 账号、加密的密码库条目和文件夹 | Makers PostgreSQL |
| 加密的文本 Send、文件元数据、访问次数和过期时间 | PostgreSQL 的 `sends` 表 |
| 密码库附件和加密的 Send 文件 | 项目下的 Blob 存储空间 `nodewarden-files` |

网页端先加密 Send 文本和文件，再上传到服务器。文件 Send 的对象路径为 `sends/<sendId>/<fileId>`。迁移到另一个 Makers 项目时，除了接入数据库，还需要迁移原项目的 Blob 文件。

当前版本支持手动导出备份。定时备份、服务端整库恢复和实时推送仍待适配。跨设备使用时，可在另一台设备上手动同步最新数据。

## 部署到 EdgeOne Makers

项目需要开通云函数、PostgreSQL 和 Blob。请使用**独立数据库**，[Makers 初始化脚本](./db/migrations/0002_makers.sql) 会修改 `public` 模式下所有表的访问权限。

### 1. 关联仓库并接入 Makers PostgreSQL

Fork 本仓库，在 Makers 项目中关联自己的仓库，将生产分支设为 `main`。[edgeone.json](./edgeone.json) 已指定构建命令 `npm run build:makers`、输出目录 `dist`，并将 PostgreSQL 迁移目录声明为 `db/migrations`。

eowarden 支持直接使用 Makers 托管的 PostgreSQL。云函数通过 HTTPS Data API 读写数据。流程参考 [Makers PostgreSQL 官方快速开始](https://makers.edgeone.link/document/postgresql-quick-start)。

1. 在 Makers 工作空间打开「存储 → PostgreSQL」。首次使用时点击「立即申请」，审核通过后即可建库。
2. 点击「创建数据库」，填写名称、选择地域并提交。数据库别名可选。
3. 进入数据库详情，点击「项目绑定 → 绑定项目」，选择同一工作空间下的 eowarden 项目，将**变量前缀**从默认的 `MY_PG` 改为 `NW_PG`，然后点击「绑定」。

在项目设置中确认平台已注入 `NW_PG_URL` 和 `NW_PG_SECRET_KEY`，再添加以下生产环境变量。下一次部署会应用这些变量，并按第 2 节执行数据库迁移。

| 变量名 | 填写内容 |
| --- | --- |
| `JWT_SECRET` | 至少 32 个字符的随机签名密钥 |
| `FIRST_ADMIN_INVITE_CODE` | 首位管理员注册时使用的独立随机邀请码 |
| `NW_DATABASE_SIGNING_KEY` | 32 字节随机值，编码为 64 个十六进制字符 |
| `NODEWARDEN_PUBLIC_ORIGIN` | 浏览器实际访问的地址，例如 `https://vault.example.com`，不带路径和末尾斜杠 |

前三项可分别运行一次 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` 生成。将密钥保存在项目设置中，避免提交到 Git 仓库。

### 2. 初始化 PostgreSQL

首次部署会自动初始化数据库结构。绑定 `NW_PG` 后，Makers 会以数据库所有者的身份，按顺序执行 [db/migrations](./db/migrations) 中可重复执行的迁移脚本：

1. [0001_schema.sql](./db/migrations/0001_schema.sql)：创建表和索引，是由 [0001_init.sql](./migrations/0001_init.sql) 转换得到的 PostgreSQL 版本。
2. [0002_makers.sql](./db/migrations/0002_makers.sql)：补充 Makers 专用列和表，创建带签名校验的 `nw_execute` 函数并设置访问权限。

等待本次部署完成并确认两个迁移脚本均已执行。然后把下面的 `<NW_DATABASE_SIGNING_KEY>` 替换成生产环境变量中相同的 64 个十六进制字符，在数据库的 SQL 编辑器中执行一次。不要把真实密钥提交到 Git 仓库。

```sql
INSERT INTO public.nw_database_signing_key (singleton, key_value)
VALUES (TRUE, decode('<NW_DATABASE_SIGNING_KEY>', 'hex'))
ON CONFLICT (singleton) DO NOTHING;
```

这是唯一需要手工执行的数据库语句。也可以在部署前用 SQL 编辑器按顺序手工执行 `db/migrations` 下的两个文件，再执行上面的密钥语句。

### 3. 注册并连接客户端

完成上述部署和密钥写入后，通过自己的域名打开 `/api/config`，确认 `environment.vault` 与浏览器使用的协议和域名一致。使用 `FIRST_ADMIN_INVITE_CODE` 注册首个账号，该账号会自动成为管理员。

在 Bitwarden 客户端选择「自托管」，服务器地址填写同一个 HTTPS 地址。绑定新域名后，如果注册时报 `Forbidden origin`，请将 `NODEWARDEN_PUBLIC_ORIGIN` 改成新地址并重新部署。

## 本地构建

使用 [.node-version](./.node-version) 指定的 Node.js 版本。

```sh
git clone https://github.com/wxory/eowarden.git
cd eowarden
npm ci
npm run build:makers
```

网页密码库输出到 `dist/`，云函数处理程序生成在 `build/makers-handler.mjs`。

## 致谢与许可

eowarden 基于 shuaiplus 和贡献者开发的 [NodeWarden](https://github.com/shuaiplus/nodewarden)。感谢 [Bitwarden](https://bitwarden.com/) 提供客户端，感谢 [Vaultwarden](https://github.com/dani-garcia/vaultwarden) 提供服务端实现参考。本项目由社区独立维护，采用 [LGPL-3.0](./LICENSE) 许可协议。
