/**
 * Barra de título de cada página: va pegada arriba, de lado a lado, y en desktop queda fija
 * y alineada con el encabezado del menú lateral. Debe ser el primer elemento de la página,
 * porque los márgenes negativos compensan el padding de MainLayout.
 * Los botones van como children; usa las variantes "banner" y "bannerOutline" de Button,
 * que están pensadas para leerse sobre el color.
 */
const PageHeader = ({ icon: Icon, title, subtitle, children }) => (
  <header
    className="brand-gradient brand-bar text-white shadow-md shadow-primary-900/10
      -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 px-4 sm:px-6 py-3 lg:py-2 min-h-16
      flex flex-col md:flex-row md:items-center justify-between gap-3
      lg:sticky lg:top-0 lg:z-30 lg:group-data-[menu-oculto=true]/main:pl-16"
  >
    <div className="flex items-center gap-3 min-w-0">
      {Icon && <Icon size={24} className="flex-shrink-0 dark:text-primary-400" />}
      <div className="min-w-0">
        <h1 className="text-xl font-bold leading-tight truncate">{title}</h1>
        {subtitle && <p className="text-xs text-white/90 truncate">{subtitle}</p>}
      </div>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2 flex-shrink-0">{children}</div>}
  </header>
);

export default PageHeader;
