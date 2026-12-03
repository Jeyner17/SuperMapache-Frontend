import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useConfiguracion } from '../../hooks/useConfiguracion';
import { useTheme } from '../../hooks/useTheme';
import CampanaAlertas from '../../../modules/alertas/components/CampanaAlertas';
import {
  LayoutDashboard,
  Package,
  Scan,
  Warehouse,
  Truck,
  ShoppingBag,
  Store,
  Wallet,
  CreditCard,
  Receipt,
  Bell,
  FileText,
  BarChart3,
  Tag,
  Users,
  Zap,
  Settings,
  Sun,
  Moon,
  LogOut,
  PanelLeftClose,
  X
} from 'lucide-react';

// Roles del sistema
const ADMIN      = 'administrador';
const SUPERVISOR = 'supervisor';
const CAJERO     = 'cajero';
const EMPLEADO   = 'empleado';

const ALL   = [ADMIN, SUPERVISOR, CAJERO, EMPLEADO];
const STAFF = [ADMIN, SUPERVISOR];                    // gestión interna

const menuItems = [
  { path: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard',       roles: ALL },
  { path: '/categorias',   icon: Tag,             label: 'Categorías',      roles: STAFF },
  { path: '/productos',    icon: Package,         label: 'Productos',       roles: ALL },
  { path: '/inventario',   icon: Warehouse,       label: 'Inventario',      roles: [ADMIN, SUPERVISOR, EMPLEADO] },
  { path: '/proveedores',  icon: Truck,           label: 'Proveedores',     roles: STAFF },
  { path: '/empleados',    icon: Users,           label: 'Empleados',       roles: STAFF },
  { path: '/compras',      icon: ShoppingBag,     label: 'Compras',         roles: STAFF },
  { path: '/escaneo',      icon: Scan,            label: 'Escáner',         roles: ALL },
  { path: '/pos',          icon: Store,           label: 'Punto de Venta',  roles: [ADMIN, SUPERVISOR, CAJERO] },
  { path: '/caja-simple',  icon: Zap,             label: 'Caja Rápida',     roles: [ADMIN, SUPERVISOR, CAJERO] },
  { path: '/caja',         icon: Wallet,          label: 'Caja',            roles: [ADMIN, SUPERVISOR, CAJERO] },
  { path: '/creditos',     icon: CreditCard,      label: 'Créditos',        roles: [ADMIN, SUPERVISOR, CAJERO] },
  { path: '/gastos',       icon: Receipt,         label: 'Gastos',          roles: STAFF },
  { path: '/alertas',      icon: Bell,            label: 'Alertas',         roles: ALL },
  { path: '/auditoria',    icon: FileText,        label: 'Auditoría',       roles: STAFF },
  { path: '/reportes',     icon: BarChart3,       label: 'Reportes',        roles: STAFF },
  { path: '/configuracion', icon: Settings,        label: 'Configuración',   roles: [ADMIN] },
];

const Sidebar = ({ isOpen, onToggle, isDesktop }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { config, logoSrc } = useConfiguracion();

  const rol = user?.rol || '';
  const itemsVisibles = menuItems.filter(item => item.roles.includes(rol));

  return (
    <>
      {/* Backdrop móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full
          bg-white dark:bg-dark-card
          border-r border-gray-200 dark:border-dark-border
          transition-all duration-300 ease-in-out
          z-50
          ${isOpen ? 'w-64' : 'w-0 invisible'}
          overflow-hidden
        `}
      >
        <div className="flex flex-col h-full w-64">
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200 dark:border-dark-border">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={logoSrc}
                alt={config.nombreNegocio}
                className="w-10 h-10 object-contain rounded-lg flex-shrink-0"
              />
              <div className="overflow-hidden">
                <h1 className="font-bold text-gray-800 dark:text-white whitespace-nowrap truncate" title={config.nombreNegocio}>
                  {config.nombreNegocio}
                </h1>
              </div>
            </div>

            <button
              onClick={onToggle}
              className="p-2 flex-shrink-0 rounded-lg hover:bg-primary-100 dark:hover:bg-dark-hover transition-colors text-gray-600 dark:text-gray-400"
              title="Ocultar menú"
              aria-label="Ocultar menú"
            >
              {isDesktop ? <PanelLeftClose size={20} /> : <X size={20} />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4 px-2">
            <div className="space-y-1">
              {itemsVisibles.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) onToggle();
                  }}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${
                      isActive
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-hover'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        size={20}
                        className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-primary-500 dark:text-primary-400'}`}
                      />
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>

          {/* Footer — usuario, alertas, tema y cerrar sesión */}
          <div className="p-3 border-t border-gray-200 dark:border-dark-border space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex-shrink-0 brand-gradient rounded-full flex items-center justify-center text-white font-semibold">
                {user?.nombre?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-white truncate" title={user?.nombre}>
                  {user?.nombre}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize truncate">
                  {rol.replace('_', ' ')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500 dark:text-gray-400 pl-1">v1.0.0</span>
              <div className="flex items-center gap-1">
                {/* En móvil la campana está en la barra superior */}
                {isDesktop && <CampanaAlertas enMenu />}
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-lg hover:bg-primary-100 dark:hover:bg-dark-hover transition-colors text-primary-700 dark:text-primary-300"
                  title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
                >
                  {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <button
                  onClick={logout}
                  className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut size={20} className="text-red-600" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
