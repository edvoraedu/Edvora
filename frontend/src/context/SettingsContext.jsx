import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import API_CONFIG from '../config/api';
import { getImageUrl } from '../utils/imageUtils';
import { cacheLogoAsDataUrl } from '../utils/instituteBranding';
import { applyThemeConfig, getStoredThemeConfig, DEFAULT_THEME_CONFIG } from '../utils/themeManager';
import defaultLogo from '../images/logo.jpg';

const SettingsContext = createContext(null);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

export const SettingsProvider = ({ children }) => {
  const [instituteName, setInstituteName] = useState(() => {
    try {
      const stored = localStorage.getItem('instituteName');
      return (stored && stored !== 'EDUCO INSTITUTE' && stored !== 'Educo') ? stored : 'Edvora';
    } catch {
      return 'Edvora';
    }
  });

  const [instituteLogo, setInstituteLogo] = useState(() => {
    try {
      return localStorage.getItem('instituteLogo') || '';
    } catch {
      return '';
    }
  });

  const [landingPageConfig, setLandingPageConfig] = useState({});
  const [themeConfig, setThemeConfig] = useState(() => getStoredThemeConfig());
  const [loading, setLoading] = useState(true);

  // Apply cached theme config immediately on mount
  useEffect(() => {
    const cached = getStoredThemeConfig();
    applyThemeConfig(cached);
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/settings`);
      const data = await res.json();
      if (data && data.success && data.data) {
        const name = (data.data.instituteName && data.data.instituteName !== 'EDUCO INSTITUTE') ? data.data.instituteName : 'Edvora';
        const logo = data.data.instituteLogo || '';
        const landing = data.data.landingPageConfig || {};
        const theme = data.data.themeConfig || {};

        setInstituteName(name);
        setInstituteLogo(logo);
        setLandingPageConfig(landing);
        if (theme && Object.keys(theme).length > 0) {
          setThemeConfig(prev => ({ ...prev, ...theme }));
          applyThemeConfig(theme);
        }

        const resolvedLogoUrl = logo ? getImageUrl(logo, 300) : defaultLogo;

        try {
          localStorage.setItem('instituteName', name);
          localStorage.setItem('instituteLogo', logo);
          localStorage.setItem('instituteLogoUrl', resolvedLogoUrl);
        } catch (e) {}

        if (resolvedLogoUrl) {
          cacheLogoAsDataUrl(resolvedLogoUrl);
        }
      }
    } catch (err) {
      console.error('Failed to load institute settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();

    // Refetch when tab is refocused (so changes in admin reflect in student portal immediately)
    const onFocus = () => {
      fetchSettings();
    };
    window.addEventListener('focus', onFocus);

    const onCustomUpdate = (e) => {
      if (e.detail?.instituteName) {
        setInstituteName(e.detail.instituteName);
      }
      if (e.detail?.instituteLogo !== undefined) {
        setInstituteLogo(e.detail.instituteLogo);
      }
      if (e.detail?.themeConfig) {
        setThemeConfig(e.detail.themeConfig);
        applyThemeConfig(e.detail.themeConfig);
      }
    };
    window.addEventListener('institute-settings-updated', onCustomUpdate);

    const onThemeUpdate = (e) => {
      if (e.detail) {
        setThemeConfig(prev => ({ ...prev, ...e.detail }));
      }
    };
    window.addEventListener('lms-theme-updated', onThemeUpdate);

    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('institute-settings-updated', onCustomUpdate);
      window.removeEventListener('lms-theme-updated', onThemeUpdate);
    };
  }, [fetchSettings]);

  const logoUrl = instituteLogo ? getImageUrl(instituteLogo, 300) : defaultLogo;

  // Browser tab icon. The server answers /logo.png with the uploaded logo, or the default one.
  useEffect(() => {
    const version = encodeURIComponent((instituteLogo || '').split('/').pop());
    const href = version ? `${API_CONFIG.BASE_URL}/logo.png?v=${version}` : '/logo.png';
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    });
  }, [instituteLogo]);

  const setInstituteNameLocal = (name) => {
    setInstituteName(name);
    try {
      localStorage.setItem('instituteName', name);
    } catch (e) {}
  };

  const setInstituteLogoLocal = (logo) => {
    setInstituteLogo(logo);
    try {
      localStorage.setItem('instituteLogo', logo);
      const resolved = logo ? getImageUrl(logo, 300) : defaultLogo;
      localStorage.setItem('instituteLogoUrl', resolved);
      cacheLogoAsDataUrl(resolved);
    } catch (e) {}
  };

  const value = {
    instituteName,
    instituteLogo,
    landingPageConfig,
    themeConfig,
    logoUrl,
    loading,
    refreshSettings: fetchSettings,
    setInstituteNameLocal,
    setInstituteLogoLocal,
    setLandingPageConfigLocal: setLandingPageConfig,
    setThemeConfigLocal: setThemeConfig
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export default SettingsContext;