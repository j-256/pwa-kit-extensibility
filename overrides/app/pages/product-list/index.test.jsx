// Run the template's PLP behavior checks against this override
jest.mock('@salesforce/retail-react-app/app/pages/product-list', () =>
    jest.requireActual('./index')
)
import '../search-test-setup'
import '@salesforce/retail-react-app/app/pages/product-list/index.test'

import {rest} from 'msw'
import React from 'react'
import {screen, waitFor} from '@testing-library/react'
import {useProductSearch} from '@salesforce/commerce-sdk-react'
import {
    createPathWithDefaults,
    renderWithProviders
} from '@salesforce/retail-react-app/app/utils/test-utils'
import ProductList from '.'
import {mockProductSearch, productsResponse} from '@salesforce/retail-react-app/app/mocks/mock-data'

beforeEach(() => {
    global.server.use(rest.get('*/products', (req, res, ctx) => res(ctx.json(productsResponse))))
})

const renderSearch = (params = '') => {
    window.history.pushState({}, '', createPathWithDefaults('/search') + '?q=shirt' + params)
    return renderWithProviders(<ProductList />, {wrapperProps: {isGuest: true}})
}

test.each([
    ['waiting for the first response', {isLoading: true}],
    ['switching keywords', {isPreviousData: true, data: {...mockProductSearch, query: 'pants'}}]
])('hides search content while %s', (_, state) => {
    useProductSearch.mockReturnValue(state)
    renderSearch()
    expect(screen.getByTestId('sf-product-list-page')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByTestId('sf-product-list-sort')).not.toBeInTheDocument()
    expect(screen.queryByText(/Classic Glen Plaid Pant/i)).not.toBeInTheDocument()
})

test('keeps results visible when refining the same keyword', () => {
    useProductSearch.mockReturnValue({
        data: {...mockProductSearch, query: 'shirt'},
        isPreviousData: true,
        isRefetching: true,
        isFetched: true
    })
    renderSearch('&sort=best-matches')
    expect(screen.getByText(/Classic Glen Plaid Pant/i)).toBeInTheDocument()
})

const redirectResult = {
    ...mockProductSearch,
    query: 'shirt',
    searchPhraseSuggestions: {c_isRedirect: true, c_redirectUrl: '/item.html'}
}

test('keeps matching products hidden until a delayed mapping fails', async () => {
    useProductSearch.mockReturnValue({data: redirectResult})
    let releaseMapping
    global.server.use(
        rest.get('*/url-mapping', async (req, res, ctx) => {
            await new Promise((resolve) => {
                releaseMapping = resolve
            })
            return res(ctx.status(403))
        })
    )
    renderSearch()
    await waitFor(() => expect(releaseMapping).toBeDefined())
    try {
        expect(screen.queryByText(/Classic Glen Plaid Pant/i)).not.toBeInTheDocument()
        expect(screen.queryByTestId('sf-product-list-sort')).not.toBeInTheDocument()
        expect(screen.queryByText(/Beige/i)).not.toBeInTheDocument()
        expect(screen.queryAllByText('Search Results for')).toHaveLength(0)
    } finally {
        releaseMapping()
    }
    expect(await screen.findByText(/Classic Glen Plaid Pant/i)).toBeInTheDocument()
    expect(window.location.pathname).toBe(createPathWithDefaults('/search'))
})

test('navigates to the mapped product without showing search results', async () => {
    useProductSearch.mockReturnValue({data: redirectResult})
    const mapping = jest.fn((req, res, ctx) =>
        res(ctx.json({resourceType: 'product', resourceId: 'redirect-target'}))
    )
    global.server.use(rest.get('*/url-mapping', mapping))
    renderSearch()
    expect(screen.getByTestId('sf-product-list-page')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText(/Classic Glen Plaid Pant/i)).not.toBeInTheDocument()
    await waitFor(() => expect(window.location.pathname).toContain('/product/redirect-target'))
    expect(mapping).toHaveBeenCalledTimes(1)
})

test('shows the standard empty state after mapping fails with empty hits', async () => {
    useProductSearch.mockReturnValue({data: {...redirectResult, total: 0, hits: []}})
    global.server.use(rest.get('*/url-mapping', (req, res, ctx) => res(ctx.status(403))))
    renderSearch()
    expect(screen.queryByTestId('sf-product-empty-list-page')).not.toBeInTheDocument()
    expect(await screen.findByTestId('sf-product-empty-list-page')).toBeInTheDocument()
    expect(screen.getByTestId('sf-product-list-page')).toHaveAttribute('aria-busy', 'false')
    expect(window.location.pathname).toBe(createPathWithDefaults('/search'))
})
