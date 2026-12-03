import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { PanelLeftOpen } from 'lucide-react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const DESKTOP = '(min-width: 1024px)';
const MENU_OCULTO_KEY = 'menu_oculto';

const MainLayout = () => {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP).matches);
  // En móvil el menú empieza cerrado; en desktop se recuerda si el usuario lo ocultó
  const [abiertoMovil, setAbiertoMovil] = useState(false);
  const [ocultoDesktop, setOcultoDesktop] = useState(() => localStorage.getItem(MENU_OCULTO_KEY) === '1');

  useEffect(() => {
    const media = window.matchMedia(DESKTOP);
    const handleChange = (e) => {
      setIsDesktop(e.matches);
      setAbiertoMovil(false);
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const sidebarOpen = isDesktop ? !ocultoDesktop : abiertoMovil;

  const handleToggleSidebar = () => {
    if (!isDesktop) {
      setAbiertoMovil(!abiertoMovil);
      return;
    }
    localStorage.setItem(MENU_OCULTO_KEY, ocultoDesktop ? '0' : '1');
    setOcultoDesktop(!ocultoDesktop);
  };

  return (
    <div className="min-h-screen brand-page">
      <Sidebar isOpen={sidebarOpen} onToggle={handleToggleSidebar} isDesktop={isDesktop} />
      {/* En desktop no hay barra superior: sus controles están al pie del menú */}
      {!isDesktop && <Navbar onToggleSidebar={handleToggleSidebar} />}

      {/* Vuelve a mostrar el menú; PageHeader le deja el espacio a la izquierda */}
      {isDesktop && !sidebarOpen && (
        <button
          onClick={handleToggleSidebar}
          className="fixed left-3 top-3 z-40 w-10 h-10 flex items-center justify-center rounded-lg bg-primary-700 hover:bg-primary-800 border border-white/30 text-white dark:bg-dark-hover dark:hover:bg-dark-border dark:border-dark-border"
          title="Mostrar menú"
          aria-label="Mostrar menú"
        >
          <PanelLeftOpen size={20} />
        </button>
      )}

      <main
        data-menu-oculto={!sidebarOpen}
        className={`group/main pt-16 lg:pt-0 transition-[margin] duration-300 ease-in-out ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-0'}`}
      >
        <div className="p-4 sm:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
