# PWA Kit Extensibility Storefront

This Salesforce B2C Commerce storefront extends the Retail React App through PWA Kit Template Extensibility. It keeps the upstream application as its base while adding project-specific routing, SSR integrations, storefront configuration, and translations.

The base template is Retail React App 11.0.0 with PWA Kit 3.22.0 and Commerce SDK React 6.0.0. For upgrades, review the copied SSR and app-provider overrides against the new template alongside the dependency change. The routes override consumes upstream `getDynamicRoutes` so feature-gated routes follow the template.

The main and vendor bundle budgets follow the Retail React App 11 baseline. This increases the previous budgets to accommodate the upgraded template; it does not represent a bundle-size optimization. Run `npm run test:max-file-size` to verify the production bundles against the limits in `package.json`.

## Requirements

- Node 22.9 or later on major 22, or Node 24
- npm 11.19
- Access to a compatible Salesforce B2C Commerce instance for live storefront data

## Local development

Install the locked dependency tree and start the development server:

```sh
nvm install
nvm use
npm ci
npm start
```

The checked-in `.nvmrc` selects the latest installed Node 24 release. npm rejects install, CI, and script commands when the active Node version is outside the supported range in `package.json`; the package metadata separately pins the expected npm release.

GitHub Actions runs the full tests and production build on Node 24 for pull requests and pushes to `main`, excluding Markdown-only changes. To check the supported Node 22 minimum too, manually dispatch `CI` with `compatibility` enabled. Run that compatibility check before a release or a change to the supported runtime range. Both paths install the locked dependencies with `npm ci`.

The storefront listens on `http://localhost:3000` by default.

Storefront and site settings live in `config/default.js` and `config/sites.js`. Supply private SLAS client secrets and optional integration keys through environment variables. Never commit those values.

To send an additional `X-Secret-Header` on outbound private-client SLAS proxy requests, set `SLAS_PRIVATE_CLIENT_PROXY_SECRET` in the server environment. The proxy replaces any caller-supplied value and removes the header when the variable is empty or unset.

### Environment configuration

`npm start` loads local environment variables from git-ignored `.env` files before starting the dev server. Copy `.env.example` and fill in what you need.

- `.env` is always loaded; put `DEPLOY_TARGET` here to choose the default target for a bare `npm start` (e.g. `sbx`; an unset target resolves to `config/default.js`).
- `.env.<DEPLOY_TARGET>` is overlaid on top for target-specific values, so each backend can supply its own private SLAS client secret.

`${VAR}` references expand from your shell environment, so a secret like the SLAS client secret is referenced by name and never has to live in a file:

```sh
# .env
DEPLOY_TARGET=sbx

# .env.<target> (the var name embeds that target's backing instance)
PWA_KIT_SLAS_CLIENT_SECRET=${SLAS_PRIVATE_CLIENT_SECRET_<instance>}
```

