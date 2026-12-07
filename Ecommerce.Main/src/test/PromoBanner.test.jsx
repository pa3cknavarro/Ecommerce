import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PromoBanner from '../../components/store/PromoBanner'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('PromoBanner', () => {
  it('uses the full parent width with balanced responsive columns and a flexible content column', () => {
    const { container } = render(<PromoBanner />)

    const banner = container.querySelector('section')
    const content = banner.firstElementChild
    const imagePanel = content.nextElementSibling

    expect(banner).toHaveClass('w-full', 'min-w-0', 'sm:grid-cols-2')
    expect(content).toHaveClass('h-full', 'w-full', 'min-w-0')
    expect(screen.getByRole('heading', { name: 'Free shipping on orders over ₱3,000' }))
      .toHaveClass('w-full', 'text-white')
    expect(imagePanel).toHaveClass('hidden', 'sm:block', 'min-w-0', 'overflow-hidden')
    expect(imagePanel.querySelector('img')).toHaveClass('h-full', 'w-full', 'object-cover')
  })

  it('renders the first promotion and advances through the supplied slides', () => {
    const { container } = render(<PromoBanner />)

    expect(screen.getByText('Free shipping on orders over ₱3,000')).toBeInTheDocument()
    expect(screen.getByText('Across all the provinces we serve.')).toBeInTheDocument()
    expect(screen.getByText('Start shopping')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/b0180eae5_generated_image.png',
    )
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(container.querySelector('img')).toHaveClass('object-cover')

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Feed Sale — 10% off all Animal Feeds')).toBeInTheDocument()
    expect(screen.getByText('Promo runs until end of the month.')).toBeInTheDocument()
    expect(screen.getByText('Shop feeds')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/d36061aa5_generated_image.png',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    const heading = screen.getByRole('heading', { name: 'New: Hybrid corn seeds now in stock.' })
    expect(heading).toHaveClass('text-white', 'sm:text-lg', 'lg:text-[22.5px]')
    expect(screen.getByText('High-yield, drought-tolerant varieties.')).toBeInTheDocument()
    expect(screen.getByText('Browse seeds')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/351e576cd_generated_image.png',
    )
    expect(container.querySelector('section')).toHaveClass('sm:grid-cols-2', 'sm:min-h-80')

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Free shipping on orders over ₱3,000')).toBeInTheDocument()
  })

  it('wraps backward and supports direct selection from the slide indicators', () => {
    render(<PromoBanner />)

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText('New: Hybrid corn seeds now in stock.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Slide 2' }))
    expect(screen.getByText('Feed Sale — 10% off all Animal Feeds')).toBeInTheDocument()
  })

  it('automatically advances every five seconds and clears its timer on unmount', () => {
    vi.useFakeTimers()
    const { unmount } = render(<PromoBanner />)

    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText('Feed Sale — 10% off all Animal Feeds')).toBeInTheDocument()

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
