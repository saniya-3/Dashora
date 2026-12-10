import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useCart } from '../context/CartContext.jsx'
import Photo from './Photo.jsx'

export default function ProductCard({ product, index = 0 }) {
  const { items, add, change } = useCart()
  const quantity = items.find((item) => item.id === product.id)?.quantity || 0

  return (
    <motion.article className="product-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.035, 0.22) }}>
      <div className="product-photo-wrap">
        {product.tag && <span className="product-tag">{product.tag}</span>}
        {product.originalPrice && <span className="discount-tag">{Math.round((1 - product.price / product.originalPrice) * 100)}% off</span>}
        <Photo className="product-photo" src={product.image} alt={product.name} loading="lazy" />
        {quantity ? (
          <div className="quantity-control">
            <button type="button" onClick={() => change(product.id, -1)} aria-label={`Remove one ${product.name}`}>−</button>
            <span>{quantity}</span>
            <button type="button" onClick={() => change(product.id, 1)} aria-label={`Add one ${product.name}`}>+</button>
          </div>
        ) : (
          <button type="button" className="add-button" onClick={() => add(product)} disabled={product.stock === 0} aria-label={product.stock === 0 ? `${product.name} is out of stock` : `Add ${product.name} to cart`}>{product.stock === 0 ? 'Sold out' : <><Plus size={19} /> Add</>}</button>
        )}
      </div>
      <div className="product-copy">
        <strong>{product.name}</strong>
        <span className="product-detail">{product.detail}</span>
        <div className="product-price"><b>₹{product.price}</b>{product.originalPrice && <del>₹{product.originalPrice}</del>}</div>
      </div>
    </motion.article>
  )
}
