const fallbackImage = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420"><rect width="640" height="420" fill="#e8efdf"/><circle cx="320" cy="170" r="82" fill="#b9f36b"/><path d="M320 95c-48 54-45 99 0 126 43-31 45-73 0-126Z" fill="#668241"/><text x="320" y="310" text-anchor="middle" font-family="Arial,sans-serif" font-size="27" font-weight="700" fill="#17152b">DASHORA · FRESH PICKS</text></svg>')}`

export default function Photo({ src, alt, className, loading }) {
  return <img className={className} src={src} alt={alt} loading={loading} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage }} />
}
