import api from '../../../shared/services/api.service';

class ConfiguracionService {
  /** Público: no requiere sesión (lo usa también la pantalla de login). */
  async obtener() {
    return await api.get('/configuracion');
  }

  async actualizar(data) {
    return await api.put('/configuracion', data);
  }

  async restablecerColores() {
    return await api.post('/configuracion/restablecer-colores');
  }

  async subirLogo(file) {
    const formData = new FormData();
    formData.append('logo', file);
    return await api.post('/configuracion/logo', formData);
  }

  async eliminarLogo() {
    return await api.delete('/configuracion/logo');
  }
}

export default new ConfiguracionService();
