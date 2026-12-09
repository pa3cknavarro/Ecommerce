import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import ProductCard from '../../components/store/ProductCard'

afterEach(cleanup)

const product = {
  productId: 'product-1',
  productName: 'Layer Feed',
  productDescription: 'Complete feed',
  categoryId: 'category-1',
  inStock: true,
}

describe('ProductCard category badge', () => {
  it('displays the category name from the product response', () => {
    render(<MemoryRouter><ProductCard product={{ ...product, categoryName: 'Animal Feeds' }} onAdd={() => {}} /></MemoryRouter>)

    expect(screen.getByText('Animal Feeds')).toBeInTheDocument()
  })

  it('falls back to the nested category name when needed', () => {
    render(<MemoryRouter><ProductCard product={{ ...product, category: { categoryName: 'Feeds' } }} onAdd={() => {}} /></MemoryRouter>)

    expect(screen.getByText('Feeds')).toBeInTheDocument()
  })

  it('shows Uncategorized when no category name is available', () => {
    render(<MemoryRouter><ProductCard product={product} onAdd={() => {}} /></MemoryRouter>)

    expect(screen.getByText('Uncategorized')).toBeInTheDocument()
  })

  it('links the product content to its detail URL and sends Add clicks to the parent', () => {
    const onAdd = vi.fn()
    render(<MemoryRouter><ProductCard product={product} onAdd={onAdd} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'View Layer Feed details' })).toHaveAttribute(
      'href',
      '/products/product-1',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledWith(product)
  })
})
