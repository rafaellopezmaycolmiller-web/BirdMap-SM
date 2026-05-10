"""
API REST para BIRDMAP-SM
Sistema de Monitoreo de Aves de San Martín, Perú
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Dict, Optional
import sys
import os

# Agregar el directorio padre al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# IMPORTS CORREGIDOS CON EL PREFIJO "app."
from app.services.ebird_service import EBirdService
from app.utils.helpers import (
    format_date, 
    filter_by_species, 
    group_by_location, 
    get_top_species,
    create_heatmap_data
)
from app.core.settings import HOST, PORT, DEBUG, DEFAULT_REGION, REGION_NAME

# Crear la aplicación FastAPI
app = FastAPI(
    title="BIRDMAP-SM API",
    description="API REST para el Sistema de Monitoreo de Aves de San Martín, Perú",
    version="1.0.0"
)

# Configurar CORS para permitir peticiones desde el frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especificar dominios permitidos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inicializar el servicio de eBird
ebird_service = EBirdService()


@app.get("/")
async def root():
    """Endpoint raíz - Información de la API"""
    return {
        "message": "BIRDMAP-SM API",
        "description": "Sistema de Monitoreo de Aves de San Martín, Perú",
        "version": "1.0.0",
        "region": REGION_NAME,
        "endpoints": {
            "health": "/health",
            "observations": "/api/observations",
            "species": "/api/species",
            "notable": "/api/notable",
            "hotspots": "/api/hotspots",
            "heatmap": "/api/heatmap",
            "top_species": "/api/top-species"
        }
    }


@app.get("/health")
async def health_check():
    """Verificar el estado de la API"""
    return {
        "status": "healthy",
        "service": "BIRDMAP-SM API",
        "region": DEFAULT_REGION
    }


@app.get("/api/observations")
async def get_observations(days: int = 7, species: Optional[str] = None):
    """
    Obtener observaciones recientes de aves
    
    Args:
        days: Número de días hacia atrás (máximo 30)
        species: Filtrar por nombre de especie (opcional)
    
    Returns:
        Lista de observaciones
    """
    try:
        observations = ebird_service.get_recent_observations(days=days)
        
        if not observations:
            return JSONResponse(
                status_code=200,
                content={
                    "message": "No se encontraron observaciones",
                    "data": []
                }
            )
        
        # Filtrar por especie si se especifica
        if species:
            observations = filter_by_species(observations, species)
        
        return {
            "total": len(observations),
            "days": days,
            "region": REGION_NAME,
            "data": observations
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener observaciones: {str(e)}")


@app.get("/api/species")
async def get_species():
    """
    Obtener lista de especies observadas en la región
    
    Returns:
        Lista de especies
    """
    try:
        species_list = ebird_service.get_species_list()
        
        if not species_list:
            return JSONResponse(
                status_code=200,
                content={
                    "message": "No se encontraron especies",
                    "data": []
                }
            )
        
        return {
            "total": len(species_list),
            "region": REGION_NAME,
            "data": species_list
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener especies: {str(e)}")


@app.get("/api/notable")
async def get_notable_observations(days: int = 7):
    """
    Obtener observaciones notables (raras o inusuales)
    
    Args:
        days: Número de días hacia atrás (máximo 30)
    
    Returns:
        Lista de observaciones notables
    """
    try:
        notable = ebird_service.get_notable_observations(days=days)
        
        return {
            "total": len(notable),
            "days": days,
            "region": REGION_NAME,
            "data": notable
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener observaciones notables: {str(e)}")


@app.get("/api/hotspots")
async def get_hotspots():
    """
    Obtener hotspots (puntos calientes de observación)
    
    Returns:
        Lista de hotspots
    """
    try:
        hotspots = ebird_service.get_hotspots()
        
        return {
            "total": len(hotspots),
            "region": REGION_NAME,
            "data": hotspots
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener hotspots: {str(e)}")


@app.get("/api/heatmap")
async def get_heatmap(days: int = 7):
    """
    Obtener datos para mapa de calor
    
    Args:
        days: Número de días hacia atrás
    
    Returns:
        Datos para visualización de mapa de calor
    """
    try:
        observations = ebird_service.get_recent_observations(days=days)
        heatmap_data = create_heatmap_data(observations)
        
        return {
            "total_points": len(heatmap_data),
            "days": days,
            "region": REGION_NAME,
            "data": heatmap_data
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al generar mapa de calor: {str(e)}")


@app.get("/api/top-species")
async def get_top_species_endpoint(days: int = 7, top: int = 10):
    """
    Obtener las especies más observadas
    
    Args:
        days: Número de días hacia atrás
        top: Número de especies a retornar
    
    Returns:
        Lista de especies más observadas
    """
    try:
        observations = ebird_service.get_recent_observations(days=days)
        top_species = get_top_species(observations, top_n=top)
        
        return {
            "total": len(top_species),
            "days": days,
            "region": REGION_NAME,
            "data": top_species
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener top especies: {str(e)}")


@app.get("/api/locations")
async def get_locations(days: int = 7):
    """
    Obtener observaciones agrupadas por ubicación
    
    Args:
        days: Número de días hacia atrás
    
    Returns:
        Observaciones agrupadas por ubicación
    """
    try:
        observations = ebird_service.get_recent_observations(days=days)
        grouped = group_by_location(observations)
        
        # Convertir a formato más amigable
        locations_data = [
            {
                "location": location,
                "observations_count": len(obs_list),
                "observations": obs_list
            }
            for location, obs_list in grouped.items()
        ]
        
        return {
            "total_locations": len(locations_data),
            "days": days,
            "region": REGION_NAME,
            "data": locations_data
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener ubicaciones: {str(e)}")


# Ejecutar el servidor
if __name__ == "__main__":
    import uvicorn
    print("=" * 60)
    print(f"Iniciando BIRDMAP-SM API en http://{HOST}:{PORT}")
    print(f"Region: {REGION_NAME} ({DEFAULT_REGION})")
    print(f"Documentacion: http://{HOST}:{PORT}/docs")
    print("=" * 60)
    
    try:
        uvicorn.run(
            app,
            host=HOST,
            port=PORT,
            log_level="info"
        )
    except Exception as e:
        print(f"ERROR al iniciar el servidor: {e}")
        import traceback
        traceback.print_exc()