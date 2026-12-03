import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Barcode, Minus, Plus, Printer, Search, Trash2, Wand2 } from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal';
import Button from '../../../shared/components/UI/Button';
import { useNotification } from '../../../shared/hooks/useNotification';
import { useConfiguracion } from '../../../shared/hooks/useConfiguracion';
import { formatCurrency } from '../../../shared/utils/formatters';
import productoService from '../services/producto.service';
import CodigoBarras from './CodigoBarras';

const FORMATOS = {
  termica_50x25: { label: 'Térmica 50 × 25 mm', ancho: '50mm', alto: '25mm', hoja: false },
  termica_40x30: { label: 'Térmica 40 × 30 mm', ancho: '40mm', alto: '30mm', hoja: false },
  a4: { label: 'Hoja A4 (24 por hoja)', ancho: '63mm', alto: '33mm', hoja: true },
};
const MAX_COPIAS = 100;
const MAX_TOTAL = 1000;

/** Una etiqueta. Usa clases "etq-*" porque se imprime fuera de la app (sin Tailwind de pantalla). */
const Etiqueta = ({ producto, negocio, mostrarNegocio, mostrarPrecio }) => (
  <div className="etq">
    {mostrarNegocio && <div className="etq-negocio">{negocio}</div>}
    <div className="etq-nombre">{producto.nombre}</div>
    <div className="etq-codigo">
      <CodigoBarras valor={producto.codigoBarras} alturaBarras={50} />
    </div>
    {mostrarPrecio && <div className="etq-precio">{formatCurrency(producto.precioVenta)}</div>}
  </div>
);

// Estilos compartidos por la vista previa y la impresión
const estilosEtiqueta = (f) => `
  .etq { box-sizing: border-box; width: ${f.ancho}; height: ${f.alto}; padding: 1.2mm 1.5mm;
         display: flex; flex-direction: column; align-items: center; justify-content: space-between;
         background: #fff; color: #000; font-family: Arial, Helvetica, sans-serif; overflow: hidden; }
  .etq-negocio { font-size: 5.5pt; line-height: 1; color: #444; text-transform: uppercase; letter-spacing: .3pt;
                 white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .etq-nombre { font-size: 7pt; font-weight: bold; line-height: 1.1; text-align: center; max-width: 100%;
                display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .etq-codigo { flex: 1; min-height: 0; width: 100%; display: flex; justify-content: center; }
  .etq-codigo svg { height: 100%; max-width: 100%; }
  .etq-precio { font-size: 9pt; font-weight: bold; line-height: 1; }
`;

