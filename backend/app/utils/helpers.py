"""
Funciones auxiliares para el proyecto BIRDMAP-SM
"""

from datetime import datetime, timedelta
from typing import List, Dict, Any
import json


def format_date(date_str: str) -> str:
    """
    Formatea una fecha de eBird al formato legible
    
    Args:
        date_str: Fecha en formato 'YYYY-MM-DD HH:MM'
    
    Returns:
        Fecha formateada
    """
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d %H:%M")
        return dt.strftime("%d/%m/%Y %H:%M")
    except:
        return date_str


def get_date_range(days_back: int = 30) -> tuple:
    """
    Obtiene el rango de fechas para consultas
    
    Args:
        days_back: Número de días hacia atrás
    
    Returns:
        Tupla (fecha_inicio, fecha_fin)
    """
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days_back)
    return (start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))


def filter_by_species(observations: List[Dict], species_name: str) -> List[Dict]:
    """
    Filtra observaciones por nombre de especie
    
    Args:
        observations: Lista de observaciones
        species_name: Nombre de la especie a filtrar
    
    Returns:
        Lista filtrada de observaciones
    """
    return [
        obs for obs in observations 
        if species_name.lower() in obs.get('comName', '').lower() or 
           species_name.lower() in obs.get('sciName', '').lower()
    ]


def group_by_location(observations: List[Dict]) -> Dict[str, List[Dict]]:
    """
    Agrupa observaciones por ubicación
    
    Args:
        observations: Lista de observaciones
    
    Returns:
        Diccionario con ubicaciones como claves
    """
    grouped = {}
    for obs in observations:
        location = obs.get('locName', 'Desconocido')
        if location not in grouped:
            grouped[location] = []
        grouped[location].append(obs)
    return grouped


def calculate_species_count(observations: List[Dict]) -> Dict[str, int]:
    """
    Cuenta el número de observaciones por especie
    
    Args:
        observations: Lista de observaciones
    
    Returns:
        Diccionario con especies y sus conteos
    """
    species_count = {}
    for obs in observations:
        species = obs.get('comName', 'Desconocido')
        species_count[species] = species_count.get(species, 0) + 1
    return species_count


def get_top_species(observations: List[Dict], top_n: int = 10) -> List[Dict]:
    """
    Obtiene las especies más observadas
    
    Args:
        observations: Lista de observaciones
        top_n: Número de especies a retornar
    
    Returns:
        Lista de las especies más observadas
    """
    species_count = calculate_species_count(observations)
    sorted_species = sorted(species_count.items(), key=lambda x: x[1], reverse=True)
    
    return [
        {"species": species, "count": count}
        for species, count in sorted_species[:top_n]
    ]


def create_heatmap_data(observations: List[Dict]) -> List[Dict]:
    """
    Crea datos para mapa de calor
    
    Args:
        observations: Lista de observaciones
    
    Returns:
        Lista de puntos para el mapa de calor
    """
    heatmap_points = []
    for obs in observations:
        if 'lat' in obs and 'lng' in obs:
            heatmap_points.append({
                "lat": obs['lat'],
                "lng": obs['lng'],
                "intensity": obs.get('howMany', 1)
            })
    return heatmap_points


def save_to_json(data: Any, filename: str) -> bool:
    """
    Guarda datos en formato JSON
    
    Args:
        data: Datos a guardar
        filename: Nombre del archivo
    
    Returns:
        True si se guardó correctamente
    """
    try:
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        return True
    except Exception as e:
        print(f"Error al guardar JSON: {e}")
        return False


def load_from_json(filename: str) -> Any:
    """
    Carga datos desde un archivo JSON
    
    Args:
        filename: Nombre del archivo
    
    Returns:
        Datos cargados o None si hay error
    """
    try:
        with open(filename, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error al cargar JSON: {e}")
        return None


# Función de testing
if __name__ == "__main__":
    # Probar funciones
    print("Probando funciones auxiliares...")
    
    # Probar formato de fecha
    test_date = "2024-05-04 14:30"
    print(f"\nFecha original: {test_date}")
    print(f"Fecha formateada: {format_date(test_date)}")
    
    # Probar rango de fechas
    start, end = get_date_range(7)
    print(f"\nRango de fechas (últimos 7 días):")
    print(f"Inicio: {start}")
    print(f"Fin: {end}")