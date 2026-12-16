# eowarden security policy

## Report a vulnerability

Keep vulnerability details private. Start from the [eowarden security page](https://github.com/wxory/eowarden/security). If GitHub shows **Report a vulnerability**, use it to send a private report.

Otherwise, open a [security contact request](https://github.com/wxory/eowarden/issues/new?template=security_contact.yml). This request is **public**. Use the prefilled title and request a private channel. Wait for a repository maintainer to arrange one before sharing any technical details.

Keep vulnerability details out of public issues, pull requests, screenshots and logs until a fix or mitigation is available.

## What to share privately

- The eowarden commit, affected client or browser, and relevant EdgeOne Makers configuration.
- The affected feature, expected behavior, observed behavior and potential impact.
- Reproduction steps using test accounts and synthetic data.

Remove master passwords, vault contents, tokens, recovery codes, database credentials, signing keys and private Send links from all examples.

## Scope

Reports can cover the web vault, Cloud Functions, authentication, passkeys, two-step login, session handling, account isolation, sync, imports, exports and backups. Reports about PostgreSQL permissions, Blob access, attachments, Send and custom domains are welcome when eowarden code, defaults or deployment instructions contribute to the problem.

Please use a deployment you control for testing. Report issues specific to a third-party service directly to its provider.

## Updates and disclosure

The [main branch](https://github.com/wxory/eowarden/tree/main) is the reference for security fixes. For older or modified deployments, include the exact commit and any relevant local changes in the private report. Coordinate disclosure with the maintainers so users have time to apply a fix or mitigation.
