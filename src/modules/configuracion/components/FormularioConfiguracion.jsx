import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal';
import Input from '../../../shared/components/UI/Input';
import Button from '../../../shared/components/UI/Button';
import { useConfiguracion } from '../../../shared/hooks/useConfiguracion';
import { useNotification } from '../../../shared/hooks/useNotification';
import { DEFAULT_CONFIG, DEFAULT_LOGO, contrastWithWhite, isHexColor } from '../../../shared/utils/branding';
import ConfiguracionService from '../services/configuracion.service';

const LOGO_TIPOS = ['image/png', 'image/jpeg', 'image/webp'];
const LOGO_MAX_MB = 2;
const CONTRASTE_MINIMO = 3; // WCAG AA para componentes de interfaz y texto grande

const validar = (f) => {
  const e = {};
  if (!f.nombreNegocio.trim()) e.nombreNegocio = 'El nombre es obligatorio';
  if (f.ruc && !/^\d{13}$/.test(f.ruc)) e.ruc = 'El RUC debe tener 13 dígitos';
  if (f.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)) e.correo = 'Correo no válido';
  if (!isHexColor(f.colorPrimario)) e.colorPrimario = 'Formato #RRGGBB';
  if (!isHexColor(f.colorSecundario)) e.colorSecundario = 'Formato #RRGGBB';
  return e;
};

const mensajeError = (error) => {
  const m = error?.message;
  return Array.isArray(m) ? m.join(', ') : m || 'No se pudo guardar la configuración';
};

