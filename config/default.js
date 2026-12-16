/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
/* eslint-disable @typescript-eslint/no-var-requires */
const sites = require('./sites.js')
const {parseSettings, validateOtpTokenLength} = require('./utils.js')

module.exports = {
    app: {
        // This is a private SLAS client environment, so PWA_KIT_SLAS_CLIENT_SECRET
        // must be set (on its MRT environment, and locally for dev). ssr.js defaults
        // this to false, so each private-client environment opts in explicitly here
        useSLASPrivateClient: true,
        mrtDataStore: {
            enabled: false
        },
        commerceAgent: parseSettings(process.env.COMMERCE_AGENT_SETTINGS) || {
            enabled: 'false',
            askAgentOnSearch: 'false',
            embeddedServiceName: '',
            embeddedServiceEndpoint: '',
            scriptSourceUrl: '',
            scrt2Url: '',
            salesforceOrgId: '',
            commerceOrgId: '',
            siteId: '',
            enableConversationContext: 'false',
            conversationContext: [],
            provider: 'miaw',
            cc_cdnVersion: '',
            commerceClientScriptSourceUrl: '',
            cc_esDeveloperName: '',
            cc_headerText: '',
            cc_disclaimerMarkdown: '',
            cc_dialogFullHeight: 'true',
            cc_dialogWidth: '420px',
            cc_widgetPosition: 'bottom-right',
            cc_showFab: 'false',
            cc_pagePush: 'false',
            cc_logoUrl: '',
            cc_isOpen: 'false',
            cc_isDevelopment: 'false',
            cc_enableImageUpload: 'false',
            cc_enableEscalationToAgent: 'false',
            cc_enableDownloadTranscript: 'true',
            cc_overridesUrl: ''
        },
        url: {
            // Keep the default site and locale out of storefront paths
            site: 'none',
            locale: 'none',
            showDefaults: false,
            showBasePath: false,
            interpretPlusSignAsSpace: false
        },
        login: {
            tokenLength: validateOtpTokenLength(process.env.OTP_TOKEN_LENGTH),
            passwordless: {
                enabled: false,
                mode: 'callback',
                landingPath: '/passwordless-login-landing',
                callbackURI:
                    process.env.PASSWORDLESS_LOGIN_CALLBACK_URI || '/passwordless-login-callback'
            },
            social: {
                enabled: true,
                idps: ['google'],
                redirectURI: process.env.SOCIAL_LOGIN_REDIRECT_URI || '/social-callback'
            },
            resetPassword: {
                mode: 'callback',
                landingPath: '/reset-password-landing',
                callbackURI: process.env.RESET_PASSWORD_CALLBACK_URI || '/reset-password-callback'
            }
        },
        searchRedirects: {
            commerceOrigins: ['https://prd.cc.fad.bz'],
            externalOrigins: []
        },
        defaultSite: 'RefArchJ',
        sites,
        commerceAPI: {
            proxyPath: `/mobify/proxy/api`,
            parameters: {
                notifyClientId: process.env.PWA_KIT_NOTIFY_SLAS_CLIENT_ID || '',
                clientId: 'b6d89cf5-ed45-4c2b-a39c-d7ce93d99cc6',
                organizationId: 'f_ecom_bkwp_prd',
                shortCode: 'hzx11t3w',
                siteId: 'RefArchJ'
            }
        },
        einsteinAPI: {
            host: 'https://api.cquotient.com',
            einsteinId: '',
            siteId: '',
            isProduction: false
        },
        dataCloudAPI: {
            appSourceId: '',
            tenantId: ''
        },
        oneClickCheckout: {
            enabled: false
        },
        partialHydrationEnabled: false,
        pages: {
            cart: {
                groupBonusProductsWithQualifyingProduct: true
            },
            maintenancePage: {
                sharedMaintenancePage: false,
                cdnUrl: '',
                forwardedHost: ''
            }
        },
        storeLocatorEnabled: true,
        // Enable only after configuring transactional email delivery
        guestOrderLookup: {
            enabled: false,
            orderNumberRegex: '^[a-zA-Z0-9-]{6,32}$',
            requestCodeThrottle: {
                windowMs: 60000,
                max: 5
            }
        },
        multishipEnabled: false,
        sfPayments: {
            enabled: false,
            sdkUrl: '',
            metadataUrl: ''
        },
        embeddedAgent: parseSettings(process.env.EMBEDDED_AGENT_COMMERCE_SETTINGS) || {
            enabled: false,
            scrt2Url: '',
            orgId: '',
            esDeveloperName: '',
            placeholder: '',
            persistSession: true,
            enableLogging: false
        },
        googleCloudAPI: {
            apiKey: process.env.GOOGLE_CLOUD_API_KEY
        }
    },
    externals: [],
    pageNotFoundURL: '/page-not-found',
    ssrEnabled: true,
    ssrOnly: ['ssr.js', 'ssr.js.map', 'node_modules/**/*.*'],
    ssrShared: [
        'static/ico/favicon.ico',
        'static/robots.txt',
        '**/*.js',
        '**/*.js.map',
        '**/*.json'
    ],
    ssrParameters: {
        ssrFunctionNodeVersion: '24.x',
        enableHttpOnlySessionCookies: false,
        proxyConfigs: [
            {
                host: 'hzx11t3w.api.commercecloud.salesforce.com',
                path: 'api'
            },
            {
                // Proxies Active Data's __Analytics-Start controller to the B2C instance
                host: 'prd.cc.fad.bz',
                path: 'ocapi'
            }
        ]
    },
    custom: {
        imageHost: 'prd.cc.fad.bz'
    }
}
