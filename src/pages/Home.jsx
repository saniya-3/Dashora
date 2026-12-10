import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, ArrowRight, ArrowUpRight, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Footer from '../components/Footer.jsx'
import ProductCard from '../components/ProductCard.jsx'
import Photo from '../components/Photo.jsx'
import { categories } from '../data/categories.js'
import { api } from '../services/api.js'

export default function Home() {
  const [products, setProducts] = useState([])
  const [catalogueError, setCatalogueError] = useState('')
  const [catalogueLoading, setCatalogueLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setCatalogueLoading(true)
    setCatalogueError('')
    api.getProducts({ signal: controller.signal })
      .then(setProducts)
      .catch((error) => {
        if (error.name !== 'AbortError') setCatalogueError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setCatalogueLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return products.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category
      const matchesQuery = !search || `${product.name} ${product.category} ${product.detail}`.toLowerCase().includes(search)
      return matchesCategory && matchesQuery
    })
  }, [category, products, query])

  function selectCategory(name) {
    setCategory(name)
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Header query={query} onSearch={setQuery} />
      <main>
        <section className="hero-section">
          <div className="hero-inner">
            <motion.div className="hero-content" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }}>
              <span className="eyebrow"><span className="eyebrow-dot" /> YOUR NEIGHBOURHOOD, ON YOUR CLOCK</span>
              <h1>Everything you need.<br /><span>Before you even wait.</span></h1>
              <p>Good food, everyday essentials, and the little things you forgot — at your door in about 10 minutes.</p>
              <div className="hero-actions"><a className="button button-lime" href="#shop">Shop now <ArrowRight size={18} /></a><span className="hero-delivery"><Clock3 size={16} /> Quick delivery, always</span></div>
              <div className="hero-proof"><div className="proof-avatars"><span>🥑</span><span>🍊</span><span>🥛</span></div><span><b>Locally picked.</b><br />Loved around the corner.</span></div>
            </motion.div>
            <motion.div className="hero-art" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.12 }}>
              <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
              <div className="hero-image-card"><Photo src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=88" alt="Fresh colorful produce at a local market" /></div>
              <div className="floating-item float-orange">🍊</div><div className="floating-item float-avocado">🥑</div><div className="floating-item float-leaf">🌿</div>
              <div className="fast-badge"><span className="fast-icon"><Clock3 size={17} /></span><span><b>10 min</b><small>That's the Dashora way</small></span></div>
              <div className="hero-sticker"><Sparkles size={14} /> FRESH, ALWAYS</div>
            </motion.div>
          </div>
          <a className="scroll-cue" href="#shop"><ArrowDown size={15} /> GOOD THINGS BELOW</a>
        </section>

        <section className="promo-strip" aria-label="Promotion">
          <span className="promo-spark">✳</span><p><b>Fresh picks. Crazy quick delivery.</b><span> Your neighbourhood's new favourite way to shop.</span></p><span className="promo-side">GOOD THINGS, RIGHT AROUND THE CORNER <ArrowUpRight size={16} /></span>
        </section>

        <section className="category-section content-width" id="categories">
          <div className="section-heading"><div><span className="section-kicker">A LITTLE BIT OF EVERYTHING</span><h2>What are you craving?</h2></div><button className={`text-link ${category === 'All' ? 'active-link' : ''}`} onClick={() => setCategory('All')}>See everything <ArrowRight size={16} /></button></div>
          <div className="category-grid">
            {categories.map((item, index) => <motion.button key={item.name} className={`category-card tone-${item.tone} ${category === item.name ? 'selected' : ''}`} onClick={() => selectCategory(item.name)} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.04 }}><span className="category-illustration">{item.icon}</span><span className="category-name">{item.name}</span><ArrowUpRight className="category-arrow" size={16} /></motion.button>)}
          </div>
        </section>

        <section className="product-section content-width" id="shop">
          <div className="section-heading product-heading"><div><span className="section-kicker">{query ? 'YOUR SEARCH, SORTED' : 'THE NEIGHBOURHOOD FAVOURITES'}</span><h2>{query ? `Results for “${query}”` : category === 'All' ? 'Popular near you' : category}</h2></div><span className="product-count">{filtered.length} lovely finds</span></div>
          <div className="filter-row"><button className={`filter-chip ${category === 'All' ? 'filter-active' : ''}`} onClick={() => setCategory('All')}>All items</button>{categories.map((item) => <button key={item.name} className={`filter-chip ${category === item.name ? 'filter-active' : ''}`} onClick={() => setCategory(item.name)}>{item.name}</button>)}</div>
          {catalogueLoading ? <div className="empty-results" role="status"><span>✳</span><h3>Fetching the fresh picks…</h3></div> : catalogueError ? <div className="empty-results" role="alert"><span>⚠️</span><h3>We couldn’t load the catalogue</h3><p>{catalogueError}. Check that the Dashora API is running, then try again.</p><button className="button button-dark" onClick={() => setReloadKey((current) => current + 1)}>Try again</button></div> : filtered.length ? <div className="product-grid">{filtered.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div> : <div className="empty-results"><span>🔎</span><h3>No matching goodies just yet</h3><p>Try a different search or browse all of our fresh picks.</p><button className="button button-dark" onClick={() => { setQuery(''); setCategory('All') }}>Show all products</button></div>}
        </section>

        <section className="promise-banner content-width"><div className="promise-orb">✳</div><div><span className="section-kicker">A SMALL PROMISE, KEPT EVERY DAY</span><h2>More living.<br /><span>Less running errands.</span></h2><p>From the first cup of chai to the last-minute dinner plan — we've got your neighbourhood covered.</p><Link className="button button-lime" to="/checkout">Make it a Dashora day <ArrowRight size={17} /></Link></div><div className="promise-image"><Photo src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85" alt="A colorful, freshly prepared meal" loading="lazy" /><div className="promise-caption"><span>✦</span> FRESHNESS, MEET YOUR FRONT DOOR</div></div></section>
      </main>
      <Footer />
    </>
  )
}
