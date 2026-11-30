import { useState } from 'react'

type LazyImageProps = {
  src: string
  alt: string
  width: number
  height: number
  className?: string
}

export default function LazyImage({ src, alt, width, height, className = '' }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false)

  return <span className={`lazy-media ${loaded ? 'is-loaded' : ''} ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
    {!loaded && <span className="lazy-skeleton" aria-hidden="true" />}
    <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} />
  </span>
}
