import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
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
    render(<ProductCard product={{ ...product, categoryName: 'Animal Feeds' }} onAdd={() => {}} />)

    expect(screen.getByText('Animal Feeds')).toBeInTheDocument()
  })

  it('falls back to the nested category name when needed', () => {
    render(<ProductCard product={{ ...product, category: { categoryName: 'Feeds' } }} onAdd={() => {}} />)

    expect(screen.getByText('Feeds')).toBeInTheDocument()
  })

  it('shows Uncategorized when no category name is available', () => {
    render(<ProductCard product={product} onAdd={() => {}} />)

    expect(screen.getByText('Uncategorized')).toBeInTheDocument()
  })
})
