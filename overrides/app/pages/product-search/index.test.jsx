import '../search-test-setup'
import React from 'react'
import {rest} from 'msw'
import {screen, waitFor} from '@testing-library/react'
import {useProductSearch} from '@salesforce/commerce-sdk-react'
import {mockedEmptyCustomerProductList} from '@salesforce/retail-react-app/app/mocks/mock-data'
import {renderWithProviders} from '@salesforce/retail-react-app/app/utils/test-utils'
import ProductSearchPage from '.'

jest.mock('@salesforce/commerce-sdk-react', () => ({
    ...jest.requireActual('@salesforce/commerce-sdk-react'),
    useProductSearch: jest.fn()
}))

const ERROR_MESSAGE = 'Search is unavailable'
const originalHydrating = window.__HYDRATING__

beforeEach(() => {
    window.history.pushState({}, '', '/product-search?q=shirt&limit=3')
    global.server.use(
        rest.get('*/customers/:customerId/product-lists', (req, res, ctx) =>
            res(ctx.status(200), ctx.json(mockedEmptyCustomerProductList))
        )
    )
})

afterEach(() => {
    window.__HYDRATING__ = originalHydrating
    jest.clearAllMocks()
})

test('hides transient search errors during hydration', () => {
    window.__HYDRATING__ = true
    useProductSearch.mockReturnValue({
        data: undefined,
        error: new Error(ERROR_MESSAGE),
        isError: true,
        isLoading: false
    })

    renderWithProviders(<ProductSearchPage />, {wrapperProps: {isGuest: true}})

    expect(screen.queryByText(`Error: ${ERROR_MESSAGE}`)).not.toBeInTheDocument()
})

test('shows search errors after hydration', () => {
    window.__HYDRATING__ = false
    useProductSearch.mockReturnValue({
        data: undefined,
        error: new Error(ERROR_MESSAGE),
        isError: true,
        isLoading: false
    })

    renderWithProviders(<ProductSearchPage />, {wrapperProps: {isGuest: true}})

    expect(screen.getByText(`Error: ${ERROR_MESSAGE}`)).toBeInTheDocument()
})

test('hides empty results during hydration', () => {
    window.__HYDRATING__ = true
    useProductSearch.mockReturnValue({
        data: undefined,
        isError: false,
        isLoading: false
    })

    renderWithProviders(<ProductSearchPage />, {wrapperProps: {isGuest: true}})

    expect(screen.queryByText('No products found.')).not.toBeInTheDocument()
})

test.each([true, false])('hides the demo while loading with hydration set to %s', (hydrating) => {
    window.__HYDRATING__ = hydrating
    useProductSearch.mockReturnValue({
        data: undefined,
        isError: false,
        isLoading: true
    })

    const {container} = renderWithProviders(<ProductSearchPage />, {
        wrapperProps: {isGuest: true}
    })

    expect(container.querySelector('.chakra-skeleton[aria-busy="true"]')).toBeInTheDocument()
    expect(screen.queryByRole('heading', {name: 'Product Search'})).not.toBeInTheDocument()
    expect(screen.queryByText(/results for/i)).not.toBeInTheDocument()
})

const keywordResult = {
    query: 'shirt',
    hits: [],
    total: 0,
    searchPhraseSuggestions: {c_isRedirect: true, c_redirectUrl: '/item.html'}
}

test('resolves keyword metadata on the demo and replaces the search entry', async () => {
    window.__HYDRATING__ = false
    let mappingRequests = 0
    global.server.use(
        rest.get('*/url-mapping', (req, res, ctx) => {
            mappingRequests++
            return res(ctx.json({resourceType: 'product', resourceId: 'redirect-target'}))
        })
    )
    useProductSearch.mockReturnValue({
        data: {
            ...keywordResult,
            hits: [{productId: 'item', productName: 'Hidden shirt'}],
            total: 1
        },
        isLoading: false
    })
    const {container} = renderWithProviders(<ProductSearchPage />, {
        wrapperProps: {isGuest: true, bypassAuth: true}
    })
    expect(container.querySelector('.chakra-skeleton[aria-busy="true"]')).toBeInTheDocument()
    expect(screen.queryByRole('heading', {name: 'Product Search'})).not.toBeInTheDocument()
    expect(screen.queryByText(/results for/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Hidden shirt')).not.toBeInTheDocument()
    expect(screen.queryByText('No products found.')).not.toBeInTheDocument()
    await waitFor(() => expect(window.location.pathname).toContain('/product/redirect-target'))
    expect(mappingRequests).toBe(1)
    expect(window.history.state.state.directedFrom).toBe('/product-search?q=shirt&limit=3')
})

test('restores the demo empty state after mapping fails', async () => {
    window.__HYDRATING__ = false
    global.server.use(rest.get('*/url-mapping', (req, res, ctx) => res(ctx.status(403))))
    useProductSearch.mockReturnValue({data: keywordResult, isLoading: false})
    const {container} = renderWithProviders(<ProductSearchPage />, {
        wrapperProps: {isGuest: true, bypassAuth: true}
    })
    expect(screen.queryByText('No products found.')).not.toBeInTheDocument()
    expect(await screen.findByText('No products found.')).toBeInTheDocument()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeInTheDocument()
    expect(window.location.pathname).toBe('/product-search')
})
