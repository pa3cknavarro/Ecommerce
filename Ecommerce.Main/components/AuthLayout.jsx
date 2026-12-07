import BrandLogo from './BrandLogo'

/** @param {{ icon?: import('react').ElementType, title: string, subtitle?: string, footer?: import('react').ReactNode, children?: import('react').ReactNode }} props */
export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <main className="auth-page flex min-h-[100svh] items-center justify-center bg-background px-4 py-6 sm:py-10">
      <div className="w-full max-w-[32rem]">
        <header className="mb-6 text-center sm:mb-8">
          <BrandLogo className="mx-auto mb-5" />
          <h1 className="font-display text-[clamp(1.75rem,5vw,2.5rem)] font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-base font-medium text-muted-foreground sm:mt-3 sm:text-lg">{subtitle}</p>}
        </header>
        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6 md:p-8">
          {children}
          {footer && <footer className="mt-6 text-center text-sm">{footer}</footer>}
        </section>
      </div>
    </main>
  );
}
