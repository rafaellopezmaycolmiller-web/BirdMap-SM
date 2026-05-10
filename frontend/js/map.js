/**
 * Mapa interactivo para BIRDMAP-SM
 * Visualización de observaciones de aves en San Martín
 */

// Variables globales del mapa
let map = null;
let markers = [];
let heatmapLayer = null;
let currentView = 'markers'; // 'markers' o 'heatmap'

/**
 * Inicializar el mapa
 */
function initMap() {
    // Coordenadas de San Martín, Perú
    const sanMartinCoords = [-6.4869, -76.3642];
    
    // Crear el mapa (usando Leaflet si está disponible)
    if (typeof L !== 'undefined') {
        map = L.map('map').setView(sanMartinCoords, 9);
        
        // Agregar capa de mapa base
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(map);
        
        console.log('✅ Mapa inicializado correctamente');
        
        // Cargar observaciones iniciales
        loadMapObservations();
    } else {
        console.warn('⚠️ Leaflet no está disponible. Mapa no inicializado.');
        showMapPlaceholder();
    }
}

/**
 * Cargar observaciones en el mapa
 */
async function loadMapObservations(days = 7) {
    try {
        console.log(`🔄 Cargando observaciones de los últimos ${days} días...`);
        
        const response = await birdMapAPI.getObservations(days);
        const observations = response.data || [];
        
        if (observations.length === 0) {
            console.warn('⚠️ No hay observaciones para mostrar');
            return;
        }
        
        // Limpiar marcadores anteriores
        clearMarkers();
        
        // Agregar nuevos marcadores
        const bounds = [];
        observations.forEach(obs => {
            if (obs.lat && obs.lng) {
                addMarker(obs);
                bounds.push([obs.lat, obs.lng]);
            }
        });
        
        // Ajustar vista del mapa a los marcadores
        if (bounds.length > 0 && map) {
            map.fitBounds(bounds, { padding: [50, 50] });
        }
        
        console.log(`✅ ${markers.length} marcadores agregados al mapa`);
    } catch (error) {
        console.error('❌ Error cargando observaciones en el mapa:', error);
    }
}

/**
 * Agregar marcador al mapa
 */
