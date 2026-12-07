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
      className="relative grid w-full grid-cols-1 overflow-hidden rounded-2xl bg-[#6E0B0B] text-[#FFF7F4] sm:grid-cols-[minmax(0,60%)_40%]"
      aria-label="Store promotions"
      aria-roledescription="carousel"
    >
      <div className="flex flex-col items-start justify-center gap-2 p-4 sm:gap-3 sm:p-8 lg:p-10">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF7F4]/10 sm:h-11 sm:w-11">
          <SlideIcon aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <h2 className="font-display text-base font-semibold leading-tight tracking-tight sm:text-2xl lg:text-3xl">
          {activeSlide.title}
        </h2>
        <p className="text-xs text-[#FFF7F4]/70 sm:text-base">
          {activeSlide.subtitle}
        </p>
        <span className="rounded-full bg-[#FFF7F4] px-6 py-3 text-[11px] font-medium text-[#6E0B0B] sm:px-8 sm:py-4 sm:text-xs">
          {activeSlide.buttonLabel}
        </span>
      </div>

      <div className="relative hidden min-h-[18rem] overflow-hidden sm:block">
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
        className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#121212]/40 text-white transition-colors hover:bg-[#121212]/60 sm:left-3"
      >
        <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </button>
      <button
        type="button"
        aria-label="Next"
        onClick={showNext}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#121212]/40 text-white transition-colors hover:bg-[#121212]/60 sm:right-3"
      >
        <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </button>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2">
        {slides.map((slide, index) => (
          <button
            type="button"
            key={slide.buttonLabel}
            aria-label={`Slide ${index + 1}`}
            aria-current={index === activeIndex ? 'true' : undefined}
            onClick={() => setActiveIndex(index)}
            className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
              index === activeIndex ? 'w-5 bg-[#FFF7F4]' : 'w-1.5 bg-[#FFF7F4]/40'
            }`}
          />
        ))}
      </div>
    </section>
  )
}
