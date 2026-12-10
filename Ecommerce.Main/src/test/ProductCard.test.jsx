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

  it('routes card and Add interactions through the modal handlers without duplicate clicks', () => {
    const onAdd = vi.fn()
    const onOpen = vi.fn()
    render(<MemoryRouter><ProductCard product={product} onAdd={onAdd} onOpen={onOpen} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'View Layer Feed details' })).toHaveAttribute(
      'href',
      '/store?productId=product-1',
    )
    const addButton = screen.getByRole('button', { name: 'Add' })
    fireEvent.click(addButton)
    expect(onAdd).toHaveBeenCalledWith(product, addButton)
    expect(onOpen).not.toHaveBeenCalled()

    const cardLink = screen.getByRole('link', { name: 'View Layer Feed details' })
    fireEvent.click(cardLink)
    expect(onOpen).toHaveBeenCalledWith(product, cardLink)
  })
})
