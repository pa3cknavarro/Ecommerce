// Imports React effects and local UI state.
import { useEffect, useState } from 'react'
// Imports TanStack Query hooks to separate server state from UI state.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Clock3, LayoutGrid, LogOut, ShoppingCart, Sprout, TrendingUp } from 'lucide-react'
// Imports structured API errors and typed product models from the centralized client.
import { Category, EcommerceApiError, Product, ecommerceApi } from './api'
import { useAuth } from './lib/AuthContext'
import CustomerMenu from '../components/store/CustomerMenu'
import NotificationBell from '../components/store/NotificationBell'
import ProductCard from '../components/store/ProductCard'
import BrandLogo from '../components/BrandLogo'
import AppBanner from '../components/store/AppBanner'
import CartPanel from '../components/store/CartPanel'
// Imports Zod so the checkout payload is validated before transmission.
import { z } from 'zod'

// Represents one browser cart row and its associated API product contract.
interface CartItem {
  // Keeps the product response needed for display and identity.
  product: Product
  // Keeps the quantity that will be submitted with the order.
  quantity: number
}

// Validates the complete order payload before it crosses the network boundary.
const orderSchema = z.object({
  // Requires the demo customer identifier to be a UUID.
  customerId: z.string().uuid(),
  shippingProvinceId: z.string().uuid().optional(),
  // Requires freight to be present and nonnegative.
  orderFreight: z.number().nonnegative(),
  // Requires the order discount to be present and nonnegative.
  discountAmount: z.number().nonnegative(),
  // Requires a string comment field.
  comment: z.string(),
  // Requires the creator audit field to be a string.
  createdBy: z.string(),
  // Requires the modifier audit field to be a string.
  modifiedBy: z.string(),
  // Requires at least one detailed order line.
  orderDetail: z.array(z.object({
    // Requires each product identifier to be a UUID.
    productId: z.string().uuid(),
    // Requires each unit-of-measure identifier to be a UUID.
    uomId: z.string().uuid(),
    // Requires positive quantity because an order line cannot be empty or negative.
    quantity: z.number().positive(),
    // Requires a nonnegative unit price.
    unitPrice: z.number().nonnegative(),
    // Requires nonnegative line freight.
    itemFreight: z.number().nonnegative(),
    // Requires nonnegative line discount.
    discountAmount: z.number().nonnegative(),
    // Requires a string comment for the order detail.
    comment: z.string(),
  })).min(1),
})

