import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ConfiguracionService from '../../modules/configuracion/services/configuracion.service';
import {
  DEFAULT_CONFIG,
  applyBranding,
  readCachedConfig,
  resolveLogoSrc,
  writeCachedConfig,
} from '../utils/branding';

export const ConfiguracionContext = createContext();

// Al volver a la pestaña se vuelve a consultar, como máximo una vez por minuto,
// para que los demás usuarios vean los cambios del administrador sin recargar.
const REFRESH_ON_FOCUS_MS = 60 * 1000;

export const ConfiguracionProvider = ({ children }) => {
  const [config, setConfig] = useState(() => readCachedConfig() || DEFAULT_CONFIG);
  const [palettes, setPalettes] = useState(() => applyBranding(readCachedConfig() || DEFAULT_CONFIG));
  const lastFetch = useRef(0);

  const aplicar = useCallback((nueva) => {
    const completa = { ...DEFAULT_CONFIG, ...nueva };
    setConfig(completa);
    setPalettes(applyBranding(completa));
    writeCachedConfig(completa);
  }, []);

  const recargar = useCallback(async () => {
    lastFetch.current = Date.now();
    try {
      const res = await ConfiguracionService.obtener();
      if (res?.data) aplicar(res.data);
    } catch {
      /* sin conexión: se mantiene la configuración en caché */
    }
  }, [aplicar]);

  useEffect(() => {
    recargar();
    const onFocus = () => {
      if (Date.now() - lastFetch.current > REFRESH_ON_FOCUS_MS) recargar();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [recargar]);

  /** Vista previa en vivo de colores mientras se edita (no guarda nada). */
  const previsualizarColores = useCallback(
    (colores) => setPalettes(applyBranding({ ...config, ...colores })),
    [config],
  );

  /** Vuelve a aplicar la configuración guardada (al cancelar la edición). */
  const descartarPrevisualizacion = useCallback(() => setPalettes(applyBranding(config)), [config]);

  const value = useMemo(
    () => ({
      config,
      palettes,
      logoSrc: resolveLogoSrc(config.logoUrl),
      tieneLogoPropio: Boolean(config.logoUrl),
      aplicar,
      recargar,
      previsualizarColores,
      descartarPrevisualizacion,
    }),
    [config, palettes, aplicar, recargar, previsualizarColores, descartarPrevisualizacion],
  );

  return <ConfiguracionContext.Provider value={value}>{children}</ConfiguracionContext.Provider>;
};
