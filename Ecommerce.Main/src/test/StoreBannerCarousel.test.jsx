import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import StoreBannerCarousel from '../../components/store/StoreBannerCarousel'
import { getStoreBannerSlides } from '../../components/store/storeBannerConfig'

const slides = [
  { id: 'one', imageUrl: '/one.jpg', alt: 'Featured product: One' },
  { id: 'two', imageUrl: '/two.jpg', alt: 'Featured product: Two' },
  { id: 'three', imageUrl: '/three.jpg', alt: 'Featured product: Three' },
]

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('StoreBannerCarousel', () => {
  it('supports next, previous, and direct slide selection', () => {
    render(<StoreBannerCarousel slides={slides} />)

    const track = screen.getByRole('region', { name: 'Featured product images' }).firstChild
    fireEvent.click(screen.getByRole('button', { name: 'Next banner' }))
    expect(track).toHaveStyle({ transform: 'translate3d(-100%, 0, 0)' })

    fireEvent.click(screen.getByRole('button', { name: 'Go to banner 3' }))
    expect(track).toHaveStyle({ transform: 'translate3d(-200%, 0, 0)' })

    fireEvent.click(screen.getByRole('button', { name: 'Previous banner' }))
    expect(track).toHaveStyle({ transform: 'translate3d(-100%, 0, 0)' })
  })

  it('rotates automatically and pauses while hovered', () => {
    vi.useFakeTimers()
    render(<StoreBannerCarousel slides={slides} />)

    const carousel = screen.getByRole('region', { name: 'Featured product images' })
    const track = carousel.firstChild
    act(() => vi.advanceTimersByTime(5000))
    expect(track).toHaveStyle({ transform: 'translate3d(-100%, 0, 0)' })

    fireEvent.mouseEnter(carousel)
    act(() => vi.advanceTimersByTime(10_000))
    expect(track).toHaveStyle({ transform: 'translate3d(-100%, 0, 0)' })

    fireEvent.mouseLeave(carousel)
    act(() => vi.advanceTimersByTime(5000))
    expect(track).toHaveStyle({ transform: 'translate3d(-200%, 0, 0)' })
  })

  it('supports touch swipes', () => {
    render(<StoreBannerCarousel slides={slides} />)

    const carousel = screen.getByRole('region', { name: 'Featured product images' })
    const track = carousel.firstChild
    fireEvent.touchStart(carousel, { touches: [{ clientX: 240 }] })
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 100 }] })

    expect(track).toHaveStyle({ transform: 'translate3d(-100%, 0, 0)' })
  })

  it('uses distinct product image URLs as the banner slide configuration', () => {
    expect(getStoreBannerSlides([
      { productId: 'one', productName: 'First', productImageUrl: ' /one.jpg ' },
      { productId: 'two', productName: 'Second', productImageUrl: '/one.jpg' },
      { productId: 'three', productName: 'Third', productImageUrl: '/three.jpg' },
      { productId: 'four', productName: 'No image', productImageUrl: '' },
    ])).toEqual([
      { id: 'one', imageUrl: '/one.jpg', alt: 'Featured product: First' },
      { id: 'three', imageUrl: '/three.jpg', alt: 'Featured product: Third' },
    ])
  })
})
