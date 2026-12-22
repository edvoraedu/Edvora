import React from 'react';
import SafeImage from './SafeImage';
import { useSettings } from '../context/SettingsContext';
import defaultLogo from '../images/logo.jpg';

// The institute logo: the one uploaded in Super Admin > Institute Profile, or
// `defaultSrc` when none is uploaded or it cannot be loaded.
export default function BrandLogo({ defaultSrc = defaultLogo, alt = 'Edvora Logo', ...props }) {
  const { instituteLogo } = useSettings();
  return (
    <SafeImage
      {...props}
      src={instituteLogo}
      width={300}
      alt={alt}
      style={{ objectFit: 'contain' }} // an uploaded logo can be any shape, so never crop it
      fallback={<img {...props} src={defaultSrc} alt={alt} />}
    />
  );
}