const SelectorColor = ({ label, value, onChange, error }) => {
  const contraste = contrastWithWhite(value);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={isHexColor(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent cursor-pointer"
        />
        <Input value={value} onChange={(e) => onChange(e.target.value.trim())} maxLength={7} error={error} />
      </div>
      {!error && contraste < CONTRASTE_MINIMO && (
        <p className="mt-1 flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
          <AlertTriangle size={12} /> Color muy claro: el texto blanco de los botones puede leerse mal.
        </p>
      )}
    </div>
  );
};

const VistaPrevia = ({ nombre, logo }) => (
  <div className="rounded-xl border border-gray-200 dark:border-dark-border p-4 space-y-3 bg-gray-50 dark:bg-dark-bg">
    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Vista previa</p>
    <div className="flex items-center gap-3">
      <img src={logo} alt="" className="h-9 w-9 object-contain rounded" />
      <span className="font-bold text-gray-900 dark:text-white truncate">{nombre || 'Nombre del negocio'}</span>
    </div>
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary-600 text-white text-sm">
      <ImagePlus size={16} /> Elemento activo del menú
    </div>
    <div className="flex flex-wrap gap-2">
      <Button size="sm">Botón principal</Button>
      <Button size="sm" variant="outline">Secundario</Button>
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
        Etiqueta
      </span>
    </div>
    <div className="rounded-lg bg-secondary-600 text-white text-sm px-3 py-2">Caja rápida y gráficos (color secundario)</div>
  </div>
);

const FormularioConfiguracion = ({ onClose }) => {
  const { config, logoSrc, tieneLogoPropio, aplicar, previsualizarColores, descartarPrevisualizacion } =
    useConfiguracion();
  const { showSuccess, showError } = useNotification();
  const inputLogo = useRef(null);
  const guardado = useRef(false);

  const [form, setForm] = useState({
    nombreNegocio: config.nombreNegocio || '',
    ruc: config.ruc || '',
    direccion: config.direccion || '',
    telefono: config.telefono || '',
    correo: config.correo || '',
    colorPrimario: config.colorPrimario,
    colorSecundario: config.colorSecundario,
  });
  const [errores, setErrores] = useState({});
  const [logoArchivo, setLogoArchivo] = useState(null);
  const [quitarLogo, setQuitarLogo] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const logoPreview = useMemo(() => (logoArchivo ? URL.createObjectURL(logoArchivo) : null), [logoArchivo]);
  useEffect(() => () => logoPreview && URL.revokeObjectURL(logoPreview), [logoPreview]);

  // Vista previa en vivo: toda la interfaz toma los colores mientras se editan
  useEffect(() => {
    if (isHexColor(form.colorPrimario) && isHexColor(form.colorSecundario)) {
      previsualizarColores({ colorPrimario: form.colorPrimario, colorSecundario: form.colorSecundario });
    }
  }, [form.colorPrimario, form.colorSecundario]); // eslint-disable-line react-hooks/exhaustive-deps

  const cerrar = () => {
    if (!guardado.current) descartarPrevisualizacion();
    onClose();
  };

  const set = (campo) => (valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const elegirLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!LOGO_TIPOS.includes(file.type)) return showError('El logo debe ser PNG, JPG o WebP');
    if (file.size > LOGO_MAX_MB * 1024 * 1024) return showError(`El logo no puede superar ${LOGO_MAX_MB} MB`);
    setLogoArchivo(file);
    setQuitarLogo(false);
  };

  const logoActual = logoPreview || (quitarLogo ? DEFAULT_LOGO : logoSrc);
  const hayLogoPropio = Boolean(logoArchivo) || (tieneLogoPropio && !quitarLogo);

  const guardar = async (e) => {
    e.preventDefault();
    const errs = validar(form);
    setErrores(errs);
    if (Object.keys(errs).length) return;

    setGuardando(true);
    let res = null;
    try {
      res = await ConfiguracionService.actualizar(form);
      if (logoArchivo) res = await ConfiguracionService.subirLogo(logoArchivo);
      else if (quitarLogo && tieneLogoPropio) res = await ConfiguracionService.eliminarLogo();

      guardado.current = true;
      aplicar(res.data);
      showSuccess('Configuración guardada');
      onClose();
    } catch (error) {
      // Si los datos ya se guardaron y falló solo el logo, se aplica lo guardado
      if (res?.data) {
        guardado.current = true;
        aplicar(res.data);
      }
      showError(mensajeError(error));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal isOpen onClose={cerrar} title="Editar configuración" size="lg">
      <form onSubmit={guardar} className="space-y-6">
        <section className="space-y-4">
          <h4 className="font-semibold text-gray-900 dark:text-white">Datos de la empresa</h4>
          <Input
            label="Nombre del negocio *"
            value={form.nombreNegocio}
            onChange={(e) => set('nombreNegocio')(e.target.value)}
            maxLength={150}
            error={errores.nombreNegocio}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="RUC"
              value={form.ruc}
              onChange={(e) => set('ruc')(e.target.value.replace(/\D/g, ''))}
              maxLength={13}
              placeholder="13 dígitos"
              error={errores.ruc}
            />
            <Input
              label="Teléfono"
              value={form.telefono}
              onChange={(e) => set('telefono')(e.target.value)}
              maxLength={30}
            />
          </div>
          <Input
            label="Dirección"
            value={form.direccion}
            onChange={(e) => set('direccion')(e.target.value)}
            maxLength={255}
          />
          <Input
            label="Correo"
            type="email"
            value={form.correo}
            onChange={(e) => set('correo')(e.target.value)}
            maxLength={150}
            error={errores.correo}
          />
        </section>

        <section className="space-y-3">
          <h4 className="font-semibold text-gray-900 dark:text-white">Logo</h4>
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-20 w-32 flex items-center justify-center rounded-lg border border-dashed border-gray-300 dark:border-dark-border bg-gray-50 dark:bg-dark-bg">
              <img src={logoActual} alt="Logo" className="max-h-16 max-w-[7rem] object-contain" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="outline" icon={<ImagePlus size={14} />} onClick={() => inputLogo.current?.click()}>
                  {hayLogoPropio ? 'Cambiar logo' : 'Subir logo'}
                </Button>
                {hayLogoPropio && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 size={14} />}
                    onClick={() => { setLogoArchivo(null); setQuitarLogo(true); }}
                  >
                    Quitar
                  </Button>
                )}
              </div>
              <p className="text-xs text-gray-500">PNG, JPG o WebP · máx. {LOGO_MAX_MB} MB · se usa en el sistema, recibos y PDF.</p>
            </div>
            <input ref={inputLogo} type="file" accept={LOGO_TIPOS.join(',')} className="hidden" onChange={elegirLogo} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-gray-900 dark:text-white">Colores</h4>
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCcw size={14} />}
              onClick={() => setForm((f) => ({
                ...f,
                colorPrimario: DEFAULT_CONFIG.colorPrimario,
                colorSecundario: DEFAULT_CONFIG.colorSecundario,
              }))}
            >
              Restablecer predeterminados
            </Button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <SelectorColor label="Color principal" value={form.colorPrimario} onChange={set('colorPrimario')} error={errores.colorPrimario} />
              <SelectorColor label="Color secundario" value={form.colorSecundario} onChange={set('colorSecundario')} error={errores.colorSecundario} />
            </div>
            <VistaPrevia nombre={form.nombreNegocio} logo={logoActual} />
          </div>
        </section>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-border">
          <Button variant="secondary" onClick={cerrar} disabled={guardando}>Cancelar</Button>
          <Button type="submit" loading={guardando}>Guardar cambios</Button>
        </div>
      </form>
    </Modal>
  );
};

export default FormularioConfiguracion;
