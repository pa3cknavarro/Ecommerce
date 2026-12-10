import type { Product } from '../../src/api'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product, trigger: HTMLButtonElement) => void
  onOpen?: (product: Product, trigger: HTMLAnchorElement) => void
}

export default function ProductCard(props: ProductCardProps): JSX.Element
