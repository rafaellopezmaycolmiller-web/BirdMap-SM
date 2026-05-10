/**
 * Cliente API para BIRDMAP-SM
 * Conecta el frontend con el backend FastAPI
 */

class BirdMapAPI {
    constructor(baseURL = 'http://localhost:8000') {
        this.baseURL = baseURL;
        this.isConnected = false;
    }

    /**
     * Realiza una petición GET a la API
     */
    async get(endpoint, params = {}) {
        try {
            const url = new URL(`${this.baseURL}${endpoint}`);
            Object.keys(params).forEach(key => {
                // Solo agregar parámetros que no sean null o undefined
                if (params[key] !== null && params[key] !== undefined) {
                    url.searchParams.append(key, params[key]);
                }
            });

            console.log(`🔄 Petición GET: ${url}`);

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(
                    `HTTP ${response.status}: ${errorData.detail || response.statusText}`
                );
            }
            
            const data = await response.json();
            console.log(`✅ Respuesta de ${endpoint}:`, data);
            return data;

        } catch (error) {
            console.error(`❌ Error en GET ${endpoint}:`, error);
            throw error;
        }
    }

    /**
     * Obtiene observaciones recientes
     * @param {number} days - Días hacia atrás (máximo 30)
     * @param {string|null} species - Filtrar por especie (opcional)
     */
    async getObservations(days = 7, species = null) {
        const params = { days };
        if (species) params.species = species;
        return await this.get('/api/observations', params);
    }

    /**
     * Obtiene lista de especies
     */
    async getSpecies() {
        return await this.get('/api/species');
    }

    /**
     * Obtiene observaciones notables (raras o inusuales)
     * @param {number} days - Días hacia atrás
     */
    async getNotableObservations(days = 7) {
        return await this.get('/api/notable', { days });
    }

    /**
     * Obtiene hotspots (puntos calientes de observación)
     */
    async getHotspots() {
        return await this.get('/api/hotspots');
    }

    /**
     * Obtiene datos para mapa de calor
     * @param {number} days - Días hacia atrás
     */
    async getHeatmapData(days = 7) {
        return await this.get('/api/heatmap', { days });
    }

    /**
     * Obtiene especies más observadas
     * @param {number} days - Días hacia atrás
     * @param {number} top - Número de especies a retornar
     */
    async getTopSpecies(days = 7, top = 10) {
        return await this.get('/api/top-species', { days, top });
    }

    /**
     * Obtiene observaciones por ubicación
     * @param {number} days - Días hacia atrás
     */
    async getLocationData(days = 7) {
        return await this.get('/api/locations', { days });
    }

    /**
     * Verifica el estado de la API
     */
    async healthCheck() {
        try {
            const response = await this.get('/health');
            this.isConnected = response.status === 'healthy';
            return response;
        } catch (error) {
            this.isConnected = false;
            throw error;
        }
    }

    /**
     * Obtiene información general de la API
     */
    async getAPIInfo() {
        return await this.get('/');
    }

    /**
     * Verifica si la API está disponible
     */
    async checkConnection() {
        try {
            await this.healthCheck();
            console.log('✅ Conexión con API establecida');
            return true;
        } catch (error) {
            console.error('❌ No se pudo conectar con la API:', error);
            return false;
        }
    }
}

// Exportar instancia global
const birdMapAPI = new BirdMapAPI();

// Verificar conexión al cargar
document.addEventListener('DOMContentLoaded', async () => {
    const isConnected = await birdMapAPI.checkConnection();
    if (isConnected) {
        console.log('🦜 BIRDMAP-SM API conectada correctamente');
    } else {
        console.warn('⚠️ No se pudo conectar con BIRDMAP-SM API');
    }
});