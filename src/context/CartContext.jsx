import { createContext, useContext, useMemo, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'dashora-cart-v1'

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter((item) => item?.id && Number.isInteger(item.quantity) && item.quantity > 0) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)

  function updateCart(updater) {
    setItems((current) => {
      const next = updater(current)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  const value = useMemo(() => ({
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    add(product) {
      updateCart((current) => {
        const found = current.find((item) => item.id === product.id)
        return found
          ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
          : [...current, { ...product, quantity: 1 }]
      })
    },
    change(id, amount) {
      updateCart((current) => current
        .map((item) => item.id === id ? { ...item, quantity: item.quantity + amount } : item)
        .filter((item) => item.quantity > 0))
    },
    remove(id) {
      updateCart((current) => current.filter((item) => item.id !== id))
    },
    clear() {
      updateCart(() => [])
    },
  }), [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
