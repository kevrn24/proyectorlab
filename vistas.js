/*
 * ProyectorLab — vistas.js
 * Construcción de nodos DOM para las tarjetas de proyector y la ficha.
 * Todo el texto dinámico se inserta con textContent (nunca innerHTML),
 * así los datos escritos por el usuario no pueden inyectar marcado.
 */
(function (global) {
  'use strict';

  // Iconos SVG estáticos (marcado fijo, no contiene datos del usuario).
  var ICONOS = {
    disponible: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    enUso: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>'
  };

  /**
   * Crea un elemento: crear('p', { clase: 'meta', texto: 'Hola' }).
   */
  function crear(etiqueta, opciones) {
    var nodo = document.createElement(etiqueta);
    var opts = opciones || {};
    if (opts.clase) nodo.className = opts.clase;
    if (opts.texto !== undefined && opts.texto !== null) nodo.textContent = String(opts.texto);
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (nombre) {
        nodo.setAttribute(nombre, opts.attrs[nombre]);
      });
    }
    return nodo;
  }

  /** Crea el icono estático correspondiente a 'disponible' o 'en-uso'. */
  function crearIcono(estado) {
    var envoltura = crear('span');
    envoltura.innerHTML = estado === 'en-uso' ? ICONOS.enUso : ICONOS.disponible;
    return envoltura.firstChild;
  }

  /** Insignia de estado: texto + icono + color (no depende solo del color). */
  function crearBadge(estado) {
    var enUso = estado === 'en-uso';
    var badge = crear('span', {
      clase: 'badge ' + (enUso ? 'badge-en-uso' : 'badge-disponible'),
      texto: enUso ? 'En uso' : 'Disponible'
    });
    badge.insertBefore(crearIcono(estado), badge.firstChild);
    return badge;
  }

  /** Texto de la reserva activa: "Prof. X — Salón Y, hasta las HH:MM". */
  function describirUso(reserva) {
    if (!reserva) return '';
    return reserva.maestro + ' — ' + reserva.salon + ', hasta las ' + reserva.fin;
  }

  /**
   * Tarjeta de la pantalla de inicio.
   * estadoInfo = { estado, reservaActual } (ver logic.estadoProyector)
   */
  function crearTarjetaProyector(proyector, estadoInfo) {
    var tarjeta = crear('article', { clase: 'tarjeta tarjeta-proyector' });

    var filaNombre = crear('div', { clase: 'fila-nombre' });
    filaNombre.appendChild(crear('h3', { texto: proyector.nombre }));
    filaNombre.appendChild(crearBadge(estadoInfo.estado));
    tarjeta.appendChild(filaNombre);

    tarjeta.appendChild(crear('p', { clase: 'meta', texto: proyector.modelo }));
    tarjeta.appendChild(crear('p', { clase: 'meta', texto: 'Ubicación: ' + proyector.ubicacion }));

    if (estadoInfo.estado === 'en-uso') {
      tarjeta.appendChild(crear('p', {
        clase: 'meta',
        texto: 'En uso por ' + describirUso(estadoInfo.reservaActual)
      }));
    }

    var acciones = crear('div', { clase: 'acciones' });
    acciones.appendChild(crear('button', {
      clase: 'btn btn-secundario',
      texto: 'Ver ficha',
      attrs: { type: 'button', 'data-proyector': proyector.id }
    }));
    tarjeta.appendChild(acciones);

    return tarjeta;
  }

  /** Crea un <dl> a partir de pares [término, valor]. */
  function crearListaDefinicion(pares, clase) {
    var dl = crear('dl', { clase: clase });
    pares.forEach(function (par) {
      var bloque = crear('div');
      bloque.appendChild(crear('dt', { texto: par[0] }));
      bloque.appendChild(crear('dd', { texto: par[1] }));
      dl.appendChild(bloque);
    });
    return dl;
  }

  /** Sección de la ficha con título y contenido. */
  function crearSeccion(titulo, contenido) {
    var seccion = crear('section', { clase: 'ficha-seccion' });
    seccion.appendChild(crear('h3', { texto: titulo }));
    seccion.appendChild(contenido);
    return seccion;
  }

  /** Lista de reservas de hoy para un proyector (solo disponibilidad actual). */
  function crearListaFranjas(reservasDia, ahoraMin, logica) {
    if (!reservasDia.length) {
      return crear('p', { clase: 'sin-franjas', texto: 'Sin reservas para hoy: disponible todo el día.' });
    }

    var lista = crear('ul', { clase: 'franjas' });
    logica.ordenarPorInicio(reservasDia).forEach(function (r) {
      var ini = logica.horaAMinutos(r.inicio);
      var fin = logica.horaAMinutos(r.fin);
      var enCurso = ini !== null && fin !== null && ini <= ahoraMin && ahoraMin < fin;

      var item = crear('li');
      item.appendChild(crear('span', {
        clase: 'franja-hora',
        texto: logica.formatearRango(r.inicio, r.fin)
      }));
      item.appendChild(crear('span', {
        clase: 'franja-detalle',
        texto: (enCurso ? 'En uso · ' : '') + r.maestro + ' · ' + r.salon
      }));
      lista.appendChild(item);
    });
    return lista;
  }

  /**
   * Ficha completa de un proyector.
   * Recibe: proyector, estadoInfo, reservasDia, ahoraMin, logica.
   */
  function crearFicha(proyector, estadoInfo, reservasDia, ahoraMin, logica) {
    var ficha = crear('article', { clase: 'tarjeta ficha' });

    // Cabecera: nombre, modelo y estado
    var cabecera = crear('div', { clase: 'ficha-cabecera' });
    var titulos = crear('div');
    titulos.appendChild(crear('h2', { texto: proyector.nombre }));
    titulos.appendChild(crear('p', { clase: 'ficha-modelo', texto: proyector.modelo }));
    cabecera.appendChild(titulos);
    cabecera.appendChild(crearBadge(estadoInfo.estado));
    ficha.appendChild(cabecera);

    if (estadoInfo.estado === 'en-uso') {
      ficha.appendChild(crear('p', {
        clase: 'ficha-en-uso',
        texto: 'En uso ahora por ' + describirUso(estadoInfo.reservaActual) + '.'
      }));
    }

    // Datos generales
    var datos = crearListaDefinicion([
      ['Ubicación', proyector.ubicacion],
      ['Entrega', proyector.entregadoPor],
      ['Cable de corriente', proyector.incluyeCableCorriente ? 'Sí, incluido' : 'No incluido'],
      ['Estado actual', estadoInfo.estado === 'en-uso'
        ? 'En uso hasta las ' + estadoInfo.reservaActual.fin
        : 'Disponible']
    ], 'ficha-datos');
    ficha.appendChild(crearSeccion('Datos generales', datos));

    // Especificaciones
    var specs = proyector.especificaciones;
    var especificaciones = crearListaDefinicion([
      ['Resolución', specs.resolucion],
      ['Brillo', specs.brillo],
      ['Contraste', specs.contraste],
      ['Peso', specs.peso],
      ['Conexiones', specs.conexiones.join(', ')]
    ], 'ficha-especificaciones');
    ficha.appendChild(crearSeccion('Especificaciones', especificaciones));

    // Reservas de hoy
    ficha.appendChild(crearSeccion('Reservas de hoy', crearListaFranjas(reservasDia, ahoraMin, logica)));

    return ficha;
  }

  global.PL = global.PL || {};
  global.PL.vistas = {
    crearTarjetaProyector: crearTarjetaProyector,
    crearFicha: crearFicha,
    crearBadge: crearBadge
  };
})(window);
