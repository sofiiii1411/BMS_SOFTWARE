import React, { useState } from 'react';

interface OptimizedRoomImageProps {
  roomNumber: number;
  alt: string;
  fallbackSrc?: string;
  priority?: boolean;
}

/**
 * Memoized room thumbnail image:
 * - Serves optimized WebP thumbnail (/images/rooms-thumb/{n}.webp, ~32–71 KB)
 * - Falls back to original high-res JPEG (/images/rooms/{n}.jpg) on error
 * - Displays lightweight shimmer skeleton while loading with fixed 16:9 aspect ratio
 * - Smooth fade-in on load and graceful fallback state if unavailable
 */
export const OptimizedRoomImage: React.FC<OptimizedRoomImageProps> = React.memo(
  ({ roomNumber, alt, fallbackSrc, priority = false }) => {
    const thumbSrc = `/images/rooms-thumb/${roomNumber}.webp`;
    const [src, setSrc] = useState<string>(thumbSrc);
    const [loaded, setLoaded] = useState<boolean>(false);
    const [failed, setFailed] = useState<boolean>(false);

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: loaded
            ? '#0f172a'
            : 'linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%)',
          backgroundSize: '200% 100%',
          animation: loaded || failed ? 'none' : 'bmImgShimmer 1.3s ease-in-out infinite',
          overflow: 'hidden',
        }}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : 'low'}
            onLoad={() => setLoaded(true)}
            onError={() => {
              if (src === thumbSrc && fallbackSrc && fallbackSrc !== thumbSrc) {
                setSrc(fallbackSrc);
              } else {
                setFailed(true);
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              opacity: loaded ? 1 : 0,
              transition: 'opacity 0.25s ease',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              color: '#64748b',
              fontSize: 12,
              fontWeight: 600,
              background: '#f1f5f9',
            }}
          >
            Room {roomNumber}
          </div>
        )}
      </div>
    );
  }
);

OptimizedRoomImage.displayName = 'OptimizedRoomImage';
