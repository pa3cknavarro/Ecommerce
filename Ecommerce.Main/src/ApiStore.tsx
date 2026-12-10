// Imports React effects and local UI state.
import { useEffect, useRef, useState } from 'react'
// Imports TanStack Query hooks to separate server state from UI state.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Clock3, LayoutGrid, LogOut, ShoppingCart, Sprout, TrendingUp } from 'lucide-react'
// Imports structured API errors and typed product models from the centralized client.
import { Category, EcommerceApiError, Product, ProductUnitPrice, ecommerceApi } from './api'
import { useAuth } from './lib/AuthContext'
import CustomerMenu from '../components/store/CustomerMenu'
import NotificationBell from '../components/store/NotificationBell'
import ProductCard from '../components/store/ProductCard'
import BrandLogo from '../components/BrandLogo'
import AppBanner from '../components/store/AppBanner'
import CartPanel from '../components/store/CartPanel'
import PromoBanner from '../components/store/PromoBanner'
import ProductDetailsModal from '../components/store/ProductDetailsModal'
// Imports Zod so the checkout payload is validated before transmission.
import { z } from 'zod'

// Represents one browser cart row and its associated API product contract.
interface CartItem {
  product: Product
  unitPrice: ProductUnitPrice | null
  quantity: number
}

const cartUnitPriceKey = (unitPrice: ProductUnitPrice | null) =>
  unitPrice?.unitPriceId || unitPrice?.uomId || ''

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
    // Requires the selected product-specific unit price identifier to be a UUID.
    unitPriceId: z.string().uuid().optional(),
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
  const { productId: pathProductId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const productId = pathProductId || new URLSearchParams(location.search).get('productId')
  const productTriggerRef = useRef<HTMLElement | null>(null)
  const previousProductIdRef = useRef(productId)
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

  useEffect(() => {
    if (previousProductIdRef.current && !productId) {
      productTriggerRef.current?.focus()
      productTriggerRef.current = null
    }
    previousProductIdRef.current = productId
  }, [productId])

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
      const savedItems = saved ? JSON.parse(saved) : []
      setCart(Array.isArray(savedItems)
        ? savedItems.map(item => ({
          ...item,
          unitPrice: item.unitPrice ?? item.product?.defaultPrice ?? null,
        }))
        : [])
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
  // Keeps the displayed shipping cost aligned with the current checkout freight.
  const shippingCost = 0
  const catalogQuery = productFilter === 'best-sellers'
    ? bestSellersQuery
    : productFilter === 'recently-bought'
      ? recentlyBoughtQuery
      : productsQuery

  function rememberProductTrigger(_product: Product, trigger: HTMLElement) {
    productTriggerRef.current = trigger
  }

  function openProduct(product: Product, trigger?: HTMLElement) {
    if (trigger) productTriggerRef.current = trigger
    navigate(`/store?productId=${encodeURIComponent(product.productId)}`, {
      state: { from: `${location.pathname}${location.search}` },
    })
  }

  function addToCart(product: Product, unitPrice: ProductUnitPrice, quantity: number) {
    if (!product.productId || !unitPrice.unitPriceId || !unitPrice.uomId ||
      !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error('Select a valid product, unit, and quantity.')
    }

    setCart(current => {
      const existing = current.find(item =>
        item.product.productId === product.productId &&
        cartUnitPriceKey(item.unitPrice) === cartUnitPriceKey(unitPrice))
      if (existing) {
        return current.map(item => item.product.productId === product.productId
          && cartUnitPriceKey(item.unitPrice) === cartUnitPriceKey(unitPrice)
          ? { ...item, quantity: item.quantity + quantity }
          : item)
      }
      return [...current, { product, unitPrice, quantity }]
    })
  }

  function updateQuantity(productId: string, unitPriceId: string, quantity: number) {
    if (quantity <= 0) {
      setCart(current => current.filter(item =>
        item.product.productId !== productId || cartUnitPriceKey(item.unitPrice) !== unitPriceId))
      return
    }
    setCart(current => current.map(item =>
      item.product.productId === productId && cartUnitPriceKey(item.unitPrice) === unitPriceId
        ? { ...item, quantity }
        : item))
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
    if (cart.some(item => !item.unitPrice)) {
      setError('A product in your cart does not have a configured price.')
      return
    }
    if (cart.some(item => !item.product.inStock)) {
      setError('A product in your cart is out of stock.')
      return
    }
    try {
      // Converts demo cart state into the Zod-validated API payload.
      const order = orderSchema.parse({
        // Supplies the seeded demo customer.
        customerId: user.customerId,
        shippingProvinceId: provinceId || undefined,
        // Uses the same shipping amount shown in the cart.
        orderFreight: shippingCost,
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
          // Sends the selected unit; the API validates and resolves its price.
          unitPriceId: item.unitPrice!.unitPriceId,
          uomId: item.unitPrice!.uomId,
          // Sends the cart quantity.
          quantity: item.quantity,
          // Sends the displayed value; the API recalculates from its price table.
          unitPrice: item.unitPrice!.price,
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

      <section className="store-section" id="catalog">
        <div className="mt-6 mb-6 sm:mt-8 sm:mb-8">
          <PromoBanner />
        </div>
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
                        onAdd={openProduct}
                        onOpen={rememberProductTrigger}
                      />
                    ))}
                  </div>
                ) : <p>No products found.</p>
              )}
            </div>
          </div>
      </section>

      {productId && (
        <ProductDetailsModal
          key={productId}
          productId={productId}
          onClose={() => {
            if (location.state?.from) navigate(-1)
            else navigate('/store', { replace: true })
          }}
          provinceId={provinceId || undefined}
          cartReady={cartUserId === user?.id}
          availabilityLoading={Boolean(user?.customerId && profileQuery.isPending)}
          availabilityError={Boolean(user?.customerId && profileQuery.isError)}
          onRetryAvailability={() => profileQuery.refetch()}
          onAddToCart={addToCart}
        />
      )}

      <CartPanel
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cart}
        onQty={(item, change) => updateQuantity(
          item.product.productId,
          cartUnitPriceKey(item.unitPrice),
          item.quantity + change,
        )}
        onRemove={item => updateQuantity(
          item.product.productId,
          cartUnitPriceKey(item.unitPrice),
          0,
        )}
        onCheckout={checkout}
        shippingCost={shippingCost}
        isCheckingOut={orderMutation.isPending}
        error={error}
      />
    {/* Closes the top-level React container. */}
    </main>
  )
}
