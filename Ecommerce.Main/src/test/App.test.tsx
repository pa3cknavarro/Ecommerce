// Supplies React Testing Library helpers for mounting and querying the app.
import { fireEvent, render, screen } from '@testing-library/react'
// Supplies React Query's provider for isolated server-state tests.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
// Imports Vitest test primitives and module mocking.
import { beforeEach, describe, expect, it, vi } from 'vitest'
// Imports the app component for the frontend smoke test.
import App from '../ApiStore'
// Imports the API module so its boundary can be mocked.
import * as apiModule from '../api'

vi.mock('../lib/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user', email: 'test@example.com', customerId: null, role: 'User' },
    logout: vi.fn(),
  }),
}))

// Clears API mocks and uses realistic in-memory data for each test.
beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

// Creates a query client isolated to one test render.
function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

// Verifies the primary shop interface renders and exposes product data.
describe('Ecommerce Main', () => {
  // Verifies product rendering as the primary server-state integration behavior.
  it('renders products returned by the API', async () => {
    // Replaces the product network call with deterministic fixture data.
    vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      // Supplies one real-shaped product response item.
      items: [{
        // Uses a UUID-shaped product identifier.
        productId: '10000000-0000-0000-0000-000000000001',
        // Supplies the name that the test asserts is visible.
        productName: 'Cold Brew Coffee',
        // Supplies the API-shaped description.
        productDescription: 'Smooth cold brew.',
        // Supplies the category identifier.
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        // Marks the fixture product available.
        inStock: true,
      }],
      // Reports one matching product.
      totalCount: 1,
      // Reports the first response page.
      page: 1,
      // Reports the configured page size.
      pageSize: 12,
      // Reports one available page.
      totalPages: 1,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [{
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        categoryName: 'Animal Feeds',
      }],
      totalCount: 1,
      page: 1,
      pageSize: 100,
      totalPages: 1,
    })
    // Mounts the application beneath an isolated React Query provider.
    renderApp()
    // Waits for the mocked product to reach the DOM and asserts its visibility.
    expect(await screen.findByText('Cold Brew Coffee')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'VAEC' })).toHaveAttribute('src', '/images/vaec-logo.svg')
    expect(screen.getByRole('navigation', { name: 'Product categories' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Animal Feeds' })).toBeInTheDocument()
    expect(screen.getByText(/Get the CVAEC app/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Locations/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Shop$/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open cart, 0 items' }))
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument()
  })

  it('filters products by the selected API category', async () => {
    const getProducts = vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
      totalPages: 0,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [{
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        categoryName: 'Animal Feeds',
      }],
      totalCount: 1,
      page: 1,
      pageSize: 100,
      totalPages: 1,
    })
    renderApp()
    fireEvent.click(await screen.findByRole('button', { name: 'Animal Feeds' }))

    expect(getProducts).toHaveBeenLastCalledWith(
      '',
      'cccccccc-cccc-cccc-cccc-cccccccccccc',
      1,
      expect.any(AbortSignal),
      undefined,
    )
  })

  it('shows saved cart contents in the cart panel', async () => {
    localStorage.setItem('ecommerce-cart:test-user', JSON.stringify([{
      product: {
        productId: '10000000-0000-0000-0000-000000000001',
        productName: 'Cold Brew Coffee',
        productDescription: 'Smooth cold brew.',
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        inStock: true,
        defaultPrice: { uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', unit: 'bag', price: 250 },
      },
      quantity: 2,
    }]))
    vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
      totalPages: 0,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 100,
      totalPages: 0,
    })

    renderApp()
    fireEvent.click(await screen.findByRole('button', { name: 'Open cart, 2 items' }))

    expect(screen.getAllByText('Cold Brew Coffee')).toHaveLength(2)
    expect(screen.getByText('₱500')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Increase Cold Brew Coffee quantity' })).toBeInTheDocument()
  })
})
