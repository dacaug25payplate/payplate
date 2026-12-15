import { useState } from "react";

/**
 * Renders an image with a clean hospitality placeholder if the image fails to load or URL is empty.
 */
function SafeImage({ src, alt, className = "", style }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`d-flex align-items-center justify-content-center bg-light text-muted ${className}`}
        style={style}
        aria-label={alt || "Dish image placeholder"}
      >
        <i className="bi bi-image fs-3 opacity-50" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}

export default SafeImage;
