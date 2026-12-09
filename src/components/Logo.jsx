import { Link } from 'react-router-dom'

export default function Logo({ light = false }) {
  return (
    <Link className={`brand ${light ? 'brand-light' : ''}`} to="/" aria-label="Dashora home">
      <svg className="brand-mark" viewBox="0 0 42 42" role="img" aria-label="Dashora">
        <path d="M7 10.5h17.5c8.3 0 13.5 4.2 13.5 10.5s-5.2 10.5-13.5 10.5H7l9-10.5-9-10.5Z" fill="currentColor" />
        <path d="M21 13.5h7.5c4.5 0 7.5 3 7.5 7.5s-3 7.5-7.5 7.5H21l6.3-7.5L21 13.5Z" fill="#17152B" />
      </svg>
      <span>DASHORA</span>
    </Link>
  )
}
