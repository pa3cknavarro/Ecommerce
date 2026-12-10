import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProductDetailsModal from '../../components/store/ProductDetailsModal'
import { ecommerceApi } from '../api'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const productId = '10000000-0000-0000-0000-000000000001'
const piecePrice = {
  unitPriceId: '11111111-1111-1111-1111-111111111111',
  uomId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  unit: 'Piece',
  price: 180,
}
const boxPrice = {
  unitPriceId: '22222222-2222-2222-2222-222222222222',
  uomId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  unit: 'Box',
  price: 1000,
}
const product = {
  productId,
  productName: 'Garden Trowel',
  productDescription: 'A sturdy hand tool.',
  categoryId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
  categoryName: 'Tools',
  productImageUrl: '',
  inStock: true,
  unitPrices: [piecePrice, boxPrice],
  areasAvailable: [{ provinceId: 'dddddddd-dddd-dddd-dddd-dddddddddddd', isAvailable: true }],
}

function renderDetail({
  data = product,
  provinceId,
  cartReady = true,
  onAddToCart = vi.fn(),
  getProductDetails,
} = {}) {
  vi.spyOn(ecommerceApi, 'getProductDetails').mockImplementation(
    getProductDetails || (() => Promise.resolve(data)),
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <MemoryRouter initialEntries={[`/products/${productId}`]}>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route
            path="/products/:productId"
            element={
              <ProductDetailsModal
                productId={productId}
                onClose={vi.fn()}
                provinceId={provinceId}
                cartReady={cartReady}
                onAddToCart={onAddToCart}
              />
            }
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return onAddToCart
}

describe('ProductDetailsModal', () => {
  it('shows every unit and recalculates total for unit and quantity selections', async () => {
    const addToCart = renderDetail()

    expect(await screen.findByRole('heading', { name: 'Garden Trowel' })).toBeInTheDocument()
    expect(screen.getByText('A sturdy hand tool.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Piece/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Box/ })).toHaveAttribute('aria-pressed', 'false')
    expect(within(screen.getByText('Total price').parentElement).getByText('₱180')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Box/ }))
    expect(within(screen.getByText('Total price').parentElement).getByText('₱1,000')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    expect(within(screen.getByText('Total price').parentElement).getByText('₱2,000')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    expect(screen.getByLabelText('Quantity')).toHaveTextContent('1')
    expect(within(screen.getByText('Total price').parentElement).getByText('₱1,000')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }))
    await waitFor(() => expect(addToCart).toHaveBeenCalledWith(product, boxPrice, 2))
    expect(screen.getByText('2 Box of Garden Trowel added to your cart.')).toBeInTheDocument()
  })

  it('disables adding products with no valid units or unavailable stock/area', async () => {
    const noUnits = { ...product, unitPrices: [] }
    const addToCart = renderDetail({ data: noUnits })

    expect(await screen.findByText('No purchase units are currently available.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled()
    expect(addToCart).not.toHaveBeenCalled()
  })

  it('prevents adding a product unavailable in the customer delivery province', async () => {
    const addToCart = renderDetail({
      provinceId: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    })

    expect(await screen.findByText('This product is not available in your delivery area.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled()
    expect(addToCart).not.toHaveBeenCalled()
  })

  it('shows a retry action for product API errors', async () => {
    const fetchProduct = vi.fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce(product)
    renderDetail({ getProductDetails: fetchProduct })

    expect(await screen.findByRole('heading', { name: 'Unable to load this product' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Garden Trowel' })).toBeInTheDocument()
    expect(fetchProduct).toHaveBeenCalledTimes(2)
  })

  it('preserves the selection when adding to the cart fails', async () => {
    const addToCart = vi.fn().mockRejectedValue(new Error('Cart unavailable'))
    renderDetail({ onAddToCart: addToCart })

    await screen.findByRole('heading', { name: 'Garden Trowel' })
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cart unavailable')
    expect(screen.getByLabelText('Quantity')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: /Piece/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('prevents duplicate submissions while an add is processing', async () => {
    let finishAdd
    const addToCart = vi.fn(() => new Promise((resolve) => {
      finishAdd = resolve
    }))
    renderDetail({ onAddToCart: addToCart })

    await screen.findByRole('heading', { name: 'Garden Trowel' })
    const addButton = screen.getByRole('button', { name: 'Add to Cart' })
    fireEvent.click(addButton)
    fireEvent.click(addButton)

    expect(addToCart).toHaveBeenCalledTimes(1)
    finishAdd()
    expect(await screen.findByText('1 Piece of Garden Trowel added to your cart.')).toBeInTheDocument()
  })

  it('prevents purchasing an out-of-stock product', async () => {
    renderDetail({ data: { ...product, inStock: false } })

    expect(await screen.findByText('This product is currently out of stock.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled()
  })
})
