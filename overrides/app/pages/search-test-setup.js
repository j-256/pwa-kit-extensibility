/* eslint-env jest */

// The optional Page Designer runtime is outside these search interactions
jest.mock('@salesforce/commerce-sdk-react/page-designer', () => ({
    PageContext: jest.requireActual('react').createContext({}),
    Region: () => null,
    Page: () => null,
    registry: {getComponent: () => undefined, registerComponent: () => {}}
}))
jest.mock('@salesforce/pwa-kit-react-sdk/ssr/universal/hooks', () => ({
    ...jest.requireActual('@salesforce/pwa-kit-react-sdk/ssr/universal/hooks'),
    useCorrelationId: () => ({correlationId: 'search-page-test'})
}))
import '@salesforce/retail-react-app/jest-setup'
