/**
 * Dashboard de BIRDMAP-SM
 * Lógica principal para visualización de datos
 */

// Variables globales
let currentObservations = [];
let currentSpecies = [];
let chart = null;

/**
 * Inicializar el dashboard
 */
async function initDashboard() {
    console.log('Inicializando dashboard...');
    
    // Verificar conexión con la API
    try {
        const health = await birdMapAPI.healthCheck();
        console.log('API conectada:', health);
        updateStatus('Conectado', 'success');
    } catch (error) {
        console.error('Error de conexión:', error);
        updateStatus('Desconectado', 'error');
        return;
    }
    
    // Cargar datos iniciales
    await loadDashboardData();
    
    // Configurar event listeners
    setupEventListeners();
}

/**
 * Cargar todos los datos del dashboard
 */
async function loadDashboardData(days = 7) {
    try {
        showLoading(true);
        
        // Cargar datos en paralelo
        const [observations, species, notable, topSpecies] = await Promise.all([
            birdMapAPI.getObservations(days),
            birdMapAPI.getSpecies(),
            birdMapAPI.getNotableObservations(days),
            birdMapAPI.getTopSpecies(days, 10)
        ]);
        
        // Guardar en variables globales
        currentObservations = observations.data || [];
        currentSpecies = species.data || [];
        
        // Actualizar UI
        updateStatistics(observations, species, notable);
        updateObservationsList(currentObservations);
        updateTopSpeciesChart(topSpecies.data || []);
        updateNotableList(notable.data || []);
        
        showLoading(false);
    } catch (error) {
        console.error('Error cargando datos:', error);
        showError('Error al cargar datos del dashboard');
        showLoading(false);
    }
}

/**
 * Actualizar estadísticas principales
 */
function updateStatistics(observations, species, notable) {
    // Total de observaciones
    const totalObs = observations.total || 0;
    document.getElementById('total-observations').textContent = totalObs;
    
    // Total de especies
    const totalSpecies = species.total || 0;
    document.getElementById('total-species').textContent = totalSpecies;
    
    // Observaciones notables
    const totalNotable = notable.total || 0;
    document.getElementById('notable-observations').textContent = totalNotable;
    
    // Calcular promedio diario
    const days = observations.days || 7;
    const avgPerDay = Math.round(totalObs / days);
    document.getElementById('avg-per-day').textContent = avgPerDay;
}

/**
 * Actualizar lista de observaciones
 */
function updateObservationsList(observations) {
    const container = document.getElementById('observations-list');
    
    if (!observations || observations.length === 0) {
        container.innerHTML = '<p class="no-data">No hay observaciones disponibles</p>';
        return;
    }
    
    // Mostrar solo las primeras 20
    const displayObs = observations.slice(0, 20);
    
    container.innerHTML = displayObs.map(obs => `
        <div class="observation-card">
            <div class="obs-header">
                <h3>${obs.comName || 'Especie desconocida'}</h3>
                <span class="obs-date">${formatDate(obs.obsDt)}</span>
            </div>
            <p class="obs-scientific">${obs.sciName || 'N/A'}</p>
            <p class="obs-location">📍 ${obs.locName || 'Ubicación desconocida'}</p>
            <div class="obs-footer">
                <span class="obs-count">Cantidad: ${obs.howMany || '?'}</span>
                ${obs.obsReviewed ? '<span class="badge-verified">✓ Verificado</span>' : ''}
            </div>
        </div>
    `).join('');
}

/**
 * Actualizar gráfico de especies más observadas
 */
function updateTopSpeciesChart(topSpecies) {
    const container = document.getElementById('top-species-chart');
    
    if (!topSpecies || topSpecies.length === 0) {
        container.innerHTML = '<p class="no-data">No hay datos disponibles</p>';
        return;
    }
    
    // Crear gráfico de barras simple con HTML/CSS
    const maxCount = Math.max(...topSpecies.map(s => s.count));
    
    container.innerHTML = topSpecies.map(item => {
        const percentage = (item.count / maxCount) * 100;
        return `
            <div class="chart-bar">
                <div class="bar-label">${item.species}</div>
                <div class="bar-container">
                    <div class="bar-fill" style="width: ${percentage}%"></div>
                    <span class="bar-value">${item.count}</span>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Actualizar lista de observaciones notables
 */
function updateNotableList(notable) {
    const container = document.getElementById('notable-list');
    
    if (!notable || notable.length === 0) {
        container.innerHTML = '<p class="no-data">No hay observaciones notables</p>';
        return;
    }
    
    container.innerHTML = notable.map(obs => `
        <div class="notable-card">
            <h4>${obs.comName || 'Especie desconocida'}</h4>
            <p class="notable-scientific">${obs.sciName || 'N/A'}</p>
            <p class="notable-location">📍 ${obs.locName || 'N/A'}</p>
            <p class="notable-date">${formatDate(obs.obsDt)}</p>
        </div>
    `).join('');
}

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    // Filtro por días
    const daysFilter = document.getElementById('days-filter');
    if (daysFilter) {
        daysFilter.addEventListener('change', (e) => {
            const days = parseInt(e.target.value);
            loadDashboardData(days);
        });
    }
    
    // Búsqueda de especies
    const searchInput = document.getElementById('species-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filterObservations(e.target.value);
        });
    }
    
    // Botón de actualizar
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            const days = parseInt(document.getElementById('days-filter')?.value || 7);
            loadDashboardData(days);
        });
    }
}

/**
 * Filtrar observaciones por búsqueda
 */
function filterObservations(searchTerm) {
    if (!searchTerm) {
        updateObservationsList(currentObservations);
        return;
    }
    
    const filtered = currentObservations.filter(obs => 
        (obs.comName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (obs.sciName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    updateObservationsList(filtered);
}

/**
 * Formatear fecha
 */
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-PE', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Actualizar estado de conexión
 */
function updateStatus(message, type) {
    const statusEl = document.getElementById('connection-status');
    if (statusEl) {
        statusEl.textContent = message;
        statusEl.className = `status-${type}`;
    }
}

/**
 * Mostrar/ocultar loading
 */
function showLoading(show) {
    const loader = document.getElementById('loading');
    if (loader) {
        loader.style.display = show ? 'block' : 'none';
    }
}

/**
 * Mostrar error
 */
function showError(message) {
    const errorEl = document.getElementById('error-message');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        setTimeout(() => {
            errorEl.style.display = 'none';
        }, 5000);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initDashboard);