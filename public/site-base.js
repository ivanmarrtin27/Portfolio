(() => {
  function base() {
    try {
      const first = location.pathname.split('/').filter(Boolean)[0];
      // Repo real: Portfolio (mayúscula); aceptar cualquier casing en la URL.
      if (first && first.toLowerCase() === 'portfolio') return `/${first}`;
    } catch {
      /* ignore */
    }
    return '';
  }

  function url(path) {
    if (path == null || path === '') return path;
    const value = String(path);
    if (/^(https?:|mailto:|tel:|data:|#|\/\/)/i.test(value)) return value;
    const prefix = base();
    if (prefix && (value === prefix || value.startsWith(`${prefix}/`))) return value;
    if (value.startsWith('/')) return `${prefix}${value}`;
    if (prefix && /^(assets\/|data\/|demos\/)/.test(value)) return `${prefix}/${value}`;
    return value;
  }

  window.PortfolioSite = { base, url };
})();