Shell values take precedence over local files except for `PWA_KIT_SLAS_CLIENT_SECRET`, `PWA_KIT_NOTIFY_SLAS_CLIENT_ID`, and `PWA_KIT_NOTIFY_SLAS_CLIENT_SECRET`. For those keys a nonempty file value wins so a stale export cannot select credentials for the wrong backend. The target file overrides the base file. See [Switching backend instances](#switching-backend-instances) for the token-cache caveat.

### Switching backend instances

The shopper login SDK caches its SLAS access and refresh tokens in the browser keyed by the storefront's site ID, not by the backend instance. If you repoint the dev server at a different B2C Commerce instance while reusing the same browser profile, and both configs share a site ID, the SDK keeps sending the previous instance's cached token. That token is valid but belongs to the wrong instance, so Shopper API calls proxied through `/mobify/proxy/api` return `403 Forbidden` while the page itself still loads.

To recover, clear site data for `http://localhost:3000` (DevTools > Application > Clear site data) and reload, which mints a fresh token for the current instance; using a separate browser profile per instance avoids the collision entirely. A `403` here means a valid token aimed at the wrong instance, which is distinct from a `401`, which means a genuine authentication failure worth investigating on its own.

## Project structure

- `overrides/` contains components, pages, routes, static assets, and SSR behavior layered onto the Retail React App
- `config/` contains storefront, site, proxy, and Managed Runtime settings
- `translations/` contains source message catalogs; see [the localization guide](translations/README.md)
- `worker/` contains the Managed Runtime worker entry point

## Verification

Run `npm run check:public-docs` to check public Markdown and deployment CLI source for recognizable installation identifiers. The provided commit hook checks staged content, and a separate CI workflow covers documentation-only changes. Follow the [project guidance](AGENTS.md) to install the checker without replacing existing hooks. Use generic examples and keep installation details in private operational records; the guidance describes that boundary and the guard's limits.

Run the supported checks before committing:

```sh
npm run lint
npm test
npm run build
```

The build refreshes and compiles the translation catalogs before producing the deployment bundle. Commit changes to the source catalogs in `translations/` alongside the source or dependency updates that produced them. CI fails if the build changes tracked catalogs; run `npm run build-translations` and commit the refreshed files to resolve that failure.

The version-scoped `compression@<1.8.2` override replaces vulnerable copies, including PWA Kit development tooling's exact pin, with the patched release for [premature-response-close memory leaks](https://github.com/advisories/GHSA-vc2v-76pw-4v95). Remove the override when upstream dependencies no longer require affected versions and the regenerated lockfile remains patched.

The `body-parser`, `ip-address`, and version-scoped Zod overrides patch [compressed-body denial of service](https://github.com/advisories/GHSA-27r3-jxmh-p828), [IPv6 zone-identifier processing](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5), and [oversized collection validation](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). The Puppeteer override brings Lighthouse's browser tooling onto a Zod-compatible patched dependency tree. Review these overrides when upgrading upstream tooling; do not replace older Zod major versions indiscriminately.

### Transactional email

Password reset uses a signed SLAS callback. Before deployment, install the `app_pwakit_base` cartridge and its [notification metadata](https://github.com/SalesforceCommerceCloud/pwa-kit/blob/v3.22.0/packages/template-retail-react-app/cartridges/app_pwakit_base/README.md). Register the reset callback URI on the shopper client. The default path is `/reset-password-callback` and `RESET_PASSWORD_CALLBACK_URI` can override it. Provision a separate private client scoped to `c_pwakit_notify`. Set `PWA_KIT_NOTIFY_SLAS_CLIENT_ID` and the server-only `PWA_KIT_NOTIFY_SLAS_CLIENT_SECRET` for each target. Verify delivery and the reset link with a test shopper before rollout. Passwordless login, guest order lookup, and registration verification remain disabled.

### Storefront overrides

Run `npm ci` before development. The installation, dev server, and build use `npm run prepare:template` to materialize the installed template's client entry, worker, and static assets. Webpack requires local entry points and a local static tree. The stylesheet comes from the page runtime resolved by the template. These generated files are ignored by Git. Edit the preparation inputs, since the next run replaces generated copies. Active Data uses the template's `ocapi` proxy path.

The template cart reports success before the debounced basket update finishes. [The quantity patch](patches/cart-quantity.patch) makes the input wait for the mutation result and retain the previous quantity after failure. Preparation applies it to a generated page without editing installed dependencies. The version guard requires review on template upgrades. Test a rejected quantity change, then remove the patch, generator step, and custom cart route once the upstream cart handles it correctly.

[The search patch](patches/search-focus.patch) keeps late suggestions from reopening the panel after a shopper submits a search. On mobile, the panel shows saved terms when the suggestions query is idle. Preparation generates the search component from the reviewed template. Remove the patch and its preparation step when the template keeps suggestions closed until the shopper focuses the search field again.

The Retail React App dependency override selects Storefront Next Runtime for the page provider and preserves the Commerce SDK's own runtime version. The custom routes include `/page-viewer/:pageId`, `/test`, and `/product-search`. Shared maintenance pages and multiship are disabled. The sitemap alias `/sitemap.xml` redirects to `/sitemap_index.xml`.

## B2C cartridge upload

`npm run deploy:cartridge` uploads the selected cartridges using the installed [B2C CLI](https://salesforcecommercecloud.github.io/b2c-developer-tooling/cli/code.html). The default is `app_pwakit_base`: it uses `cartridges/app_pwakit_base` when present; otherwise, it resolves the cartridge inside the installed `ccExtensibility.extends` template. Select `--cartridge int_pwakit_hooks` to upload this project's [SCAPI hooks cartridge](cartridges/int_pwakit_hooks/README.md), which must exist locally. Run `npm ci` first for an extensibility project. A storefront build is not required.

Use `--cartridge all` to upload both `app_pwakit_base` and `int_pwakit_hooks` to the same explicit code version. The wrapper resolves both sources and runs the configured preflight once before starting either upload. It then uploads sequentially from each resolved source, supporting an installed template base cartridge alongside local hooks. `--activate` or `--reload` is applied only to the final upload; the CLI performs it after that upload succeeds. A failure stops the remaining work and preserves the failing status. Uploads are not atomic: earlier successful uploads remain, and a failed step may have partially changed remote files. Inspect the remote code version before retrying.

For `--cartridge all --dry-run`, JSON stdout contains `cartridges`, `sources`, `authentication`, `commands`, and `cwd`. The commands are ordered, with activation/reload only on the final command. Single-cartridge previews retain their existing `source` and `command` fields.

Install the CLI with `npm install --global @salesforce/b2c-cli`. Configure named connections such as `sandbox` and `staging` using the CLI's project or shared `dw.json` configuration, with the appropriate hostname for each instance. Project connection files and P12/PFX files are ignored by Git. Keep certificate files and credentials in protected storage.

For `--instance <name>` or an exported `SFCC_INSTANCE`, the wrapper maps a complete exported `WEBDAV_USER_<name>` / `WEBDAV_PASS_<name>` pair to the CLI's `SFCC_USERNAME` / `SFCC_PASSWORD`. For example, a connection named `sandbox` uses `WEBDAV_USER_sandbox` / `WEBDAV_PASS_sandbox` without copying credential values into files. The selected pair overrides generic WebDAV credentials; a partially configured or empty pair fails before upload. If neither variable is present, the CLI uses its native authentication configuration. The connection file still supplies the hostname and optional certificate settings. Dry-run output identifies the selected credential-variable names without printing their values.

`b2c setup inspect` reports native CLI configuration, not the wrapper's effective credential mapping. `--instance` selects a connection declared in a `dw.json` catalog; it does not derive a hostname from the name. Missing hostname and Basic credentials mean those settings have not been resolved, even when unrelated OAuth or MRT credentials appear. Native inspection does not map `WEBDAV_USER_<name>` / `WEBDAV_PASS_<name>`: supply the equivalent `SFCC_USERNAME` / `SFCC_PASSWORD` variables when inspecting that authentication. To inspect overrides that the upload receives through `--server`, set the equivalent `SFCC_SERVER` variable for the inspection command.

Ignored local connection and environment files are not copied into Git worktrees. Use the same protected connection file explicitly with `--config /absolute/path/dw.json` for inspection and upload, or configure a shared native CLI default. The wrapper does not create missing connections. Confirm the resolved hostname and authentication before uploading.

With a configured connection, inspect its hostname and certificate settings, preview the upload, and then upload to an explicit code version:

```sh
b2c setup inspect --instance sandbox
npm run deploy:cartridge -- --instance sandbox --code-version version1 --dry-run
npm run deploy:cartridge -- --instance sandbox --code-version version1
npm run deploy:cartridge -- --instance staging --code-version version1
npm run deploy:cartridge -- --cartridge all --instance staging --code-version version1 --dry-run
npm run deploy:cartridge -- --cartridge all --instance staging --code-version version1
npm run deploy:cartridge -- --cartridge int_pwakit_hooks --instance sandbox --code-version version1 --dry-run
```

Replace `version1` with the reviewed target code version. `--code-version` or an exported `SFCC_CODE_VERSION` is required; the wrapper does not discover the active version. A dry run runs any configured preflight, then prints the source and command without invoking the CLI or checking the remote connection. `--config` selects a different connection file, and `--server` overrides the instance hostname. The mapped WebDAV pair takes precedence over `SFCC_USERNAME` and `SFCC_PASSWORD`. Other shell `SFCC_*` variables and the CLI's project `.env` can override connection-file values; inspect the effective configuration when switching instances. The wrapper does not expand `${VAR}` references in B2C connection files or load the storefront's `.env.<target>` overlays. The wrapper resolves paths and runs the CLI from the project root.

For certificate-based MFA, configure `certificate` and `certificate-passphrase` on the selected connection, or supply `SFCC_CERTIFICATE` and `SFCC_CERTIFICATE_PASSPHRASE` through the environment. `--certificate /absolute/path/client.p12` overrides the certificate path. The CLI accepts PKCS12 `.p12` and `.pfx` files; prefer absolute paths and keep passphrases out of command arguments. A separate certificate endpoint can use `webdav-hostname` in `dw.json` or `--webdav-server` on the wrapper. Certificates are optional, and using one does not disable server certificate verification. See [B2C CLI mTLS configuration](https://salesforcecommercecloud.github.io/b2c-developer-tooling/guide/configuration.html#two-factor-authentication-mtls).

Upload does not import preference metadata, modify a site's cartridge path, configure a notify client, or enable email features. Add `--activate` or `--reload` only when intending that operation; these require API credentials and permissions, and reload needs another code version to toggle through. Follow the cartridge's installation instructions for the remaining backend setup. Email delivery assumes the shopper login is the recipient email, matching the upstream cartridge.

Run `npm run deploy:cartridge -- --help` for options and exit statuses. Verify the wrapper with `npm test -- -- --watch=false --coverage=false --runTestsByPath scripts/deploy-cartridge.test.js`.

Set `PWA_KIT_PREFLIGHT` to one absolute executable path to enable a read-only local deployment check. The checker runs once from the project root with `all --project-root <path>` to check the storefront and both cartridges. The `push` and `push-map` scripts run it before building. Cartridge uploads and dry runs append one `--cartridge <name> --source <path>` pair per selected cartridge so the checker can validate each resolved upload path before any upload. The selection only limits what gets uploaded.

An unset variable skips the check. An empty or relative path fails with status 2 and an unavailable executable fails with status 3. A nonzero exit blocks publication and preserves the status. Termination by signal returns 1. Diagnostics and checker output go to stderr to preserve dry-run JSON. Help, standalone builds, and direct CLI calls skip the check.

The `int_pwakit_hooks` cartridge adds search-driven redirect metadata to SCAPI results. Both `/search` and `/product-search` show a single loading skeleton while a new keyword loads and the storefront resolves any redirect through Shopper SEO. Ordinary searches display results as soon as the search completes. If mapping fails, the destination is unsafe, or the lookup times out, the storefront displays the original results without repeating the search.

Test on a sandbox, deploy to staging, and promote code to production using Code Replication started in Business Manager. The [cartridge guide](cartridges/int_pwakit_hooks/README.md) describes the response contract, setup prerequisites, verification, and overlap with a future Shopper SEO URL fallback.

## Managed Runtime deployment

Build and upload a bundle to the Managed Runtime project named in `package.json`:

```sh
npm run push -- -m "Describe the bundle"
```

Use `-s` to select a different project. Deployment requires Runtime Admin access.

Deploy to a specific target and block until it goes live by adding `-t <target> -w` (e.g. `npm run push -- -t sbx -w -m "..."`). To check a target's current deployment state without pushing, run `npm run deploy-status -- <target>`, which prints the Managed Runtime state (`ACTIVE` once live). It reads the same `~/.mobify` credentials as `push`.

## Documentation

- [PWA Kit and Managed Runtime overview](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/overview)
- [Template Extensibility](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/template-extensibility.html)
- [Configuration options](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/configuration-options.html)
- [Push and deploy bundles](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/pushing-and-deploying-bundles.html)

## License

BSD-3-Clause. See [LICENSE](LICENSE).
