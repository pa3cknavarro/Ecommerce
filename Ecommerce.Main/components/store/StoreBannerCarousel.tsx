import { useEffect, useRef, useState, type FocusEvent, type TouchEvent } from 'react'
import { ChevronLeft, ChevronRight, Sprout } from 'lucide-react'
import type { StoreBannerSlide } from './storeBannerConfig'

interface StoreBannerCarouselProps {
  slides?: StoreBannerSlide[]
}

export default function StoreBannerCarousel({ slides = [] }: StoreBannerCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    setCurrentIndex(index => index < slides.length ? index : 0)
  }, [slides.length])

  useEffect(() => {
    if (slides.length < 2 || isHovered || hasFocus) return undefined

    const intervalId = window.setInterval(() => {
      setCurrentIndex(index => (index + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(intervalId)
  }, [hasFocus, isHovered, slides.length])

  const showPrevious = () => {
    setCurrentIndex(index => (index - 1 + slides.length) % slides.length)
  }
  const showNext = () => {
    setCurrentIndex(index => (index + 1) % slides.length)
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current
    const endX = event.changedTouches[0]?.clientX
    touchStartX.current = null

    if (slides.length < 2 || startX === null || endX === undefined || Math.abs(endX - startX) < 40) return
    if (endX < startX) showNext()
    else showPrevious()
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false)
  }

  return (
    <div
      className="store-banner-carousel"
      role="region"
      aria-label="Featured product images"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={handleBlur}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {slides.length === 0 ? (
        <div className="hero-art-placeholder" aria-hidden="true">
          <Sprout className="h-28 w-28" strokeWidth={1} />
        </div>
      ) : (
        <>
          <div
            className="store-banner-track"
            style={{ transform: `translate3d(-${currentIndex * 100}%, 0, 0)` }}
            aria-live="off"
          >
            {slides.map((slide, index) => (
              <div className="store-banner-slide" key={slide.id} aria-hidden={index !== currentIndex}>
                <img
                  src={slide.imageUrl}
                  alt={slide.alt}
                  loading={index === currentIndex ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </div>
            ))}
          </div>
          {slides.length > 1 && (
            <>
              <button
                type="button"
                className="store-banner-control store-banner-previous"
                aria-label="Previous banner"
                onClick={showPrevious}
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="store-banner-control store-banner-next"
                aria-label="Next banner"
                onClick={showNext}
              >
                <ChevronRight aria-hidden="true" />
              </button>
              <div className="store-banner-indicators" aria-label="Choose a banner">
                {slides.map((slide, index) => (
                  <button
                    type="button"
                    key={slide.id}
                    className={index === currentIndex ? 'selected' : ''}
                    aria-label={`Go to banner ${index + 1}`}
                    aria-current={index === currentIndex ? 'true' : undefined}
                    onClick={() => setCurrentIndex(index)}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
