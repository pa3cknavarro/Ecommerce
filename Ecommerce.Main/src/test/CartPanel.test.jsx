import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import CartPanel from '../../components/store/CartPanel'

afterEach(cleanup)

describe('CartPanel totals', () => {
  it('adds shipping cost to the subtotal for the grand total', () => {
    const items = [{
      product: {
        productId: 'product-1',
        productName: 'Layer Feed',
      },
      unitPrice: { unitPriceId: 'price-1', uomId: 'unit-1', price: 150, unit: 'bag' },
      quantity: 2,
    }]

    render(
      <CartPanel
        open
        onOpenChange={() => {}}
        items={items}
        onQty={() => {}}
        onRemove={() => {}}
        onCheckout={() => {}}
        shippingCost={50}
      />,
    )

    const subtotalRow = screen.getByText('Subtotal').parentElement
    const shippingRow = screen.getByText('Shipping Cost').parentElement
    const grandTotalRow = screen.getByText('Grand Total').parentElement

    expect(within(subtotalRow).getByText('₱300')).toBeInTheDocument()
    expect(within(shippingRow).getByText('₱50')).toBeInTheDocument()
    expect(within(grandTotalRow).getByText('₱350')).toBeInTheDocument()
    expect(grandTotalRow.parentElement).toHaveClass('border-t', 'pt-4')
  })
})
