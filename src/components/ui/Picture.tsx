export interface PictureProps {
  avifSrcSet?: string;
  webpSrcSet?: string;
  src: string;
  alt: string;
  sizes?: string;
  width?: number;
  height?: number;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  className?: string;
}

/**
 * Progressive-enhancement <picture> helper delivering AVIF → WebP → JPEG fallback
 * with explicit aspect dimensions to avoid CLS.
 */
export function Picture({
  avifSrcSet,
  webpSrcSet,
  src,
  alt,
  sizes,
  width,
  height,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  className = '',
}: PictureProps) {
  return (
    <picture>
      {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />}
      {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        className={className}
      />
    </picture>
  );
}
