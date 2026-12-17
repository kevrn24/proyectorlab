/*
 * ProyectorLab — config.js
 * Constantes de la aplicación: dominio institucional, horario permitido,
 * catálogo de proyectores y claves de localStorage.
 *
 * Se carga como script clásico (no ES module) para que funcione con file://.
 */
(function (global) {
  'use strict';

  // Dominio institucional aceptado en el login (sin "@" inicial).
  var DOMINIO_INSTITUCIONAL = 'escuela.edu.mx';

  // Horario permitido, expresado en minutos desde medianoche.
  // 07:00 = 420, 19:00 = 1140.
  var HORA_MIN = 7 * 60;
  var HORA_MAX = 19 * 60;

  // Paso de los selectores de hora (15 minutos).
  var PASO_MINUTOS = 15;

  // Versión de las claves para poder evolucionar el formato sin romper datos.
  var CLAVES = {
    reservas: 'proyectorlab:v1:reservas',
    sesion: 'proyectorlab:v1:sesion'
  };

  // Catálogo estático de proyectores del plantel.
  // El estado ("Disponible" / "En uso") NO se guarda aquí: se calcula
  // a partir de las reservas de hoy.
  var PROYECTORES = [
    {
      id: 'proy-a',
      nombre: 'Proyector A',
      modelo: 'Epson PowerLite X49',
      especificaciones: {
        resolucion: '1024 × 768 (XGA)',
        brillo: '3600 lúmenes',
        contraste: '15000:1',
        peso: '2.5 kg',
        conexiones: ['HDMI', 'VGA', 'USB']
      },
      ubicacion: 'Área de Computación',
      entregadoPor: 'Ing. Laura Méndez',
      incluyeCableCorriente: true
    },
    {
      id: 'proy-b',
      nombre: 'Proyector B',
      modelo: 'BenQ MX560',
      especificaciones: {
        resolucion: '1024 × 768 (XGA)',
        brillo: '4000 lúmenes',
        contraste: '20000:1',
        peso: '2.3 kg',
        conexiones: ['HDMI', 'VGA', 'USB', 'RCA']
      },
      ubicacion: 'Biblioteca',
      entregadoPor: 'Mtro. Ricardo Salas',
      incluyeCableCorriente: false
    },
    {
      id: 'proy-c',
      nombre: 'Proyector C',
      modelo: 'ViewSonic PA503S',
      especificaciones: {
        resolucion: '800 × 600 (SVGA)',
        brillo: '3800 lúmenes',
        contraste: '22000:1',
        peso: '2.2 kg',
        conexiones: ['HDMI', 'VGA']
      },
      ubicacion: 'Aula Magna',
      entregadoPor: 'Lic. Patricia Rojas',
      incluyeCableCorriente: true
    }
  ];

  global.PL = global.PL || {};
  global.PL.config = {
    DOMINIO_INSTITUCIONAL: DOMINIO_INSTITUCIONAL,
    HORA_MIN: HORA_MIN,
    HORA_MAX: HORA_MAX,
    PASO_MINUTOS: PASO_MINUTOS,
    CLAVES: CLAVES,
    PROYECTORES: PROYECTORES
  };
})(window);
