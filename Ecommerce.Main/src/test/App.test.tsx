// Supplies React Testing Library helpers for mounting and querying the app.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
// Supplies React Query's provider for isolated server-state tests.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
// Imports Vitest test primitives and module mocking.
import { beforeEach, describe, expect, it, vi } from 'vitest'
// Imports the app component for the frontend smoke test.
import App from '../ApiStore'
// Imports the API module so its boundary can be mocked.
import * as apiModule from '../api'

vi.mock('../lib/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user',
      companyId: 'test-company',
      email: 'test@example.com',
      username: 'test-user',
      customerId: '20000000-0000-0000-0000-000000000001',
      role: 'Admin',
      isActive: true,
    },
    logout: vi.fn(),
  }),
}))

// Clears API mocks and uses realistic in-memory data for each test.
beforeEach(() => {
  cleanup()
  vi.restoreAllMocks()
  localStorage.clear()
  vi.spyOn(apiModule.ecommerceApi, 'getCustomerProfile').mockResolvedValue({
    customerId: '20000000-0000-0000-0000-000000000001',
    companyName: 'Test Company',
    contactPerson: 'Test User',
    emailAddress: 'test@example.com',
    contactNumber: '',
    address: '',
  })
  vi.spyOn(apiModule.ecommerceApi, 'getOrders').mockResolvedValue({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 100,
    totalPages: 0,
  })
})

