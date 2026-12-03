import { useConfiguracion } from '../../hooks/useConfiguracion';
import { Menu } from 'lucide-react';
import CampanaAlertas from '../../../modules/alertas/components/CampanaAlertas';

/** Barra superior, solo en móvil y tablet. El usuario, el tema y cerrar sesión están al pie del menú. */
const Navbar = ({ onToggleSidebar }) => {
  const { config, logoSrc } = useConfiguracion();

  return (
    <header className="h-16 bg-primary-100/80 dark:bg-dark-card/90 backdrop-blur-md border-b border-primary-200 dark:border-dark-border fixed top-0 inset-x-0 z-30">
      <div className="h-full px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg hover:bg-primary-200 dark:hover:bg-dark-hover transition-colors"
            title="Abrir menú"
          >
            <Menu size={24} className="text-primary-700 dark:text-primary-300" />
          </button>
          <img src={logoSrc} alt="" className="w-10 h-10 object-contain rounded-lg flex-shrink-0" />
          <p className="font-bold text-gray-800 dark:text-white truncate">{config.nombreNegocio}</p>
        </div>

        <CampanaAlertas />
      </div>
    </header>
  );
};

export default Navbar;
