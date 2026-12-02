import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Image as ImageIcon,
  RotateCcw,
  Upload,
  X,
  XCircle,
  Copy,
} from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal';
import Button from '../../../shared/components/UI/Button';
import Badge from '../../../shared/components/UI/Badge';
import { useNotification } from '../../../shared/hooks/useNotification';
import productoService from '../services/producto.service';

const TIPOS_FOTO = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FOTO_MB = 5;
const MAX_FOTOS = 300;
const MAX_TOTAL_MB = 200;
const MB = 1024 * 1024;

const ESTADOS = {
  creado: { label: 'Registrado', variant: 'success', icon: CheckCircle },
  error: { label: 'Corregir', variant: 'danger', icon: XCircle },
  duplicado: { label: 'Ya existía', variant: 'default', icon: Copy },
};

const FILTROS = [
  { key: 'todas', label: 'Todas' },
  { key: 'error', label: 'Con errores' },
  { key: 'avisos', label: 'Con avisos' },
  { key: 'creado', label: 'Registradas' },
  { key: 'duplicado', label: 'Ya existían' },
];

const descargar = (blob, nombre) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
};

const base64ABlob = (base64, tipo) => {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: tipo });
};

const Paso = ({ numero, titulo, children }) => (
  <div className="flex gap-4">
    <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold shrink-0">
      {numero}
    </div>
    <div className="flex-1 min-w-0 space-y-2">
      <h4 className="font-semibold text-gray-900 dark:text-white">{titulo}</h4>
      {children}
    </div>
  </div>
);

const Resumen = ({ label, valor, clase }) => (
  <div className={`rounded-lg p-3 text-center ${clase}`}>
    <p className="text-2xl font-bold">{valor}</p>
    <p className="text-xs font-medium">{label}</p>
  </div>
);

