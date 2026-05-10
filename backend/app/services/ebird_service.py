"""
Servicio para conectar con la API de eBird
"""

import requests
from typing import List, Dict, Optional
import sys
import os

# Agregar el directorio padre al path para importar config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# IMPORT CORREGIDO
from app.core.settings import EBIRD_API_KEY, EBIRD_BASE_URL, DEFAULT_REGION, MAX_RESULTS, DAYS_BACK


class EBirdService:
    """Servicio para interactuar con la API de eBird"""
    
    def __init__(self):
        self.api_key = EBIRD_API_KEY
        self.base_url = EBIRD_BASE_URL
        self.headers = {
            "X-eBirdApiToken": self.api_key
        }
    
    def get_recent_observations(self, region_code: str = DEFAULT_REGION, days: int = DAYS_BACK) -> List[Dict]:
        """
        Obtiene observaciones recientes de aves en una región
        
        Args:
            region_code: Código de la región (ej: PE-SAM para San Martín)
            days: Número de días hacia atrás (máximo 30)
        
        Returns:
            Lista de observaciones
        """
        url = f"{self.base_url}/data/obs/{region_code}/recent"
        params = {
            "back": days,
            "maxResults": MAX_RESULTS
        }
        
        try:
            response = requests.get(url, headers=self.headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"Error al obtener observaciones: {e}")
            return []
    
    def get_species_list(self, region_code: str = DEFAULT_REGION) -> List[Dict]:
        """
        Obtiene la lista de especies observadas en una región
        
        Args:
            region_code: Código de la región
        
        Returns:
            Lista de especies
        """
        url = f"{self.base_url}/product/spplist/{region_code}"
        
        try:
            response = requests.get(url, headers=self.headers)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"Error al obtener lista de especies: {e}")
            return []
    
    def get_notable_observations(self, region_code: str = DEFAULT_REGION, days: int = DAYS_BACK) -> List[Dict]:
        """
        Obtiene observaciones notables (raras o inusuales) en una región
        
        Args:
            region_code: Código de la región
            days: Número de días hacia atrás
        
        Returns:
            Lista de observaciones notables
        """
        url = f"{self.base_url}/data/obs/{region_code}/recent/notable"
        params = {
            "back": days,
            "maxResults": MAX_RESULTS
        }
        
        try:
            response = requests.get(url, headers=self.headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"Error al obtener observaciones notables: {e}")
            return []
    
    def get_hotspots(self, region_code: str = DEFAULT_REGION) -> List[Dict]:
        """
        Obtiene los hotspots (puntos calientes de observación) en una región
        
        Args:
            region_code: Código de la región
        
        Returns:
            Lista de hotspots
        """
        url = f"{self.base_url}/ref/hotspot/{region_code}"
        
        try:
            response = requests.get(url, headers=self.headers)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"Error al obtener hotspots: {e}")
            return []


# Función auxiliar para testing
if __name__ == "__main__":
    service = EBirdService()
    print("Probando conexión con eBird API...")
    
    # Probar observaciones recientes
    observations = service.get_recent_observations()
    print(f"\nObservaciones recientes encontradas: {len(observations)}")
    
    if observations:
        print("\nPrimera observación:")
        print(f"- Especie: {observations[0].get('comName', 'N/A')}")
        print(f"- Nombre científico: {observations[0].get('sciName', 'N/A')}")
        print(f"- Fecha: {observations[0].get('obsDt', 'N/A')}")
        print(f"- Ubicación: {observations[0].get('locName', 'N/A')}")