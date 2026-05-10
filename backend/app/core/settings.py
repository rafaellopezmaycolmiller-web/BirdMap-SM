"""
Configuración del proyecto BIRDMAP-SM
Sistema de Monitoreo de Aves de San Martín, Perú
"""

# API de eBird
EBIRD_API_KEY = "gcn7ohp0p9ls"
EBIRD_BASE_URL = "https://api.ebird.org/v2"

# Región de San Martín, Perú
DEFAULT_REGION = "PE-SAM"
REGION_NAME = "San Martín"

# Coordenadas de San Martín
REGION_LAT = -6.4869
REGION_LON = -76.3642

# Configuración del servidor
HOST = "0.0.0.0"
PORT = 8000
DEBUG = True

# Límites de consulta
MAX_RESULTS = 100
DAYS_BACK = 30