import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, Tag, Truck } from 'lucide-react'

const slides = [
  {
    icon: Truck,
    title: 'Free shipping on orders over ₱3,000',
    subtitle: 'Across all the provinces we serve.',
    buttonLabel: 'Start shopping',
    image: 'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/b0180eae5_generated_image.png',
  },
  {
    icon: Tag,
    title: 'Feed Sale — 10% off all Animal Feeds',
    subtitle: 'Promo runs until end of the month.',
    buttonLabel: 'Shop feeds',
    image: 'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/d36061aa5_generated_image.png',
  },
  {
    icon: Sparkles,
    title: 'New: Hybrid corn seeds now in stock.',
    subtitle: 'High-yield, drought-tolerant varieties.',
    buttonLabel: 'Browse seeds',
    image: 'https://media.base44.com/images/public/6a8e324dae5ca7b41e515045/351e576cd_generated_image.png',
  },
]

export default function PromoBanner() {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeSlide = slides[activeIndex]
  const SlideIcon = activeSlide.icon

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveIndex(index => (index + 1) % slides.length)
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [])

  const showPrevious = () => {
    setActiveIndex(index => (index - 1 + slides.length) % slides.length)
  }

  const showNext = () => {
    setActiveIndex(index => (index + 1) % slides.length)
  }

  return (
    <section
      className="promo-banner relative grid min-h-48 w-full min-w-0 grid-cols-1 overflow-hidden rounded-2xl bg-[#6E0B0B] text-[#FFF7F4] sm:min-h-80 sm:grid-cols-2"
      aria-label="Store promotions"
      aria-roledescription="carousel"
    >
      <div className="flex h-full w-full min-w-0 flex-col items-start justify-center gap-1.5 px-10 py-3 sm:gap-[9px] sm:px-12 sm:py-6 lg:px-12 lg:py-8">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFF7F4]/10 sm:h-8 sm:w-8">
          <SlideIcon aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <h2 className="w-full max-w-[38rem] break-words font-display text-xs font-semibold leading-tight tracking-tight text-white sm:text-lg lg:text-[22.5px]">
          {activeSlide.title}
        </h2>
        <p className="w-full break-words text-[9px] text-[#FFF7F4]/70 sm:text-xs">
          {activeSlide.subtitle}
        </p>
        <span className="inline-flex max-w-full items-center justify-center rounded-full bg-[#FFF7F4] px-5 py-2 text-center text-[9px] font-medium leading-snug text-[#6E0B0B] sm:px-6 sm:py-3 sm:text-[10px]">
          {activeSlide.buttonLabel}
        </span>
      </div>

      <div className="relative hidden min-h-80 min-w-0 overflow-hidden sm:block">
        <img
          src={activeSlide.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>

      <button
        type="button"
        aria-label="Previous"
        onClick={showPrevious}
        className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#121212]/40 text-white transition-colors hover:bg-[#121212]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-3 sm:h-8 sm:w-8"
      >
        <ChevronLeft aria-hidden="true" className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
      </button>
      <button
        type="button"
        aria-label="Next"
        onClick={showNext}
        className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#121212]/40 text-white transition-colors hover:bg-[#121212]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-3 sm:h-8 sm:w-8"
      >
        <ChevronRight aria-hidden="true" className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
      </button>

      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
        {slides.map((slide, index) => (
          <button
            type="button"
            key={slide.buttonLabel}
            aria-label={`Slide ${index + 1}`}
            aria-current={index === activeIndex ? 'true' : undefined}
            onClick={() => setActiveIndex(index)}
            className={`h-1.5 rounded-full transition-[width,background-color] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              index === activeIndex ? 'w-5 bg-[#FFF7F4]' : 'w-1.5 bg-[#FFF7F4]/40'
            }`}
          />
        ))}
      </div>
    </section>
  )
}