const ImportarProductos = ({ isOpen, onClose, onImportado }) => {
  const { showSuccess, showError, showWarning } = useNotification();
  const inputExcel = useRef(null);
  const inputFotos = useRef(null);
  const inputCarpeta = useRef(null);

  const [archivo, setArchivo] = useState(null);
  const [fotos, setFotos] = useState([]);
  const [descargando, setDescargando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [progreso, setProgreso] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [filtro, setFiltro] = useState('todas');
  const [huboRegistros, setHuboRegistros] = useState(false);

  const totalFotosMB = useMemo(() => fotos.reduce((s, f) => s + f.size, 0) / MB, [fotos]);

  const reiniciar = () => {
    setArchivo(null);
    setFotos([]);
    setResultado(null);
    setProgreso(null);
    setFiltro('todas');
  };

  const cerrar = () => {
    if (subiendo) return;
    if (huboRegistros) onImportado?.();
    reiniciar();
    setHuboRegistros(false);
    onClose();
  };

  const descargarPlantilla = async () => {
    setDescargando(true);
    try {
      const blob = await productoService.descargarPlantilla();
      descargar(blob, 'plantilla-productos.xlsx');
    } catch {
      showError('No se pudo descargar la plantilla');
    } finally {
      setDescargando(false);
    }
  };

  const elegirExcel = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) return showError('El archivo debe ser .xlsx (usa la plantilla)');
    if (file.size > MAX_FOTO_MB * MB) return showError(`El Excel no puede superar ${MAX_FOTO_MB} MB`);
    setArchivo(file);
  };

  const agregarFotos = (e) => {
    const lista = Array.from(e.target.files || []);
    e.target.value = '';
    const imagenes = lista.filter((f) => TIPOS_FOTO.includes(f.type));
    const grandes = imagenes.filter((f) => f.size > MAX_FOTO_MB * MB);
    const validas = imagenes.filter((f) => f.size <= MAX_FOTO_MB * MB);

    setFotos((prev) => {
      // Si se repite un nombre se queda la última elegida
      const porNombre = new Map(prev.map((f) => [f.name.toLowerCase(), f]));
      validas.forEach((f) => porNombre.set(f.name.toLowerCase(), f));
      const todas = [...porNombre.values()];
      if (todas.length > MAX_FOTOS) {
        showWarning(`Máximo ${MAX_FOTOS} fotos por carga: se tomaron las primeras ${MAX_FOTOS}`);
        return todas.slice(0, MAX_FOTOS);
      }
      return todas;
    });

    const ignoradas = lista.length - imagenes.length;
    if (grandes.length) showWarning(`${grandes.length} foto(s) superan ${MAX_FOTO_MB} MB y no se agregaron`);
    if (ignoradas) showWarning(`${ignoradas} archivo(s) no son PNG, JPG o WebP y se ignoraron`);
  };

  const importar = async () => {
    if (!archivo) return;
    if (totalFotosMB > MAX_TOTAL_MB) {
      return showError(`Las fotos suman ${totalFotosMB.toFixed(0)} MB; el máximo por carga es ${MAX_TOTAL_MB} MB`);
    }
    setSubiendo(true);
    setProgreso(0);
    try {
      const res = await productoService.importar(archivo, fotos, setProgreso);
      setResultado(res.data);
      const { creados, errores } = res.data.resumen;
      if (creados) setHuboRegistros(true);
      if (errores) showWarning(res.message);
      else showSuccess(res.message);
      setFiltro(errores ? 'error' : 'todas');
    } catch (error) {
      const m = error?.message;
      showError(Array.isArray(m) ? m.join(', ') : m || 'No se pudo procesar el archivo');
    } finally {
      setSubiendo(false);
      setProgreso(null);
    }
  };

  const descargarErrores = () => {
    descargar(
      base64ABlob(resultado.archivoErrores, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
      'productos-a-corregir.xlsx',
    );
  };

  /** Para volver a subir: limpia el resultado y el Excel, conserva las fotos. */
  const subirCorregido = () => {
    setResultado(null);
    setArchivo(null);
    setFiltro('todas');
  };

  const filasFiltradas = useMemo(() => {
    if (!resultado) return [];
    if (filtro === 'todas') return resultado.filas;
    if (filtro === 'avisos') return resultado.filas.filter((f) => f.avisos.length && f.estado !== 'duplicado');
    return resultado.filas.filter((f) => f.estado === filtro);
  }, [resultado, filtro]);

  return (
    <Modal isOpen={isOpen} onClose={cerrar} title="Carga masiva de productos" size="lg">
      {!resultado ? (
        <div className="space-y-6">
          <Paso numero={1} titulo="Descarga la plantilla y llénala">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Trae las categorías y unidades en listas desplegables y una hoja de instrucciones.
              El SKU y el margen se generan automáticamente.
            </p>
            <Button variant="outline" size="sm" icon={<Download size={16} />} loading={descargando} onClick={descargarPlantilla}>
              Descargar plantilla
            </Button>
          </Paso>

          <Paso numero={2} titulo="Selecciona el Excel completado">
            {archivo ? (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <FileSpreadsheet className="text-green-600 shrink-0" size={22} />
                <span className="flex-1 truncate text-sm text-gray-900 dark:text-white">{archivo.name}</span>
                <button type="button" onClick={() => setArchivo(null)} className="p-1 rounded hover:bg-green-100 dark:hover:bg-green-900/40" title="Quitar">
                  <X size={16} className="text-gray-500" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputExcel.current?.click()}
                className="w-full flex flex-col items-center gap-2 p-6 rounded-lg border-2 border-dashed border-gray-300 dark:border-dark-border hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/10 transition-colors"
              >
                <Upload className="text-primary-600" size={28} />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Haz clic para elegir el archivo .xlsx</span>
              </button>
            )}
            <input ref={inputExcel} type="file" accept=".xlsx" className="hidden" onChange={elegirExcel} />
          </Paso>

          <Paso numero={3} titulo="Fotos (opcional)">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Se asocian por el nombre de archivo de la columna <b>imagen</b>, o por el código de barras
              (ej. <span className="font-mono">7861234567890.jpg</span>). Si falta una foto, el producto se registra igual.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" icon={<ImageIcon size={16} />} onClick={() => inputFotos.current?.click()}>
                Elegir fotos
              </Button>
              <Button variant="outline" size="sm" icon={<FolderOpen size={16} />} onClick={() => inputCarpeta.current?.click()}>
                Elegir carpeta
              </Button>
              {fotos.length > 0 && (
                <Button variant="ghost" size="sm" icon={<X size={16} />} onClick={() => setFotos([])}>
                  Quitar fotos
                </Button>
              )}
            </div>
            {fotos.length > 0 && (
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {fotos.length} foto(s) seleccionada(s) · {totalFotosMB.toFixed(1)} MB
              </p>
            )}
            <input ref={inputFotos} type="file" accept={TIPOS_FOTO.join(',')} multiple className="hidden" onChange={agregarFotos} />
            <input ref={inputCarpeta} type="file" webkitdirectory="" directory="" multiple className="hidden" onChange={agregarFotos} />
          </Paso>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-border">
            {subiendo && progreso !== null && (
              <span className="text-sm text-gray-500 mr-auto">
                {progreso < 100 ? `Subiendo… ${progreso}%` : 'Validando y registrando productos…'}
              </span>
            )}
            <Button variant="secondary" onClick={cerrar} disabled={subiendo}>Cancelar</Button>
            <Button icon={<Upload size={16} />} onClick={importar} loading={subiendo} disabled={!archivo}>
              Validar y registrar
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Resumen label="Registrados" valor={resultado.resumen.creados} clase="bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300" />
            <Resumen label="Por corregir" valor={resultado.resumen.errores} clase="bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300" />
            <Resumen label="Ya existían" valor={resultado.resumen.duplicados} clase="bg-gray-100 text-gray-700 dark:bg-dark-hover dark:text-gray-300" />
            <Resumen label="Con avisos" valor={resultado.resumen.conAvisos} clase="bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300" />
          </div>

          {resultado.archivoErrores ? (
            <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 space-y-3">
              <p className="text-sm text-red-800 dark:text-red-200">
                <b>{resultado.resumen.errores} fila(s) necesitan corrección.</b> Descarga el archivo: trae solo esas filas y una
                columna <b>«QUÉ CORREGIR»</b>. Corrígelas y súbelo de nuevo; lo ya registrado no se duplica.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" size="sm" icon={<Download size={16} />} onClick={descargarErrores}>
                  Descargar filas con errores
                </Button>
                <Button variant="outline" size="sm" icon={<RotateCcw size={16} />} onClick={subirCorregido}>
                  Subir archivo corregido
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 text-sm">
              <CheckCircle size={18} /> No hay filas con errores.
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFiltro(f.key)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  filtro === f.key
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-dark-hover dark:text-gray-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-gray-200 dark:border-dark-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 dark:bg-dark-hover text-left text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-2 w-14">Fila</th>
                  <th className="px-3 py-2">Producto</th>
                  <th className="px-3 py-2 w-28">Estado</th>
                  <th className="px-3 py-2">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {filasFiltradas.map((f) => {
                  const estado = ESTADOS[f.estado];
                  return (
                    <tr key={f.fila} className="align-top">
                      <td className="px-3 py-2 font-mono text-gray-500">{f.fila}</td>
                      <td className="px-3 py-2 text-gray-900 dark:text-white">
                        {f.nombre || <span className="text-gray-400">(sin nombre)</span>}
                        {f.producto && <p className="text-xs text-gray-500 font-mono">{f.producto.sku}</p>}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant={estado.variant} size="sm">{estado.label}</Badge>
                      </td>
                      <td className="px-3 py-2 space-y-1">
                        {f.errores.map((e, i) => (
                          <p key={`e${i}`} className="text-red-600 dark:text-red-400">{e}</p>
                        ))}
                        {f.avisos.map((a, i) => (
                          <p key={`a${i}`} className="flex gap-1 text-amber-600 dark:text-amber-400">
                            <AlertTriangle size={14} className="shrink-0 mt-0.5" /> {a}
                          </p>
                        ))}
                      </td>
                    </tr>
                  );
                })}
                {!filasFiltradas.length && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-gray-500">No hay filas en este filtro</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-border">
            <Button variant="outline" icon={<RotateCcw size={16} />} onClick={reiniciar}>Cargar otro archivo</Button>
            <Button onClick={cerrar}>Terminar</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ImportarProductos;
