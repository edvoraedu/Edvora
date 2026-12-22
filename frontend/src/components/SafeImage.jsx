import React, { useState } from 'react';
import { getImageUrl } from '../utils/imageUtils';

// An uploaded picture that shows `fallback` when there is none or the file is gone,
// instead of the browser's broken-image icon. Children (e.g. an overlay) are shown
// only together with the picture.
export default function SafeImage({ src, width, fallback = null, alt = '', children, ...props }) {
  const [failedUrl, setFailedUrl] = useState('');
  const url = getImageUrl(src, width);
  if (!url || url === failedUrl) return fallback;
  return (
    <>
      <img {...props} src={url} alt={alt} onError={() => setFailedUrl(url)} />
      {children}
    </>
  );
}
