# ProyectorLab

Aplicación web ligera para consultar la disponibilidad y reservar proyectores dentro de una institución educativa.

## Problema que resuelve
Los docentes pierden tiempo preguntando quién tiene un proyector o si está libre. ProyectorLab muestra el estado de 3 proyectores y permite reservarlos con validación de horario y bloqueo de choques de reservas.

## Tecnologías utilizadas
- HTML5
- CSS3
- JavaScript puro (sin frameworks)
- `localStorage` para persistencia local (sin backend)

## Estructura del proyecto
```text
proyectorlab/
├── index.html          # Interfaz principal (login, catálogo, ficha y reserva)
├── pruebas.html        # Pruebas lógicas automáticas
├── styles.css          # Estilos de la aplicación
├── README.md           # Documentación del proyecto
└── js/
    ├── config.js       # Constantes, dominio, horario y catálogo de proyectores
    ├── logic.js        # Validaciones de horario, solapamiento y reglas
    ├── storage.js      # Guardado/lectura en localStorage
    ├── ui.js           # Manejo de eventos e interacción
    └── vistas.js       # Renderizado de pantallas