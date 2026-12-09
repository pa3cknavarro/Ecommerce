import type { Product, ProductUnitPrice } from '../../src/api'

interface ProductDetailProps {
  provinceId?: string
  cartReady: boolean
  availabilityLoading?: boolean
  availabilityError?: boolean
  onRetryAvailability?: () => void
  onAddToCart: (product: Product, unitPrice: ProductUnitPrice, quantity: number) => void
}

export default function ProductDetail(props: ProductDetailProps): JSX.Element
