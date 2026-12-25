# Deploying the storefront

Managed Runtime hosts the storefront bundle. B2C Commerce runs the cartridges. Verify the backend features your storefront uses before deploying the bundle.

## Cartridge sources

| Selection | Source | Purpose |
| --- | --- | --- |
| `app_pwakit_base` (default) | [Installed Retail React App](https://github.com/SalesforceCommerceCloud/pwa-kit/blob/v3.22.0/packages/template-retail-react-app/cartridges/app_pwakit_base/README.md) | Password reset email |
| `int_pwakit_hooks` | [Local search hooks](../cartridges/int_pwakit_hooks/README.md) | Business Manager keyword redirects |
| `all` | Both sources in the order above | Upload to the same code version |

Run `npm ci` first. The wrapper resolves the base cartridge from the template named by `ccExtensibility.extends` when there is no local copy. Cartridge uploads do not require a storefront build.

## B2C cartridge upload

1. Install the [B2C CLI](https://salesforcecommercecloud.github.io/b2c-developer-tooling/cli/code.html) with `npm install --global @salesforce/b2c-cli`. Configure a named connection in a project or shared `dw.json`. See [connection settings](#connection-settings) for authentication and certificates.
2. Inspect the connection and preview the upload. Replace `sandbox` and `reviewed-version` with the intended connection and code version.

   ```sh
   b2c setup inspect --instance sandbox
   npm run deploy:cartridge -- --cartridge all --instance sandbox --code-version reviewed-version --dry-run
   ```

3. Check the hostname, credentials, source paths, command order, and code version. To upload a single cartridge, replace `all` with its name and preview again. Remove `--dry-run` only when ready to upload the reviewed selection.
4. Verify the installation on a sandbox, then repeat the preview and upload for staging. Promote code to production through Code Replication in Business Manager. Follow the [search hook installation guide](../cartridges/int_pwakit_hooks/README.md#installation-and-release) for hook registration, trusted origins, shopper scopes, and merchant rules.

The [upload wrapper](../scripts/deploy-cartridge.js) requires `--code-version` or an exported `SFCC_CODE_VERSION`. It never discovers the active version. A dry run executes any [configured preflight](#optional-preflight) and prints JSON without invoking the B2C CLI or testing the connection. For `all`, inspect `cartridges`, `sources`, `authentication`, `commands`, and `cwd`. A single selection uses `source` and `command`. Use `npm run --silent deploy:cartridge --` before the options when piping JSON to another program.

**Uploads are sequential and can partially succeed.** The wrapper resolves both sources before a batch, stops on failure, and preserves the failing status. Inspect the remote code version before retrying. Completed uploads remain in place, and the failed upload may have changed files.

Use `--activate` or `--reload` only when intended. Both require API credentials and permissions. Reload requires another version to switch through. The wrapper passes the option only to the last upload, so the CLI performs it after that upload succeeds.

Run `npm run deploy:cartridge -- --help` for options and exit statuses. To test the wrapper locally, run `npm test -- -- --watch=false --coverage=false --runTestsByPath scripts/deploy-cartridge.test.js`.

## Connection settings

`--instance` selects a declared connection. The connection supplies the hostname unless you override it with `--server`. Ignored connection and environment files do not carry over to new Git worktrees. Use `--config /absolute/path/dw.json` for both inspection and upload or configure a shared CLI default. The wrapper resolves paths and runs the CLI from the project root.

- **WebDAV credentials.** For `--instance sandbox` or `SFCC_INSTANCE=sandbox`, the wrapper maps exported `WEBDAV_USER_sandbox` and `WEBDAV_PASS_sandbox` to `SFCC_USERNAME` and `SFCC_PASSWORD`. Substitute the selected instance name in both variable suffixes. A complete pair overrides generic credentials. A partial or empty pair fails before upload. With neither variable set, the CLI uses native authentication. The preview shows variable names only.
- **Inspection.** `b2c setup inspect` reports native CLI settings. To reproduce the wrapper's mapping, supply the equivalent `SFCC_USERNAME`, `SFCC_PASSWORD`, and any `SFCC_SERVER` override during inspection. Missing hostname or Basic credentials still need attention even if OAuth or Managed Runtime credentials appear.
- **Overrides.** Shell `SFCC_*` variables and the CLI's project `.env` can override connection settings. The wrapper does not expand `${VAR}` references in connection files or load storefront `.env.<target>` files.
- **Certificates.** For [certificate-based MFA](https://salesforcecommercecloud.github.io/b2c-developer-tooling/guide/configuration.html#two-factor-authentication-mtls), use `certificate` and `certificate-passphrase` in the connection or `SFCC_CERTIFICATE` and `SFCC_CERTIFICATE_PASSPHRASE` in the environment. Override the PKCS12 path with `--certificate /absolute/path/client.p12` (also accepts `.pfx`). For a separate endpoint, use `webdav-hostname` or `--webdav-server`. Server certificate verification stays enabled. Keep connection files, certificates, and credentials in protected storage and passphrases out of command arguments.

## Password reset email

Uploading files alone leaves metadata, site cartridge paths, and notification settings unchanged. Install [the base cartridge and notification metadata](https://github.com/SalesforceCommerceCloud/pwa-kit/blob/v3.22.0/packages/template-retail-react-app/cartridges/app_pwakit_base/README.md) and add the cartridge to the site path. Register the signed SLAS callback on the shopper client. The default path is `/reset-password-callback`, configurable through `RESET_PASSWORD_CALLBACK_URI`. Provision a separate private client scoped to `c_pwakit_notify`. Set `PWA_KIT_NOTIFY_SLAS_CLIENT_ID` and the server-only `PWA_KIT_NOTIFY_SLAS_CLIENT_SECRET` for each target. Passwordless login, guest order lookup, and registration verification remain disabled. The shopper login must match the recipient email. Verify delivery and the reset link with a test shopper before rollout.

## Optional preflight

No validator is required for a new clone. To enable a read-only validator for this checkout and its worktrees, run `git config --local pwaKit.preflight /absolute/path/to/validator`. An explicit `PWA_KIT_PREFLIGHT` environment value takes precedence. Run `node scripts/preflight.js` to check the configuration without publishing.

To run the same check before Git pushes, inspect `git config --show-origin --get core.hooksPath` and `git rev-parse --git-path hooks`. If no other hooks need preserving, run `git config --local core.hooksPath .githooks`. Otherwise integrate the [pre-push hook](../.githooks/pre-push) into the existing hook directory. Push from a checkout whose tracked files match the outgoing tree. The hook checks once per push and skips deletions. It also checks public identifiers independently of the optional validator. A failing check blocks the push.

The [preflight script](../scripts/preflight.js) runs it once from the project root with `all --project-root <path>` to check the storefront and both cartridges. `push` and `push-map` check before building. Cartridge uploads and dry runs append one `--cartridge <name> --source <path>` pair per selection. Selection limits the upload only.

With neither setting, the optional check reports a skip. An empty or relative path returns 2, and an unavailable executable returns 3. A nonzero exit blocks publication and preserves the status. Signal termination returns 1. Diagnostics and checker output go to stderr to preserve dry-run JSON. Help, standalone builds, and direct CLI calls skip the check.

## Managed Runtime

Confirm Runtime Admin access and the project slug before publishing. The default is the `name` in [package.json](../package.json). Use `-s <slug>` to select another project. The default credentials file is `~/.mobify`, written by `npm run save-credentials`.

To build and upload a bundle without selecting a deployment target, run the following command.

```sh
npm run push -- -m "Describe the bundle"
```

To deploy immediately and wait for completion, include `-t <target> -w` in the push arguments. To check a target without uploading, run `npm run deploy-status -- <target>`. The [status script](../scripts/deploy-status.js) reads `~/.mobify` and reports the deployment state. Look for `ACTIVE` to confirm activation.