function addMarker(observation) {
    if (!map || typeof L === 'undefined') return;
    
    // Crear icono personalizado
    const icon = L.divIcon({
        className: 'custom-bird-marker',
        html: `<div style="
            background-color: ${observation.obsReviewed ? '#4caf50' : '#667eea'};
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 5px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
        ">🦜</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
    });
    
    const marker = L.marker([observation.lat, observation.lng], { icon })
        .bindPopup(`
            <div class="map-popup">
                <h4>${observation.comName || 'Especie desconocida'}</h4>
                <p class="popup-scientific"><em>${observation.sciName || 'N/A'}</em></p>
                <p><strong>📍 Ubicación:</strong> ${observation.locName || 'N/A'}</p>
                <p><strong>📅 Fecha:</strong> ${formatMapDate(observation.obsDt)}</p>
                <p><strong>🔢 Cantidad:</strong> ${observation.howMany || '?'}</p>
                ${observation.obsReviewed ? '<span class="popup-verified">✓ Verificado</span>' : ''}
            </div>
        `)
        .addTo(map);
    
    markers.push(marker);
}

/**
 * Limpiar todos los marcadores
 */
function clearMarkers() {
    if (!map) return;
    
    markers.forEach(marker => {
        map.removeLayer(marker);
    });
    markers = [];
}

/**
 * Cargar mapa de calor
 */
async function loadHeatmap(days = 7) {
    try {
        console.log(`🔄 Cargando mapa de calor de los últimos ${days} días...`);
        
        const response = await birdMapAPI.getHeatmapData(days);
        const heatmapData = response.data || [];
        
        if (heatmapData.length === 0) {
            console.warn('⚠️ No hay datos para el mapa de calor');
            return;
        }
        
        // Limpiar capa de calor anterior
        if (heatmapLayer && map) {
            map.removeLayer(heatmapLayer);
        }
        
        // Crear nueva capa de calor (si está disponible el plugin)
        if (typeof L !== 'undefined' && L.heatLayer) {
            const points = heatmapData.map(point => [
                point.lat,
                point.lng,
                point.intensity || 1
            ]);
            
            heatmapLayer = L.heatLayer(points, {
                radius: 25,
                blur: 15,
                maxZoom: 17,
                max: 1.0,
                gradient: {
                    0.0: 'blue',
                    0.5: 'lime',
                    0.7: 'yellow',
                    1.0: 'red'
                }
            }).addTo(map);
            
            console.log('✅ Mapa de calor cargado con', points.length, 'puntos');
        } else {
            console.warn('⚠️ Plugin de mapa de calor no disponible');
            alert('El plugin Leaflet.heat no está cargado. Verifica que esté incluido en tu HTML.');
        }
    } catch (error) {
        console.error('❌ Error cargando mapa de calor:', error);
    }
}

/**
 * Cargar hotspots
 */
async function loadHotspots() {
    try {
        console.log('🔄 Cargando hotspots...');
        
        const response = await birdMapAPI.getHotspots();
        const hotspots = response.data || [];
        
        if (hotspots.length === 0) {
            console.warn('⚠️ No hay hotspots disponibles');
            return;
        }
        
        hotspots.forEach(hotspot => {
            if (hotspot.lat && hotspot.lng && map && typeof L !== 'undefined') {
                const marker = L.circleMarker([hotspot.lat, hotspot.lng], {
                    radius: 8,
                    fillColor: '#ff7800',
                    color: '#000',
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.8
                })
                .bindPopup(`
                    <div class="map-popup">
                        <h4>🔥 Hotspot</h4>
                        <p><strong>${hotspot.locName || 'N/A'}</strong></p>
                        <p>${hotspot.numSpeciesAllTime || '?'} especies registradas</p>
                    </div>
                `)
                .addTo(map);
                
                markers.push(marker);
            }
        });
        
        console.log(`✅ ${hotspots.length} hotspots cargados`);
    } catch (error) {
        console.error('❌ Error cargando hotspots:', error);
    }
}

/**
 * Centrar mapa en una ubicación
 */
function centerMap(lat, lng, zoom = 13) {
    if (map) {
        map.setView([lat, lng], zoom);
        console.log(`🗺️ Mapa centrado en [${lat}, ${lng}] con zoom ${zoom}`);
    }
}

/**
 * Mostrar placeholder si el mapa no está disponible
 */
function showMapPlaceholder() {
    const mapContainer = document.getElementById('map');
    if (mapContainer) {
        mapContainer.innerHTML = `
            <div class="map-placeholder">
                <h3>🗺️ Mapa no disponible</h3>
                <p>Para ver el mapa interactivo, incluye la librería Leaflet en tu HTML:</p>
                <code>&lt;link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" /&gt;</code>
                <code>&lt;script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"&gt;&lt;/script&gt;</code>
            </div>
        `;
    }
}

/**
 * Formatear fecha para el mapa
 */
function formatMapDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-PE', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Alternar entre vista de marcadores y mapa de calor
 */
function toggleMapView(viewType) {
    console.log(`🔄 Cambiando vista del mapa a: ${viewType}`);
    
    currentView = viewType;
    
    const days = parseInt(document.getElementById('days-filter')?.value || 7);
    
    if (viewType === 'markers') {
        // Remover mapa de calor
        if (heatmapLayer && map) {
            map.removeLayer(heatmapLayer);
            heatmapLayer = null;
        }
        // Cargar marcadores
        loadMapObservations(days);
    } else if (viewType === 'heatmap') {
        // Limpiar marcadores
        clearMarkers();
        // Cargar mapa de calor
        loadHeatmap(days);
    }
}

// Exportar funciones para uso global
window.mapFunctions = {
    initMap,
    loadMapObservations,
    loadHeatmap,
    loadHotspots,
    centerMap,
    toggleMapView
};

// Inicializar mapa cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    console.log('🦜 Inicializando mapa de BIRDMAP-SM...');
    initMap();
});