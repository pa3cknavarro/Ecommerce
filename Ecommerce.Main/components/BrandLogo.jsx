// Renders the supplied VAEC logo consistently across application pages.
export default function BrandLogo({ size = 'md', className = '' }) {
  return (
    <img
      src="/images/vaec-logo.svg"
      alt="VAEC"
      className={`block h-auto object-contain ${size === 'sm' ? 'w-24' : 'w-32 sm:w-36'} ${className}`}
    />
  )
}