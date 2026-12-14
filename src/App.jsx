import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import Checkout from './pages/Checkout'
import Pay from './pages/Pay'
import Account, { OrderDetail, Track } from './pages/Account'
import { Policy, About, Contact } from './pages/Static'
import NotFound from './pages/NotFound'
import { useSite } from './lib/content'

const ProductReview = () => <Product review />
function PolicyRoute() { const { slug } = useParams(); const { pages } = useSite(); return pages.some((p) => p.slug === slug) ? <Policy slug={slug} /> : <NotFound /> }

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/:cat" element={<Shop />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="product/:slug/review" element={<ProductReview />} />
        <Route path="cart" element={<Cart />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="checkout/:step" element={<Checkout />} />
        <Route path="pay/:id" element={<Pay />} />
        <Route path="pay/:id/:step" element={<Pay />} />
        <Route path="account" element={<Account />} />
        <Route path="orders" element={<Account ordersView />} />
        <Route path="order/:id" element={<OrderDetail />} />
        <Route path="track" element={<Track />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="delivery" element={<Navigate to="/shipping" replace />} />
        <Route path=":slug" element={<PolicyRoute />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