const EtiquetasModal = ({ isOpen, onClose, productosIniciales = [], puedeGenerar = false, onCodigosGenerados }) => {
  const { showSuccess, showError, showWarning } = useNotification();
  const { config } = useConfiguracion();

  const [items, setItems] = useState([]);
  const [formato, setFormato] = useState('termica_50x25');
  const [mostrarNegocio, setMostrarNegocio] = useState(true);
  const [mostrarPrecio, setMostrarPrecio] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [generando, setGenerando] = useState(null); // id del producto o 'todos'
  const [imprimiendo, setImprimiendo] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    if (isOpen) setItems(productosIniciales.map((p) => ({ producto: p, copias: 1 })));
    else {
      setBusqueda('');
      setResultados([]);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Búsqueda de productos para agregar a la lista
  useEffect(() => {
    clearTimeout(timer.current);
    if (!busqueda.trim()) {
      setResultados([]);
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        const res = await productoService.getAll({ search: busqueda.trim(), limit: 8, activo: 'true' });
        setResultados(res.data?.data ?? []);
      } catch {
        setResultados([]);
      }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [busqueda]);

  // Al terminar la impresión se quita el contenido impreso
  useEffect(() => {
    if (!imprimiendo) return;
    const fin = () => setImprimiendo(false);
    window.addEventListener('afterprint', fin);
    const t = setTimeout(() => window.print(), 100); // espera a que se dibujen los códigos
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', fin);
    };
  }, [imprimiendo]);

  const f = FORMATOS[formato];
  const conCodigo = items.filter((i) => i.producto.codigoBarras);
  const sinCodigo = items.filter((i) => !i.producto.codigoBarras);
  const totalEtiquetas = conCodigo.reduce((s, i) => s + i.copias, 0);

  const copiasAImprimir = useMemo(
    () => conCodigo.flatMap((i) => Array.from({ length: i.copias }, (_, n) => ({ ...i, key: `${i.producto.id}-${n}` }))),
    [conCodigo],
  );

  const agregar = (producto) => {
    setItems((prev) => (prev.some((i) => i.producto.id === producto.id) ? prev : [...prev, { producto, copias: 1 }]));
    setBusqueda('');
    setResultados([]);
  };

  const cambiarCopias = (id, valor) => {
    const copias = Math.min(MAX_COPIAS, Math.max(1, Number(valor) || 1));
    setItems((prev) => prev.map((i) => (i.producto.id === id ? { ...i, copias } : i)));
  };

  const actualizarProductos = (actualizados) => {
    const porId = new Map(actualizados.map((p) => [p.id, p]));
    setItems((prev) => prev.map((i) => (porId.has(i.producto.id) ? { ...i, producto: { ...i.producto, ...porId.get(i.producto.id) } } : i)));
  };

  const generarUno = async (producto) => {
    setGenerando(producto.id);
    try {
      const res = await productoService.generarCodigoBarras(producto.id);
      actualizarProductos([res.data]);
      onCodigosGenerados?.();
      showSuccess(`Código generado: ${res.data.codigoBarras}`);
    } catch (error) {
      showError(error.message || 'No se pudo generar el código');
    } finally {
      setGenerando(null);
    }
  };

  const generarTodos = async () => {
    if (!window.confirm('Se generará un código de barras para TODOS los productos activos que no tienen uno. ¿Continuar?')) return;
    setGenerando('todos');
    try {
      const res = await productoService.generarCodigosFaltantes();
      actualizarProductos(res.data.productos);
      onCodigosGenerados?.();
      showSuccess(res.message);
    } catch (error) {
      showError(error.message || 'No se pudieron generar los códigos');
    } finally {
      setGenerando(null);
    }
  };

  const imprimir = () => {
    if (!totalEtiquetas) return showWarning('Agrega productos con código de barras para imprimir');
    if (totalEtiquetas > MAX_TOTAL) return showError(`Máximo ${MAX_TOTAL} etiquetas por impresión`);
    setImprimiendo(true);
  };

  const zonaImpresion = imprimiendo &&
    createPortal(
      <div id="etiquetas-print">
        <style>{`
          @media screen { #etiquetas-print { display: none; } }
          @media print {
            @page { ${f.hoja ? 'size: A4; margin: 8mm;' : `size: ${f.ancho} ${f.alto}; margin: 0;`} }
            body > *:not(#etiquetas-print) { display: none !important; }
            #etiquetas-print { display: ${f.hoja ? 'grid' : 'block'}; ${f.hoja ? 'grid-template-columns: repeat(3, 63mm); justify-content: center;' : ''} }
            ${estilosEtiqueta(f)}
            .etq { ${f.hoja ? 'border: 0.2mm dashed #bbb; break-inside: avoid;' : 'break-after: page;'} }
          }
        `}</style>
        {copiasAImprimir.map((i) => (
          <Etiqueta key={i.key} producto={i.producto} negocio={config.nombreNegocio} mostrarNegocio={mostrarNegocio} mostrarPrecio={mostrarPrecio} />
        ))}
      </div>,
      document.body,
    );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Códigos de barras y etiquetas" size="xl">
      {/* Mismos estilos de la etiqueta impresa, limitados a la vista previa */}
      <style>{estilosEtiqueta(f).replace(/\n\s+\./g, '\n .etq-preview .')}</style>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Lista de productos */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar producto para agregar (nombre, código o SKU)"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
            />
            {resultados.length > 0 && (
              <div className="absolute z-10 mt-1 w-full max-h-64 overflow-y-auto rounded-lg border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card shadow-lg">
                {resultados.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => agregar(p)}
                    className="w-full text-left px-4 py-2 hover:bg-primary-100 dark:hover:bg-dark-hover flex justify-between gap-2"
                  >
                    <span className="truncate text-gray-900 dark:text-white">{p.nombre}</span>
                    <span className="text-xs text-gray-500 font-mono shrink-0">{p.codigoBarras || 'sin código'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {puedeGenerar && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 dark:bg-dark-bg text-sm">
              <span className="text-gray-600 dark:text-gray-400">¿Productos sin código de barras en todo el catálogo?</span>
              <Button size="sm" variant="outline" icon={<Wand2 size={14} />} loading={generando === 'todos'} onClick={generarTodos}>
                Generar a todos
              </Button>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 dark:border-dark-border divide-y divide-gray-200 dark:divide-dark-border max-h-[45vh] overflow-y-auto">
            {!items.length && (
              <p className="p-6 text-center text-sm text-gray-500">Busca productos arriba para agregarlos a la lista de impresión.</p>
            )}
            {items.map(({ producto, copias }) => (
              <div key={producto.id} className="flex items-center gap-3 p-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{producto.nombre}</p>
                  {producto.codigoBarras ? (
                    <p className="text-xs font-mono text-gray-500">{producto.codigoBarras}</p>
                  ) : (
                    <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertTriangle size={12} /> Sin código de barras
                    </p>
                  )}
                </div>

                {producto.codigoBarras ? (
                  <div className="flex items-center gap-1" title="Copias">
                    <button type="button" onClick={() => cambiarCopias(producto.id, copias - 1)} className="p-1.5 rounded hover:bg-primary-100 dark:hover:bg-dark-hover"><Minus size={14} /></button>
                    <input
                      type="number"
                      min={1}
                      max={MAX_COPIAS}
                      value={copias}
                      onChange={(e) => cambiarCopias(producto.id, e.target.value)}
                      className="w-14 text-center rounded border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg text-gray-900 dark:text-white py-1"
                    />
                    <button type="button" onClick={() => cambiarCopias(producto.id, copias + 1)} className="p-1.5 rounded hover:bg-primary-100 dark:hover:bg-dark-hover"><Plus size={14} /></button>
                  </div>
                ) : puedeGenerar ? (
                  <Button size="sm" icon={<Barcode size={14} />} loading={generando === producto.id} onClick={() => generarUno(producto)}>
                    Generar
                  </Button>
                ) : (
                  <span className="text-xs text-gray-500">Pide a un administrador que lo genere</span>
                )}

                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((i) => i.producto.id !== producto.id))}
                  className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                  title="Quitar de la lista"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Opciones y vista previa */}
        <div className="lg:col-span-2 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tamaño de etiqueta</label>
            <select
              value={formato}
              onChange={(e) => setFormato(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
            >
              {Object.entries(FORMATOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2 text-sm text-gray-700 dark:text-gray-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={mostrarNegocio} onChange={(e) => setMostrarNegocio(e.target.checked)} /> Nombre del negocio</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={mostrarPrecio} onChange={(e) => setMostrarPrecio(e.target.checked)} /> Precio de venta</label>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Vista previa</p>
            <div className="flex justify-center p-4 rounded-lg bg-gray-100 dark:bg-dark-bg">
              {conCodigo[0] ? (
                <div className="etq-preview shadow-md" style={{ zoom: 2 }}>
                  <Etiqueta producto={conCodigo[0].producto} negocio={config.nombreNegocio} mostrarNegocio={mostrarNegocio} mostrarPrecio={mostrarPrecio} />
                </div>
              ) : (
                <p className="text-sm text-gray-500 py-8">Sin productos con código</p>
              )}
            </div>
          </div>

          {sinCodigo.length > 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {sinCodigo.length} producto(s) sin código no se imprimirán hasta generarles uno.
            </p>
          )}

          <Button fullWidth icon={<Printer size={18} />} onClick={imprimir} disabled={!totalEtiquetas}>
            Imprimir {totalEtiquetas} etiqueta(s)
          </Button>
          <p className="text-xs text-gray-500">
            En el diálogo de impresión elige tu impresora de etiquetas y desactiva «Encabezados y pies de página».
          </p>
        </div>
      </div>
      {zonaImpresion}
    </Modal>
  );
};

export default EtiquetasModal;
