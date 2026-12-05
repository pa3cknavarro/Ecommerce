import BrandLogo from './BrandLogo'

/** @param {{ icon?: import('react').ElementType, title: string, subtitle?: string, footer?: import('react').ReactNode, children?: import('react').ReactNode }} props */
export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <main className="auth-page flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-2xl">
        <header className="mb-12 text-center">
          <BrandLogo className="mx-auto mb-8 w-32 sm:w-36" />
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 text-lg font-medium text-muted-foreground">{subtitle}</p>}
        </header>
        <section className="rounded-2xl border bg-card p-8 shadow-sm sm:p-12">
          {children}
          {footer && <footer className="mt-6 text-center text-sm">{footer}</footer>}
        </section>
      </div>
    </main>
  );
}
