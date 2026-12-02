import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

/** EAN-13/EAN-8/UPC cuando el número es válido para ese formato; si no, CODE128 (acepta cualquier texto). */
const formatoPara = (valor) => {
  if (/^\d{13}$/.test(valor)) return 'EAN13';
  if (/^\d{8}$/.test(valor)) return 'EAN8';
  if (/^\d{12}$/.test(valor)) return 'UPC';
  return 'CODE128';
};

/**
 * Dibuja un código de barras en SVG. Se escala con CSS (ancho/alto del contenedor)
 * sin deformarse, por eso sirve igual para la vista previa y para las etiquetas impresas.
 */
const CodigoBarras = ({ valor, alturaBarras = 60, mostrarNumeros = true, className = '' }) => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || !valor) return;

    const opciones = {
      height: alturaBarras,
      width: 2,
      margin: 4,
      displayValue: mostrarNumeros,
      fontSize: 16,
      textMargin: 1,
      background: '#ffffff',
      lineColor: '#000000',
    };
    try {
      JsBarcode(svg, valor, { ...opciones, format: formatoPara(valor) });
    } catch {
      // Dígito verificador inválido para EAN/UPC: se dibuja como CODE128
      JsBarcode(svg, valor, { ...opciones, format: 'CODE128' });
    }

    // viewBox para que escale con CSS manteniendo la proporción
    const w = svg.getAttribute('width');
    const h = svg.getAttribute('height');
    svg.setAttribute('viewBox', `0 0 ${parseFloat(w)} ${parseFloat(h)}`);
    svg.removeAttribute('width');
    svg.removeAttribute('height');
  }, [valor, alturaBarras, mostrarNumeros]);

  if (!valor) return null;
  return <svg ref={ref} className={className} role="img" aria-label={`Código de barras ${valor}`} />;
};

export default CodigoBarras;
