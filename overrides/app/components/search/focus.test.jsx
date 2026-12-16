// SPDX-License-Identifier: BSD-3-Clause
import '../../pages/search-test-setup'
import React from 'react'
import {rest} from 'msw'
import {
    mockedEmptyCustomerProductList,
    productsResponse
} from '@salesforce/retail-react-app/app/mocks/mock-data'
import {screen, waitFor} from '@testing-library/react'
import {useSearchSuggestions} from '@salesforce/commerce-sdk-react'
import {renderWithProviders} from '@salesforce/retail-react-app/app/utils/test-utils'
import {clearSessionJSONItem} from '@salesforce/retail-react-app/app/utils/utils'
import {RECENT_SEARCH_KEY} from '@salesforce/retail-react-app/app/constants'
import Search from './index'

jest.mock('@salesforce/commerce-sdk-react', () => ({
    ...jest.requireActual('@salesforce/commerce-sdk-react'),
    useSearchSuggestions: jest.fn()
}))

beforeEach(() => {
    global.server.use(
        rest.get('*/products', (req, res, ctx) => res(ctx.json(productsResponse))),
        rest.get('*/customers/:customerId/product-lists', (req, res, ctx) =>
            res(ctx.json(mockedEmptyCustomerProductList))
        )
    )
    clearSessionJSONItem(RECENT_SEARCH_KEY)
})

test('late suggestions cannot reopen the panel after Enter', async () => {
    const data = {categorySuggestions: {categories: [{id: 'shirts', name: 'Shirts'}]}}
    useSearchSuggestions.mockImplementation(({parameters: {q}}) => (q ? {data} : {}))
    const {user} = renderWithProviders(<Search />, {wrapperProps: {isGuest: true}})
    const input = screen.getByRole('searchbox')
    await user.type(input, 'shirt{enter}')
    expect(input).not.toHaveFocus()
    await waitFor(() =>
        expect(useSearchSuggestions).toHaveBeenCalledWith(
            expect.objectContaining({parameters: expect.objectContaining({q: 'shirt'})}),
            expect.anything()
        )
    )
    expect(input.form).toHaveAttribute('aria-expanded', 'false')
    await user.click(input)
    expect(input.form).toHaveAttribute('aria-expanded', 'true')
})

test('recent searches stay available when the shopper returns to the field', async () => {
    useSearchSuggestions.mockReturnValue({isLoading: true, isInitialLoading: false})
    const {user} = renderWithProviders(<Search />, {wrapperProps: {isGuest: true}})
    const input = screen.getByRole('searchbox')
    await user.type(input, 'just in{enter}')
    expect(input.form).toHaveAttribute('aria-expanded', 'false')
    await user.click(input)
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
    expect(await screen.findByRole('button', {name: 'just in'})).toBeVisible()
})
