// Renders the supplied VAEC logo consistently across application pages.
export default function BrandLogo({ size = 'md', className = '' }) {
  return (
    <img
      src="/images/vaec-logo.png"
      alt="VAEC"
      className={`block h-auto object-contain ${size === 'sm' ? 'w-20 sm:w-24' : 'w-28 sm:w-32'} ${className}`}
    />
  )
}