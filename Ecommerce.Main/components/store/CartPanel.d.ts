import type { Product, ProductUnitPrice } from '../../src/api'

interface CartPanelItem {
  product: Product
  unitPrice: ProductUnitPrice | null
  quantity: number
}

interface CartPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: CartPanelItem[]
  onQty: (item: CartPanelItem, change: number) => void
  onRemove: (item: CartPanelItem) => void
  onCheckout: () => void | Promise<void>
  shippingCost?: number
  isCheckingOut?: boolean
  error?: string
}

export default function CartPanel(props: CartPanelProps): JSX.Element
