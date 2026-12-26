# Maintaining the Retail React App dependency

[package.json](../package.json) selects the Retail React App with `ccExtensibility.extends` and sets `overrides/` as the override directory. Keep project behavior in tracked files. Run `npm run prepare:template` to regenerate local inputs after editing a patch.

## What preparation generates

[The preparation script](../scripts/prepare-template.js) copies the template's client entry to `overrides/app/main.jsx`, the service worker to `worker/main.js`, and static assets to `overrides/app/static/`. The build expects local entries and assets. The stylesheet comes from the Storefront Next Runtime resolved by the template.

Preparation copies template catalogs to `.generated/translations/`, then replaces matching filenames with [local catalogs](../translations/README.md). Run `npm run build-translations` to refresh and compile translations. Commit the source catalogs in `translations/` alongside the changes that produced them. The generated copies are ignored by Git.

## When upgrading

1. Compare [server rendering](../overrides/app/ssr.js) and the [app provider](../overrides/app/components/_app-config/index.jsx) with their upstream counterparts. Review the [routes](../overrides/app/routes.jsx) against the new route list and `getDynamicRoutes`. Check the sitemap redirect from `/sitemap.xml` to `/sitemap_index.xml`, the `ocapi` proxy for Active Data, and the settings that disable shared maintenance pages and multiship.
2. Review each patch against the new template source. Preparation rejects an unreviewed version, a failed patch, or a patch that leaves the source unchanged. Update the reviewed version in the script only after checking each behavior below.
3. Run `npm ci` with the updated lockfile. Check [preparation tests](../scripts/prepare-template.test.js), run the [development checks](../README.md#development-and-testing), and verify the affected flows in the browser.
4. Run `npm run test:max-file-size` to build and compare main and vendor bundles with the budgets in the manifest. These budgets reflect the Retail React App 11 baseline. Investigate growth before increasing them.

## When to remove a patch

- [The cart patch](../patches/cart-quantity.patch) generates `overrides/app/pages/cart/index.jsx`. Reject a quantity update and confirm the previous value stays visible. Confirm a successful update reports success only after the basket mutation completes. Once upstream handles both cases, remove the patch, its preparation step, and the custom cart route.
- [The search patch](../patches/search-focus.patch) generates `overrides/app/components/search/index.jsx`. Submit a search while suggestions are pending. Late suggestions should stay closed until focus returns to the field. On mobile, check that the idle panel shows saved terms. Remove the patch and its preparation step when the template handles these cases.
- [The delivery estimate patch](../patches/delivery-estimate.patch) requires the Secure attribute on the delivery destination cookie outside localhost. Remove it when upstream enforces that restriction and still supports local HTTP development.
- [The shopper agent patch](../patches/shopper-agent.patch) removes a redundant hostname suffix check. Retire it when upstream validates the script host using the domain boundary.
- The [payment](../patches/payment-default.patch), [quantity](../patches/quantity-default.patch), and [shipping](../patches/shipping-default.patch) patches align repeated message IDs with the English catalogs. Extraction order can otherwise change labels, punctuation, or capitalization. [Translation extraction](../scripts/extract-translations.js) excludes overridden template files with project-relative paths so FormatJS reads only the effective components. Remove each patch when the template uses the same default at every call site for that ID and rebuilding leaves both catalogs unchanged.

When retiring a patch, remove its preparation entry, generated file, ignore rule, and patch-specific tests together.

## Dependency overrides

Review npm overrides alongside template updates. The page provider and Commerce SDK resolve different Storefront Next Runtime versions by design. Check both dependency paths before changing either pin.

The Retail React App overrides select the storefront's UI, localization, authentication, and testing libraries independently of the template release. Keep the narrower SDK and tooling rules for `cross-env`, `jest-fetch-mock`, and `nanoid` when upgrading their application counterparts. These consumers use different major versions. Check the resolved paths with `npm ls --all` and `npm explain <package>` after a clean install. Keep the [Jest configuration](../jest.config.js) aligned with the template's matcher imports and the module formats of React Intl and the Data Cloud SDK.

The SVG loader and jsdom use older parser dependencies. The `domutils` override addresses excessive CPU use when [filtering node subsets](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) and [comparing document positions](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp). The [parser tests](../scripts/parser-compat.test.js) exercise SVG processing and malformed HTML through the consumers of `domutils` and `parse5`. Run them with `npm test`, build the storefront, and review the [demo catalog](screenshots/README.md) with `npm run capture:cover -- --review` when changing these overrides.

The version-scoped `compression` override covers the development tooling's exact pin for [premature-response-close memory leaks](https://github.com/advisories/GHSA-vc2v-76pw-4v95). The `body-parser`, `ip-address`, and version-scoped Zod overrides address [compressed-body denial of service](https://github.com/advisories/GHSA-27r3-jxmh-p828), [IPv6 zone-identifier processing](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5), and [oversized collection validation](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). The Puppeteer override keeps Lighthouse tooling compatible with the patched Zod dependency. Preserve older Zod major versions where required. Retire overrides only after verifying that the regenerated lockfile retains the fixes.
