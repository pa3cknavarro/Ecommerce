import type { Product } from '../../src/api'

export interface StoreBannerSlide {
  id: string
  imageUrl: string
  alt: string
}

export function getStoreBannerSlides(products: Product[] = []): StoreBannerSlide[] {
  const seenImageUrls = new Set<string>()

  return products.flatMap(product => {
    const imageUrl = product.productImageUrl?.trim()
    if (!imageUrl || seenImageUrls.has(imageUrl)) return []

    seenImageUrls.add(imageUrl)
    return [{
      id: product.productId,
      imageUrl,
      alt: `Featured product: ${product.productName}`,
    }]
  })
}
