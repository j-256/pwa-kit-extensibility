# Local development

## Select a backend

Start with [the environment example](../.env.example). Use the same backend for the site, shopper client, and private client secret. [The startup loader](../config/load-env.js) reads the following files from the project root when you run `npm start`.

| File | Purpose |
| --- | --- |
| `.env` | Shared settings and an optional `DEPLOY_TARGET`. The shell can select a target for a single run. |
| `.env.<target>` | Values for the selected backend. With no target set, the loader reads `.env.default` alongside the [default configuration](../config/default.js). |

For example, put the following in `.env` to select [the sandbox](../config/sbx.js).

```dotenv
DEPLOY_TARGET=sbx
```

If your shell supplies the sandbox shopper secret in `SANDBOX_SHOPPER_SECRET`, reference it in `.env.sbx`.

```dotenv
PWA_KIT_SLAS_CLIENT_SECRET=${SANDBOX_SHOPPER_SECRET}
```

Both local files are ignored by Git. The target file overrides the base file. Nonempty shell values take precedence over the merged files except for `PWA_KIT_SLAS_CLIENT_SECRET`, `PWA_KIT_NOTIFY_SLAS_CLIENT_ID`, and `PWA_KIT_NOTIFY_SLAS_CLIENT_SECRET`. For these keys, a nonempty file value wins. An empty expansion leaves any existing shell value in place. Check that the selected backend has the intended credentials before starting.

The [server](../overrides/app/ssr.js) sets `X-Secret-Header` on outbound private-client SLAS proxy requests from `SLAS_PRIVATE_CLIENT_PROXY_SECRET`. It replaces any caller-supplied value and removes the header when the variable is empty or unset.

## Switching backend instances

Check the destination in `config/<target>.js` before switching. Stop the server and run `DEPLOY_TARGET=sbx npm start` to select the sandbox for one run. If the page loads but requests under `/mobify/proxy/api` return `403 Forbidden` after switching, check whether both instances share a site ID. The shopper SDK can reuse a cached token from the previous instance.

Clear site data for `http://localhost:3000` in the browser's developer tools and reload to obtain a fresh token. Separate browser profiles keep tokens isolated between instances. If requests still fail, check the selected backend, client, and scopes. For a `401`, check authentication and token issuance.

## Verification

The [application CI workflow](../.github/workflows/ci.yml) tests and builds on Node 24 for pull requests and pushes to `main`, excluding Markdown-only changes. Before a release or a change to the supported Node range, run the workflow manually with `compatibility` enabled to include Node 22.12.0. Both jobs use `npm ci`. The [public documentation check](../.github/workflows/public-docs.yml) also covers documentation-only changes.
