# PWA Kit Extensibility Storefront

This Salesforce B2C Commerce storefront installs the Retail React App as an npm dependency. It adds Page Designer previews, keyword redirects, and a private client for shopper login through PWA Kit [Template Extensibility](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/template-extensibility.html).

When a shopper changes a quantity, the cart waits for the basket update before reporting success. If the update fails, the original quantity stays visible. The project keeps that change in a [patch](patches/cart-quantity.patch) and generates the cart page from the installed template.

## How the storefront is assembled

| To change | Start here |
| --- | --- |
| Pages and navigation | [The route override](overrides/app/routes.jsx) adds local pages, replaces the cart and product list, and calls the template's `getDynamicRoutes` for feature-dependent routes. |
| Keyword redirects | The [search hook](overrides/app/hooks/use-search-redirect.js) reads metadata from [int_pwakit_hooks](cartridges/int_pwakit_hooks/README.md). If a destination is unsafe or cannot be resolved, shoppers see the original results. |
| Authentication and rendering | The [app provider](overrides/app/components/_app-config/index.jsx) and [server](overrides/app/ssr.js) configure shopper login and server-side rendering. |
| Search suggestions | The [search patch](patches/search-focus.patch) keeps late suggestions from reopening the panel after submission. |

Installation, startup, and builds run [template preparation](scripts/prepare-template.js). Edit tracked overrides and patches directly. Preparation replaces the generated cart, search, product view, payment, shipping address, delivery estimate, and shopper agent components along with the client and worker entries and template assets. See [template maintenance](docs/template-maintenance.md) for upgrade checks and patch removal.

[View the storefront with the demo catalog](docs/screenshots/cover.png) · [Reproduce the preview](docs/screenshots/README.md)

## Getting started

Use Node 24 ([`.nvmrc`](.nvmrc)) and npm 11.19. For Node 22, the [minimum supported version](package.json) is 22.12.0.

```sh
nvm install
nvm use
npm ci
```

Choose a B2C Commerce instance you can access. Set `PWA_KIT_SLAS_CLIENT_SECRET` in the server environment for its private shopper login (SLAS) client. The example below selects [the sandbox](config/sbx.js). See [the environment example](.env.example) and [local setup guide](docs/local-development.md) for per-target credentials. Keep secrets out of Git.

```sh
DEPLOY_TARGET=sbx npm start
```

Open [localhost:3000](http://localhost:3000/) and try these paths with your site's catalog and locale. Each path links to its source.

| Path | What to look for |
| --- | --- |
| [`/product-search?q=shirt&limit=6`](overrides/app/pages/product-search/index.jsx) | A grid of up to six matching products, or a redirect if the merchant configured one for that term. |
| [`/page-viewer/:pageId`](overrides/app/pages/page-viewer/index.jsx) | Replace `:pageId` with a published Page Designer page ID to render its layouts and assets. |
| [`/test?arg=hello`](overrides/app/pages/test/index.jsx) | The diagnostic page displays `hello` as the query argument. |

## Configuration

[`config/default.js`](config/default.js) defines the default backend, proxies, and feature settings. [`config/sites.js`](config/sites.js) defines sites and locales. A bare `npm start` uses the target from your shell or `.env`, falling back to `default`. See [local development](docs/local-development.md) for file precedence and troubleshooting when switching instances.

## Development and testing

```sh
npm run lint
npm test
npm run build
```

The build refreshes [translations](translations/README.md) and checks the client bundle. Commit changed source catalogs in `translations/`. CI checks for uncommitted catalog changes. Run `npm run check:public-docs` for documentation changes and follow the [public documentation guidelines](AGENTS.md).

## Deployment

Deploy the storefront bundle to Managed Runtime and install cartridges on B2C Commerce separately. [Keyword redirects](cartridges/int_pwakit_hooks/README.md) require the search hook, trusted origins, and shopper permissions. [Password reset email](docs/deployment.md#password-reset-email) requires the base cartridge, metadata, and a dedicated notification client.

Follow the [deployment guide](docs/deployment.md) to preview cartridge uploads, run preflight checks, publish a bundle, and check its status.

## Upstream and license

The base dependency is Salesforce's [Retail React App 11.0.0](https://github.com/SalesforceCommerceCloud/pwa-kit/tree/v3.22.0/packages/template-retail-react-app) with [PWA Kit 3.22.0](https://github.com/SalesforceCommerceCloud/pwa-kit/releases/tag/v3.22.0) and Commerce SDK React 6.0.0. Licensed under [BSD-3-Clause](LICENSE).
