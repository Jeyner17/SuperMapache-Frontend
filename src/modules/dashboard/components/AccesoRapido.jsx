import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Package, BarChart3, Bell, TrendingUp, CreditCard } from 'lucide-react';
import Card from '../../../shared/components/UI/Card';

const ACCIONES = [
  { label: 'Punto de Venta', icon: ShoppingCart, color: 'bg-green-500',  path: '/pos'       },
  { label: 'Productos',      icon: Package,      color: 'bg-primary-500', path: '/productos'  },
  { label: 'Reportes',       icon: BarChart3,    color: 'bg-blue-500',   path: '/reportes'   },
  { label: 'Alertas',        icon: Bell,         color: 'bg-orange-500', path: '/alertas'    },
  { label: 'Compras',        icon: TrendingUp,   color: 'bg-secondary-500', path: '/compras'    },
  { label: 'Créditos',       icon: CreditCard,   color: 'bg-pink-500',   path: '/creditos'   },
];

const AccesoRapido = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Acceso Rápido</h2>
      <div className="grid grid-cols-2 gap-3">
        {ACCIONES.map(({ label, icon: Icon, color, path }) => (
          <button
            key={path}
            onClick={() => navigate(path)}
            className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary-50 dark:bg-dark-hover border border-primary-200/70 dark:border-dark-border hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-100 dark:hover:bg-primary-900/20 transition-all group"
          >
            <div className={`${color} p-2 rounded-lg`}>
              <Icon className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 text-center leading-tight">
              {label}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
};

export default AccesoRapido;
