import { useState } from 'react';
import { Building2, Palette, Pencil, RotateCcw } from 'lucide-react';
import Card from '../../../shared/components/UI/Card';
import Button from '../../../shared/components/UI/Button';
import { useConfiguracion } from '../../../shared/hooks/useConfiguracion';
import { useNotification } from '../../../shared/hooks/useNotification';
import { DEFAULT_CONFIG, SHADES } from '../../../shared/utils/branding';
import ConfiguracionService from '../services/configuracion.service';
import FormularioConfiguracion from '../components/FormularioConfiguracion';

const Seccion = ({ icono, titulo, children, footer }) => (
  <Card className="overflow-hidden">
    <div className="flex items-center gap-2 px-5 py-3.5 bg-gray-50 dark:bg-dark-hover border-b border-gray-200 dark:border-dark-border">
      {icono}
      <h2 className="font-semibold text-gray-900 dark:text-white">{titulo}</h2>
    </div>
    <dl className="divide-y divide-gray-200 dark:divide-dark-border">{children}</dl>
    {footer && (
      <div className="px-5 py-3 border-t border-gray-200 dark:border-dark-border flex justify-end">{footer}</div>
    )}
  </Card>
);

const Fila = ({ label, children }) => (
  <div className="grid grid-cols-5">
    <dt className="col-span-2 px-5 py-3 text-sm text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-dark-border">
      {label}
    </dt>
    <dd className="col-span-3 px-5 py-3 text-sm text-gray-900 dark:text-dark-text break-words">
      {children || <span className="text-gray-400">—</span>}
    </dd>
  </div>
);

const MuestraColor = ({ hex, palette }) => (
  <div className="space-y-2">
    <div className="flex items-center gap-2">
      <span className="w-5 h-5 rounded border border-gray-300 dark:border-dark-border" style={{ backgroundColor: hex }} />
      <span className="font-mono uppercase">{hex}</span>
    </div>
    <div className="flex rounded overflow-hidden h-3 max-w-xs" title="Gama generada (50 – 900)">
      {SHADES.map((s) => (
        <span key={s} className="flex-1" style={{ backgroundColor: palette[s] }} />
      ))}
    </div>
  </div>
);

const Configuracion = () => {
  const { config, palettes, logoSrc, tieneLogoPropio, aplicar } = useConfiguracion();
  const { showSuccess, showError } = useNotification();
  const [editando, setEditando] = useState(false);
  const [restableciendo, setRestableciendo] = useState(false);

  const coloresPorDefecto =
    config.colorPrimario === DEFAULT_CONFIG.colorPrimario &&
    config.colorSecundario === DEFAULT_CONFIG.colorSecundario;

  const restablecerColores = async () => {
    if (!window.confirm('¿Restablecer los colores predeterminados del sistema?')) return;
    setRestableciendo(true);
    try {
      const res = await ConfiguracionService.restablecerColores();
      aplicar(res.data);
      showSuccess('Colores restablecidos');
    } catch (error) {
      showError(error.message || 'No se pudieron restablecer los colores');
    } finally {
      setRestableciendo(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-primary-600 dark:text-primary-400">
            <span className="w-4 h-0.5 bg-primary-600 dark:bg-primary-400" />
            Administración · Configuración
          </p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">Configuración del sistema</h1>
        </div>
        <Button icon={<Pencil size={16} />} onClick={() => setEditando(true)}>
          Editar configuración
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Seccion icono={<Building2 size={18} className="text-primary-600 dark:text-primary-400" />} titulo="Datos de la empresa">
          <Fila label="Nombre">{config.nombreNegocio}</Fila>
          <Fila label="RUC">{config.ruc}</Fila>
          <Fila label="Dirección">{config.direccion}</Fila>
          <Fila label="Teléfono">{config.telefono}</Fila>
          <Fila label="Correo">{config.correo}</Fila>
          <Fila label="Logo">
            <div className="flex items-center gap-3">
              <img src={logoSrc} alt={config.nombreNegocio} className="h-10 max-w-[120px] object-contain" />
              {!tieneLogoPropio && <span className="text-gray-400">Logo predeterminado</span>}
            </div>
          </Fila>
        </Seccion>

        <Seccion
          icono={<Palette size={18} className="text-primary-600 dark:text-primary-400" />}
          titulo="Apariencia"
          footer={
            !coloresPorDefecto && (
              <Button
                variant="ghost"
                size="sm"
                icon={<RotateCcw size={14} />}
                loading={restableciendo}
                onClick={restablecerColores}
              >
                Restablecer colores predeterminados
              </Button>
            )
          }
        >
          <Fila label="Color principal">
            <MuestraColor hex={config.colorPrimario} palette={palettes.primary} />
          </Fila>
          <Fila label="Color secundario">
            <MuestraColor hex={config.colorSecundario} palette={palettes.secondary} />
          </Fila>
          <Fila label="Colores de estado">
            <span className="text-gray-500 dark:text-gray-400">
              Fijos: éxito, advertencia y error no cambian con la marca.
            </span>
          </Fila>
        </Seccion>
      </div>

      {editando && <FormularioConfiguracion onClose={() => setEditando(false)} />}
    </div>
  );
};

export default Configuracion;
