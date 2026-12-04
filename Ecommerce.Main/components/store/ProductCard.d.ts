import type { Product } from '../../src/api'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product) => void
  added?: boolean
}

export default function ProductCard(props: ProductCardProps): JSX.Element
