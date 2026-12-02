import api from '../../../shared/services/api.service';

class ProductoService {
  /**
   * Obtener todos los productos
   */
  async getAll(filters = {}) {
    const params = new URLSearchParams();
    
    params.append('page', filters.page || 1);
    params.append('limit', filters.limit || 12);
    
    if (filters.activo !== undefined) {
      params.append('activo', filters.activo);
    }
    
    if (filters.categoria_id) {
      params.append('categoria_id', filters.categoria_id);
    }
    
    if (filters.search) {
      params.append('search', filters.search);
    }

    return await api.get(`/productos?${params.toString()}`);
  }

  /**
   * Obtener producto por ID
   */
  async getById(id) {
    return await api.get(`/productos/${id}`);
  }

  /**
   * Buscar por código de barras
   */
  async getByCodigoBarras(codigoBarras) {
    return await api.get(`/productos/codigo/${codigoBarras}`);
  }

  /**
   * Crear nuevo producto
   */
  async create(data) {
    return await api.post('/productos', data);
  }

  /**
   * Actualizar producto
   */
  async update(id, data) {
    return await api.put(`/productos/${id}`, data);
  }

  /**
   * Verificar si un producto puede eliminarse
   */
  async verificarEliminacion(id) {
    return await api.get(`/productos/${id}/verificar-eliminacion`);
  }

  /**
   * Eliminar producto (soft delete — lo desactiva)
   */
  async delete(id) {
    return await api.delete(`/productos/${id}`);
  }

  /**
   * Reactivar producto inactivo
   */
  async reactivate(id) {
    return await api.put(`/productos/${id}/reactivar`);
  }

  // ── Códigos de barras ──

  /** Genera un EAN-13 interno para un producto que no tiene código. */
  async generarCodigoBarras(id) {
    return await api.post(`/productos/${id}/codigo-barras`);
  }

  /** Genera códigos para todos los productos activos que no tienen. */
  async generarCodigosFaltantes() {
    return await api.post('/productos/codigos-barras/generar-faltantes', null, { timeout: 2 * 60 * 1000 });
  }

  // ── Carga masiva ──

  /** Plantilla de Excel (Blob) con listas desplegables de categorías y unidades. */
  async descargarPlantilla() {
    return await api.get('/productos/importacion/plantilla', { responseType: 'blob' });
  }

  /**
   * Sube el Excel (y las fotos opcionales), valida y registra los productos válidos.
   * Tiempo de espera amplio: puede incluir cientos de productos y fotos.
   */
  async importar(archivo, imagenes = [], onProgreso) {
    const formData = new FormData();
    formData.append('archivo', archivo);
    imagenes.forEach((img) => formData.append('imagenes', img));
    return await api.post('/productos/importacion', formData, {
      timeout: 5 * 60 * 1000,
      onUploadProgress: (e) => onProgreso?.(e.total ? Math.round((e.loaded / e.total) * 100) : null),
    });
  }
}

export default new ProductoService();