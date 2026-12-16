<p align="center">
  <img src="./eowarden.svg" width="440" alt="eowarden" />
</p>

<p align="center">
  A self-hosted, Bitwarden-compatible password vault for Tencent EdgeOne Makers
</p>
<p align="center">
  <a href="./README_ZH.md">简体中文</a> ·
  <a href="#deploy-on-edgeone-makers">Deployment</a> ·
  <a href="./LICENSE">LGPL-3.0</a>
</p>

**eowarden** brings [NodeWarden](https://github.com/shuaiplus/nodewarden) to EdgeOne Makers. Use the included web vault or connect a Bitwarden client to your own HTTPS domain. Cloud Functions handle the API, PostgreSQL stores vault records, and Blob stores encrypted files.

## Where your data lives

| Data | Storage |
| --- | --- |
| Accounts, encrypted vault items and folders | Makers PostgreSQL |
| Encrypted text Sends, file metadata, access limits and expiry dates | PostgreSQL, `sends` table |
| Attachments and encrypted Send files | Project Blob store `nodewarden-files` |

The web vault encrypts Send text and files before upload. A file Send uses the Blob key `sends/<sendId>/<fileId>`. When moving to a new Makers project, migrate the Blob objects as well as the database.

This port supports manual backup export. Scheduled backups, full server restores and real-time push sync are still pending. Use manual sync to fetch changes on another device.

## Deploy on EdgeOne Makers

You need a Makers project with Cloud Functions, PostgreSQL and Blob access. Use a **dedicated database**. The [Makers migration](./migrations/makers.sql) changes permissions on all tables in the `public` schema.

### 1. Configure the project

Fork this repository and connect the fork to your Makers project. Select `main` for production. [edgeone.json](./edgeone.json) sets the build command to `npm run build:makers` and the output directory to `dist`.

Bind the database with the alias `NW_PG`. Check that Makers has injected `NW_PG_URL` and `NW_PG_SECRET_KEY`. Set these additional production variables in the project settings.

| Variable | Value |
| --- | --- |
| `JWT_SECRET` | A random signing secret of at least 32 characters |
| `FIRST_ADMIN_INVITE_CODE` | A separate random invite code for the first administrator |
| `NW_DATABASE_SIGNING_KEY` | 32 random bytes encoded as 64 hexadecimal characters |
| `NODEWARDEN_PUBLIC_ORIGIN` | The public origin, such as `https://vault.example.com`, without a path or trailing slash |

Run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` separately for each secret. Keep the values in the project settings and out of Git.

### 2. Initialize PostgreSQL

1. In a local copy of [0001_init.sql](./migrations/0001_init.sql), remove the opening `PRAGMA` line and replace each `INTEGER` type with `BIGINT`. Run the resulting SQL in the database SQL editor.
2. Run [makers.sql](./migrations/makers.sql) to install the signed `nw_execute` function and its permissions.
3. Replace `<NW_DATABASE_SIGNING_KEY>` below with the same 64 hex characters used in the production variable. Run the statement once in the SQL editor.

```sql
INSERT INTO public.nw_database_signing_key (singleton, key_value)
VALUES (TRUE, decode('<NW_DATABASE_SIGNING_KEY>', 'hex'))
ON CONFLICT (singleton) DO NOTHING;
```

### 3. Register and connect

Deploy the configured project. Open `/api/config` on your public domain and check that `environment.vault` matches the origin in your browser. Register the first account with `FIRST_ADMIN_INVITE_CODE`. That account becomes the administrator.

In a Bitwarden client, select **Self-hosted** and enter the same origin as the server URL. If registration returns `Forbidden origin` after a domain change, update `NODEWARDEN_PUBLIC_ORIGIN` and redeploy.

## Build locally

Use the Node.js version in [.node-version](./.node-version).

```sh
git clone https://github.com/wxory/eowarden.git
cd eowarden
npm ci
npm run build:makers
```

The build generates the web vault in `dist/` and the Cloud Functions handler in `build/makers-handler.mjs`.

## Credits and license

Based on [NodeWarden](https://github.com/shuaiplus/nodewarden) by shuaiplus and its contributors. Thanks to [Bitwarden](https://bitwarden.com/) for the clients and [Vaultwarden](https://github.com/dani-garcia/vaultwarden) for the server reference. eowarden is an independent community project licensed under [LGPL-3.0](./LICENSE).