// Creates a query client isolated to one test render.
function renderApp(initialPath = '/store') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route path="/store" element={<App />} />
          <Route path="/products/:productId" element={<App />} />
        </Routes>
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
    expect(screen.getByRole('img', { name: 'VAEC' })).toHaveAttribute('src', '/images/vaec-logo.png')
    expect(screen.getByRole('navigation', { name: 'Product categories' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Animal Feeds' })).toBeInTheDocument()
    expect(screen.getByText(/Get the CVAEC app/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Locations/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Shop$/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Find what you need')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Product catalog' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Best sellers/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Recently bought/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open cart, 0 items' }))
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument()
  })

  it('opens the same product details modal from the card and its Add button', async () => {
    const productId = '10000000-0000-0000-0000-000000000001'
    vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      items: [{
        productId,
        productName: 'Layer Feed',
        productDescription: 'Complete feed',
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        inStock: true,
        defaultPrice: { unitPriceId: '11111111-1111-1111-1111-111111111111', uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', unit: 'Bag', price: 180 },
      }],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 100,
      totalPages: 0,
    })
    const getProductDetails = vi.spyOn(apiModule.ecommerceApi, 'getProductDetails').mockResolvedValue({
      productId,
      productName: 'Layer Feed',
      productDescription: 'Complete feed',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      categoryName: 'Animal Feeds',
      inStock: true,
      unitPrices: [{
        unitPriceId: '11111111-1111-1111-1111-111111111111',
        uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        unit: 'Bag',
        price: 180,
      }],
      areasAvailable: [],
    })
    const { container } = renderApp()

    const addButton = await screen.findByRole('button', { name: 'Add' })
    addButton.focus()
    fireEvent.click(addButton)
    expect(await screen.findByRole('heading', { name: 'Layer Feed' })).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.body).toHaveAttribute('data-scroll-locked', '1')
    expect(container.querySelector('.store-section')).toHaveTextContent('Layer Feed')
    expect(getProductDetails).toHaveBeenCalledWith(productId)

    fireEvent.click(screen.getByRole('button', { name: 'Close product details' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(document.body).not.toHaveAttribute('data-scroll-locked')
    })
    expect(addButton).toHaveFocus()
    fireEvent.click(await screen.findByRole('link', { name: 'View Layer Feed details' }))
    expect(await screen.findByRole('heading', { name: 'Layer Feed' })).toBeInTheDocument()
    expect(getProductDetails).toHaveBeenCalledWith(productId)
    fireEvent.click(screen.getByRole('heading', { name: 'Layer Feed' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('closes the product details modal when the backdrop is clicked', async () => {
    const productId = '10000000-0000-0000-0000-000000000001'
    vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      items: [{
        productId,
        productName: 'Layer Feed',
        productDescription: 'Complete feed',
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        inStock: true,
      }],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 100,
      totalPages: 0,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getProductDetails').mockResolvedValue({
      productId,
      productName: 'Layer Feed',
      productDescription: 'Complete feed',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      inStock: true,
      unitPrices: [],
      areasAvailable: [],
    })
    renderApp()

    fireEvent.click(await screen.findByRole('link', { name: 'View Layer Feed details' }))
    const dialog = await screen.findByRole('dialog')
    const backdrop = dialog.parentElement?.previousElementSibling
    expect(backdrop).toBeInTheDocument()
    fireEvent.pointerDown(backdrop!)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens a product details modal directly by URL while rendering the Store behind it', async () => {
    const productId = '10000000-0000-0000-0000-000000000001'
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
    const getProductDetails = vi.spyOn(apiModule.ecommerceApi, 'getProductDetails').mockResolvedValue({
      productId,
      productName: 'Direct Product',
      productDescription: '',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      inStock: true,
      unitPrices: [],
      areasAvailable: [],
    })

    renderApp(`/products/${productId}`)

    expect(await screen.findByRole('heading', { name: 'Direct Product' })).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.querySelector('.store-section')).toBeInTheDocument()
    expect(getProductDetails).toHaveBeenCalledWith(productId)
    expect(screen.getByText('No purchase units are currently available.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Close product details' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('No products found.')).toBeInTheDocument()
  })

  it('keeps the selected unit and quantity in the cart and submits its unit-price ID', async () => {
    const productId = '10000000-0000-0000-0000-000000000001'
    const unitPriceId = '22222222-2222-2222-2222-222222222222'
    const uomId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    vi.spyOn(apiModule.ecommerceApi, 'getProducts').mockResolvedValue({
      items: [{
        productId,
        productName: 'Layer Feed',
        productDescription: 'Complete feed',
        categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        inStock: true,
        defaultPrice: {
          unitPriceId: '11111111-1111-1111-1111-111111111111',
          uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          unit: 'Bag',
          price: 180,
        },
      }],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getCategories').mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 100,
      totalPages: 0,
    })
    vi.spyOn(apiModule.ecommerceApi, 'getProductDetails').mockResolvedValue({
      productId,
      productName: 'Layer Feed',
      productDescription: 'Complete feed',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      inStock: true,
      unitPrices: [
        {
          unitPriceId: '11111111-1111-1111-1111-111111111111',
          uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          unit: 'Bag',
          price: 180,
        },
        { unitPriceId, uomId, unit: 'Box', price: 1000 },
      ],
      areasAvailable: [],
    })
    const createOrder = vi.spyOn(apiModule.ecommerceApi, 'createOrder').mockResolvedValue({})
    renderApp()

    fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
    fireEvent.click(await screen.findByRole('button', { name: /Box/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }))
    expect(await screen.findByText('2 Box of Layer Feed added to your cart.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Bag/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }))
    expect(await screen.findByText('1 Bag of Layer Feed added to your cart.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close product details' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.click(await screen.findByRole('button', { name: 'Open cart, 3 items' }))

    expect(screen.getByText('per Box')).toBeInTheDocument()
    expect(screen.getAllByText('per Bag')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Place order' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }))

    await waitFor(() => expect(createOrder).toHaveBeenCalledTimes(1))
    expect(createOrder).toHaveBeenCalledWith(expect.objectContaining({
      orderDetail: expect.arrayContaining([
        expect.objectContaining({ productId, unitPriceId, uomId, quantity: 2, unitPrice: 1000 }),
        expect.objectContaining({
          productId,
          unitPriceId: '11111111-1111-1111-1111-111111111111',
          uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          quantity: 1,
          unitPrice: 180,
        }),
      ]),
    }))
  })

  it('orders the header actions and keeps sign out outside the customer menu', async () => {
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

    const customer = await screen.findByRole('button', { name: /test@example.com/ })
    const admin = screen.getByRole('link', { name: 'Admin' })
    const notifications = screen.getByRole('button', { name: 'Notifications' })
    const cart = screen.getByRole('button', { name: 'Open cart, 0 items' })
    const signOut = screen.getByRole('button', { name: 'Sign out' })
    expect(customer.compareDocumentPosition(admin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(admin.compareDocumentPosition(notifications) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(notifications.compareDocumentPosition(cart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(cart.compareDocumentPosition(signOut) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    fireEvent.keyDown(customer, { key: 'ArrowDown' })
    expect(await screen.findByRole('menuitem', { name: /Account Details/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Sign out' })).not.toBeInTheDocument()
  })

  it('loads products from the best-seller endpoint when that filter is selected', async () => {
    const bestSeller = {
      productId: '10000000-0000-0000-0000-000000000002',
      productName: 'Top Seller',
      productDescription: 'Most ordered product.',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      inStock: true,
    }
    const getBestSellers = vi.spyOn(apiModule.ecommerceApi, 'getBestSellers').mockResolvedValue({
      items: [bestSeller],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })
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

    fireEvent.click(await screen.findByRole('button', { name: /Best sellers/ }))

    expect(await screen.findByText('Top Seller')).toBeInTheDocument()
    expect(getBestSellers).toHaveBeenLastCalledWith('', undefined, 1, expect.any(AbortSignal), undefined)
  })

  it('loads the signed-in customer’s recent purchases when that filter is selected', async () => {
    const recentProduct = {
      productId: '10000000-0000-0000-0000-000000000003',
      productName: 'Recently Bought Product',
      productDescription: 'From the customer order history.',
      categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      inStock: true,
    }
    const getRecentlyBought = vi.spyOn(apiModule.ecommerceApi, 'getRecentlyBoughtProducts').mockResolvedValue({
      items: [recentProduct],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })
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

    fireEvent.click(await screen.findByRole('button', { name: /Recently bought/ }))

    expect(await screen.findByText('Recently Bought Product')).toBeInTheDocument()
    expect(getRecentlyBought).toHaveBeenLastCalledWith('', undefined, 1, expect.any(AbortSignal), undefined)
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

    expect(screen.getAllByText('Cold Brew Coffee')).toHaveLength(1)
    expect(screen.getByText('Subtotal').parentElement).toHaveTextContent('₱500')
    expect(screen.getByText('Shipping Cost').parentElement).toHaveTextContent('₱0')
    expect(screen.getByText('Grand Total').parentElement).toHaveTextContent('₱500')
    expect(screen.getByRole('button', { name: 'Increase Cold Brew Coffee quantity' })).toBeInTheDocument()
  })
})
