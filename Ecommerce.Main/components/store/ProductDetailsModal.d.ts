import type { Product, ProductUnitPrice } from '../../src/api'

interface ProductDetailsModalProps {
  productId: string
  onClose: () => void
  provinceId?: string
  cartReady: boolean
  availabilityLoading?: boolean
  availabilityError?: boolean
  onRetryAvailability?: () => void
  onAddToCart: (product: Product, unitPrice: ProductUnitPrice, quantity: number) => void
}

export default function ProductDetailsModal(props: ProductDetailsModalProps): JSX.Element
