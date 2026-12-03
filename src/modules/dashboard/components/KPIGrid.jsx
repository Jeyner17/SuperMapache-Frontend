import {
  TrendingUp, TrendingDown, DollarSign, BarChart3,
  Wallet, Package, AlertTriangle, Bell, CreditCard
} from 'lucide-react';
import StatCard from '../../../shared/components/UI/StatCard';
import { formatCurrency } from '../../../shared/utils/formatters';

const Variacion = ({ change, changeType }) => (
  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
    changeType === 'up'
      ? 'bg-green-200 text-green-800 dark:bg-green-900/40 dark:text-green-300'
      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }`}>
    {changeType === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
    {change}
  </span>
);

const pctChange = (val, prev) => {
  if (!prev || prev === 0) return null;
  const pct = ((val - prev) / prev * 100).toFixed(1);
  return { label: `${pct > 0 ? '+' : ''}${pct}%`, type: pct >= 0 ? 'up' : 'down' };
};

const KPIGrid = ({ kpis, loading }) => {
  const vsAyer = kpis?.ventas_hoy?.vs_ayer;
  const ventasHoyChange = vsAyer != null
    ? { label: `${vsAyer > 0 ? '+' : ''}${vsAyer}%`, type: vsAyer >= 0 ? 'up' : 'down' }
    : null;

  const cards = [
    {
      icon: DollarSign, label: 'Ventas Hoy',
      value: kpis ? formatCurrency(kpis.ventas_hoy?.total) : '-',
      change: ventasHoyChange?.label, changeType: ventasHoyChange?.type,
      tone: 'green',
    },
    {
      icon: TrendingUp, label: 'Ventas del Mes',
      value: kpis ? formatCurrency(kpis.ventas_mes?.total) : '-',
      tone: 'primary',
    },
    {
      icon: BarChart3, label: 'Ganancia del Mes',
      value: kpis ? formatCurrency(kpis.ganancia_mes) : '-',
      tone: 'blue',
    },
    {
      icon: Wallet, label: 'Efectivo en Caja',
      value: kpis ? formatCurrency(kpis.efectivo_caja) : '-',
      tone: 'teal',
    },
    {
      icon: Package, label: 'Gastos del Mes',
      value: kpis ? formatCurrency(kpis.gastos_mes) : '-',
      tone: 'red',
    },
    {
      icon: AlertTriangle, label: 'Stock Bajo',
      value: kpis ? `${kpis.stock_bajo} productos` : '-',
      tone: 'orange',
    },
    {
      icon: Bell, label: 'Alertas Activas',
      value: kpis ? `${kpis.alertas_pendientes} alertas` : '-',
      tone: 'yellow',
    },
    {
      icon: CreditCard, label: 'Créditos Pendientes',
      value: kpis ? formatCurrency(kpis.creditos_pendientes?.total) : '-',
      tone: 'pink',
    },
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ change, changeType, ...card }) => (
        <StatCard
          key={card.label}
          {...card}
          loading={loading}
          extra={change && <Variacion change={change} changeType={changeType} />}
        />
      ))}
    </div>
  );
};

export default KPIGrid;