// Defines the API-backed storefront component and its feature interactions.
export default function App() {
  const { user, logout } = useAuth()
  const [cartOpen, setCartOpen] = useState(false)
  // Tracks the product search field value.
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [productFilter, setProductFilter] = useState<'all' | 'best-sellers' | 'recently-bought'>('all')
  // Tracks user-visible API or validation errors.
  const [error, setError] = useState('')
  // Loads the cart from browser storage and tracks subsequent cart changes.
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartUserId, setCartUserId] = useState<string | null>(null)
  // Tracks a successful checkout notification.
  const [orderMessage, setOrderMessage] = useState('')

  const profileQuery = useQuery({
    queryKey: ['customer-profile', user?.customerId],
    queryFn: ecommerceApi.getCustomerProfile,
    enabled: Boolean(user?.customerId),
  })
  const provinceId = profileQuery.data?.provinceId ?? ''
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => ecommerceApi.getCategories(),
  })
  // Caches product search results and exposes loading and error states.
  const productsQuery = useQuery({
    // Separates cache entries for search, category, and delivery province.
    queryKey: ['products', search, categoryId, provinceId],
    // Requests products while forwarding React Query cancellation.
    queryFn: ({ signal }) => ecommerceApi.getProducts(search, categoryId || undefined, 1, signal, provinceId || undefined),
  })
  const bestSellersQuery = useQuery({
    queryKey: ['best-sellers', search, categoryId, provinceId],
    queryFn: ({ signal }) => ecommerceApi.getBestSellers(search, categoryId || undefined, 1, signal, provinceId || undefined),
    enabled: productFilter === 'best-sellers',
  })
  const recentlyBoughtQuery = useQuery({
    queryKey: ['recently-bought', user?.customerId, search, categoryId, provinceId],
    queryFn: ({ signal }) => ecommerceApi.getRecentlyBoughtProducts(search, categoryId || undefined, 1, signal, provinceId || undefined),
    enabled: productFilter === 'recently-bought' && Boolean(user?.customerId),
  })
  const ordersQuery = useQuery({
    queryKey: ['orders', user?.customerId],
    queryFn: () => ecommerceApi.getOrders(),
    enabled: Boolean(user?.customerId),
  })
  // Gives the order mutation access to the application cache.
  const queryClient = useQueryClient()
  // Defines the order submission lifecycle and cache invalidation behavior.
  const orderMutation = useMutation({
    // Sends the validated order through the API client.
    mutationFn: (order: unknown) => ecommerceApi.createOrder(order),
    // Refreshes product server state after a successful order.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })

  // Persists browser cart changes after every quantity or item update.
  useEffect(() => {
    if (!user?.id) return
    try {
      const saved = localStorage.getItem(`ecommerce-cart:${user.id}`)
      setCart(saved ? JSON.parse(saved) : [])
    } catch {
      setCart([])
    }
    setCartUserId(user.id)
  }, [user?.id])

  useEffect(() => {
    if (user?.id && cartUserId === user.id) {
      localStorage.setItem(`ecommerce-cart:${user.id}`, JSON.stringify(cart))
    }
  }, [cart, cartUserId, user?.id])

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const featuredImage = productsQuery.data?.items.find(product => product.productImageUrl)?.productImageUrl
  const catalogQuery = productFilter === 'best-sellers'
    ? bestSellersQuery
    : productFilter === 'recently-bought'
      ? recentlyBoughtQuery
      : productsQuery

  // Adds a product to the cart or increments an existing cart line.
  function addToCart(product: Product) {
    // Updates cart state immutably for React rendering.
    setCart(current => {
      // Finds an existing row for this product.
      const existing = current.find(item => item.product.productId === product.productId)
      // Increments that row instead of duplicating it.
      if (existing) {
        // Maps the matching row to a quantity increment.
        return current.map(item => item.product.productId === product.productId
          // Preserves the row and adds one unit.
          ? { ...item, quantity: item.quantity + 1 }
          // Leaves unrelated rows unchanged.
          : item)
      }
      // Appends a new quantity-one row for an unseen product.
      return [...current, { product, quantity: 1 }]
    })
  }

  // Changes a cart quantity or removes zero and negative quantities.
  function updateQuantity(productId: string, quantity: number) {
    // Removes the line when its quantity is no longer positive.
    if (quantity <= 0) {
      // Filters the removed product out of the cart.
      setCart(current => current.filter(item => item.product.productId !== productId))
      // Stops quantity updates after removal.
      return
    }
    // Updates only the matching product line.
    setCart(current => current.map(item =>
      item.product.productId === productId ? { ...item, quantity } : item))
  }

  // Validates and submits the browser cart as an API order.
  async function checkout() {
    // Prevents an empty cart from creating an invalid order.
    if (!cart.length) return
    // Clears stale error text before submission.
    setError('')
    // Clears stale success text before submission.
    setOrderMessage('')
    if (!user?.customerId) {
      setError('This account is not linked to a customer profile and cannot place orders.')
      return
    }
    if (cart.some(item => !item.product.defaultPrice)) {
      setError('A product in your cart does not have a configured price.')
      return
    }
    try {
      // Converts demo cart state into the Zod-validated API payload.
      const order = orderSchema.parse({
        // Supplies the seeded demo customer.
        customerId: user.customerId,
        shippingProvinceId: provinceId || undefined,
        // Starts freight at zero because no backend shipping calculation is integrated.
        orderFreight: 0,
        // Starts the order discount at zero.
        discountAmount: 0,
        // Records the checkout source in the order comment.
        comment: 'Created from Ecommerce.Main',
        // Supplies the demo creator audit value.
        createdBy: user.username,
        // Supplies the demo modifier audit value.
        modifiedBy: user.username,
        // Maps cart rows into backend order-detail fields.
        orderDetail: cart.map(item => ({
          // Sends the selected product identifier.
          productId: item.product.productId,
          // Sends the unit selected by the API's default configured price.
          uomId: item.product.defaultPrice!.uomId,
          // Sends the cart quantity.
          quantity: item.quantity,
          // Sends the displayed value; the API recalculates from its price table.
          unitPrice: item.product.defaultPrice!.price,
          // Starts line freight at zero.
          itemFreight: 0,
          // Starts line discount at zero.
          discountAmount: 0,
          // Sends an empty optional line comment.
          comment: '',
        })),
      })
      // Executes the mutation and waits for the API response.
      await orderMutation.mutateAsync(order)
      // Clears the browser cart after successful persistence.
      setCart([])
      setCartOpen(false)
      // Announces checkout success to the user.
      setOrderMessage('Order created successfully.')
    } catch (cause) {
      // Shows a backend detail or a safe general checkout failure.
      setError(cause instanceof EcommerceApiError ? cause.apiError.detail : 'Unable to create order.')
    }
  }

  // Returns the React storefront structure.
  return (
    // Provides the top-level document container.
    <main className="storefront">
      <AppBanner />
      <header className="topbar">
        <a className="brand-lockup" href="/store" aria-label="CVAEC storefront home">
          <BrandLogo size="sm" />
        </a>
        <nav aria-label="Store navigation">
          <CustomerMenu
            user={user}
            customer={profileQuery.data}
            orders={ordersQuery.data?.items ?? []}
            onCustomerUpdate={updated => queryClient.setQueryData(['customer-profile', user?.customerId], updated)}
          />
          {user?.role === 'Admin' && <Link className="admin-pill" to="/admin">Admin</Link>}
          <NotificationBell />
          <button
            type="button"
            className="cart-button"
            aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart aria-hidden="true" />
            {cartCount > 0 && <span className="cart-count" aria-hidden="true">{cartCount}</span>}
          </button>
          <button type="button" className="logout-button" aria-label="Sign out" title="Sign out" onClick={() => void logout()}>
            <LogOut aria-hidden="true" />
          </button>
        </nav>
      </header>

      {/* Displays API and validation failures as an alert. */}
      {error && <p className="alert" role="alert">{error}</p>}
      {/* Displays successful checkout feedback as status text. */}
      {orderMessage && <p className="success" role="status">{orderMessage}</p>}

      <section className="store-hero">
        <div className="store-hero-copy">
          <p className="store-eyebrow">CVAEC · Farm and pet supplies</p>
          <h2>Everything your farm and pets need.</h2>
          <p>Quality essentials for growing, nourishing, and caring—selected for your home and business.</p>
          <button type="button" className="hero-action" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}>
            Browse products
          </button>
        </div>
        <div className="store-hero-art">
          {featuredImage ? (
            <img src={featuredImage} alt="" />
          ) : (
            <div className="hero-art-placeholder" aria-hidden="true">
              <Sprout className="h-28 w-28" strokeWidth={1} />
            </div>
          )}
        </div>
      </section>

        <section className="store-section" id="catalog">
          <div className="catalog-layout">
            <aside className="store-categories">
              <p className="store-eyebrow">Categories</p>
              <nav aria-label="Product categories">
                <button type="button" className={!categoryId ? 'selected' : ''} onClick={() => setCategoryId('')}>
                  <LayoutGrid aria-hidden="true" />
                  <span>All products</span>
                </button>
                {categoriesQuery.data?.items.map((category: Category) => (
                  <button
                    type="button"
                    key={category.categoryId}
                    className={categoryId === category.categoryId ? 'selected' : ''}
                    onClick={() => setCategoryId(category.categoryId)}
                  >
                    <Sprout aria-hidden="true" />
                    <span>{category.categoryName}</span>
                  </button>
                ))}
              </nav>
              {categoriesQuery.isError && (
                <p className="catalog-notice" role="alert">
                  {categoriesQuery.error instanceof EcommerceApiError ? categoriesQuery.error.apiError.detail : 'Unable to load product categories.'}
                </p>
              )}
            </aside>
            <div className="catalog-main">
              <div className="toolbar">
                <label className="search-field">
                  <span>Search products</span>
                  <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search products..." />
                </label>
                <div className="product-filters" role="group" aria-label="Product filters">
                  <button
                    type="button"
                    className={productFilter === 'best-sellers' ? 'selected' : ''}
                    aria-pressed={productFilter === 'best-sellers'}
                    onClick={() => setProductFilter(current => current === 'best-sellers' ? 'all' : 'best-sellers')}
                  >
                    <TrendingUp aria-hidden="true" />
                    Best sellers
                  </button>
                  <button
                    type="button"
                    className={productFilter === 'recently-bought' ? 'selected' : ''}
                    aria-pressed={productFilter === 'recently-bought'}
                    onClick={() => setProductFilter(current => current === 'recently-bought' ? 'all' : 'recently-bought')}
                  >
                    <Clock3 aria-hidden="true" />
                    Recently bought
                  </button>
                </div>
              </div>
              {productFilter === 'recently-bought' && !user?.customerId ? (
                <p>Link a customer profile to see recently bought products.</p>
              ) : catalogQuery.isPending ? <p>Loading products...</p> : catalogQuery.isError ? (
                <p role="alert">{catalogQuery.error instanceof EcommerceApiError ? catalogQuery.error.apiError.detail : 'Unable to load products.'}</p>
              ) : (
                catalogQuery.data?.items.length ? (
                  <div className="grid">
                    {catalogQuery.data.items.map(product => (
                      <ProductCard
                        key={product.productId}
                        product={product}
                        added={cart.some(item => item.product.productId === product.productId)}
                        onAdd={addToCart}
                      />
                    ))}
                  </div>
                ) : <p>No products found.</p>
              )}
            </div>
          </div>
      </section>

      <CartPanel
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cart}
        onQty={(item, change) => updateQuantity(item.product.productId, item.quantity + change)}
        onRemove={item => updateQuantity(item.product.productId, 0)}
        onCheckout={checkout}
        isCheckingOut={orderMutation.isPending}
        error={error}
      />
    {/* Closes the top-level React container. */}
    </main>
  )
}
