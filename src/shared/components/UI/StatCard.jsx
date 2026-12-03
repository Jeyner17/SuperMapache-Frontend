import Card from './Card';

// primary/secondary siguen la marca; el resto son colores de estado y no cambian.
const TONES = {
  primary:   { card: 'from-primary-100 dark:from-primary-900/30',     icon: 'bg-primary-600',   value: 'text-primary-700 dark:text-primary-300' },
  secondary: { card: 'from-secondary-100 dark:from-secondary-900/40', icon: 'bg-secondary-600', value: 'text-secondary-700 dark:text-secondary-300' },
  blue:      { card: 'from-blue-100 dark:from-blue-900/30',           icon: 'bg-blue-500',      value: 'text-blue-700 dark:text-blue-300' },
  green:     { card: 'from-green-100 dark:from-green-900/30',         icon: 'bg-green-500',     value: 'text-green-700 dark:text-green-300' },
  orange:    { card: 'from-orange-100 dark:from-orange-900/30',       icon: 'bg-orange-500',    value: 'text-orange-700 dark:text-orange-300' },
  yellow:    { card: 'from-yellow-100 dark:from-yellow-900/30',       icon: 'bg-yellow-500',    value: 'text-yellow-700 dark:text-yellow-300' },
  red:       { card: 'from-red-100 dark:from-red-900/30',             icon: 'bg-red-500',       value: 'text-red-700 dark:text-red-300' },
  teal:      { card: 'from-teal-100 dark:from-teal-900/30',           icon: 'bg-teal-500',      value: 'text-teal-700 dark:text-teal-300' },
  pink:      { card: 'from-pink-100 dark:from-pink-900/30',           icon: 'bg-pink-500',      value: 'text-pink-700 dark:text-pink-300' },
};

/** Tarjeta de estadística. `extra` se muestra junto al icono (p. ej. variación vs. ayer). */
const StatCard = ({ icon: Icon, label, value, tone = 'primary', extra, loading = false, onClick }) => {
  const t = TONES[tone] || TONES.primary;
  return (
    <Card
      onClick={onClick}
      hover={Boolean(onClick)}
      className={`p-4 bg-gradient-to-br to-white dark:to-dark-card ${t.card}`}
    >
      <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-gray-600 dark:text-gray-300">{label}</p>
          {loading
            ? <div className="h-7 w-24 mt-1 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            : <p className={`text-xl xl:text-2xl font-bold ${t.value}`}>{value}</p>}
          {extra && <div className="mt-1">{extra}</div>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-xl flex items-center justify-center text-white shadow-sm ${t.icon}`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        )}
      </div>
    </Card>
  );
};

export default StatCard;
