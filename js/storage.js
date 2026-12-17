/*
 * ProyectorLab — storage.js
 * Capa de persistencia. Encapsula localStorage para que el resto de la app
 * no dependa de él. Si localStorage está bloqueado (p. ej. algunos casos de
 * file:// con privacidad estricta), degrada a memoria y lo reporta.
 */
(function (global) {
  'use strict';

  var config = global.PL.config;
  var logic = global.PL.logic;

  // Memoria intermedia: siempre es la fuente en tiempo de ejecución.
  var respaldoReservas = [];
  var respaldoSesion = null;

  /** Comprueba si localStorage se puede leer y escribir de verdad. */
  function detectarPersistencia() {
    try {
      var clavePrueba = '__pl_test__';
      global.localStorage.setItem(clavePrueba, '1');
      global.localStorage.removeItem(clavePrueba);
      return true;
    } catch (e) {
      return false;
    }
  }

  var PERSISTE = detectarPersistencia();

  /** Lee una clave; devuelve null si no existe o falla. */
  function leerJSON(clave) {
    if (!PERSISTE) return null;
    try {
      var crudo = global.localStorage.getItem(clave);
      if (crudo === null) return null;
      return JSON.parse(crudo);
    } catch (e) {
      // Dato corrupto: se descarta para no romper la app.
      try { global.localStorage.removeItem(clave); } catch (ignorado) {}
      return null;
    }
  }

  function escribirJSON(clave, valor) {
    if (!PERSISTE) return;
    try {
      global.localStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {
      // Cuota llena o acceso denegado: el estado en memoria sigue vivo.
      console.warn('ProyectorLab: no se pudo escribir en localStorage.', e);
    }
  }

  /** Verifica que una reserva tenga la forma mínima esperada. */
  function esReservaValida(r) {
    return r && typeof r === 'object' &&
      typeof r.id === 'string' &&
      typeof r.proyectorId === 'string' &&
      typeof r.fecha === 'string' &&
      typeof r.inicio === 'string' &&
      typeof r.fin === 'string' &&
      typeof r.matricula === 'string' &&
      typeof r.maestro === 'string' &&
      typeof r.salon === 'string';
  }

  function leerReservas() {
    var datos = leerJSON(config.CLAVES.reservas);
    if (Array.isArray(datos)) {
      respaldoReservas = datos.filter(esReservaValida);
    } else {
      respaldoReservas = [];
    }
    return respaldoReservas.slice();
  }

  function guardarReservas(lista) {
    respaldoReservas = lista.slice();
    escribirJSON(config.CLAVES.reservas, respaldoReservas);
    return respaldoReservas.slice();
  }

  /**
   * Agrega una reserva. Deduplica por id para evitar dobles envíos.
   * Devuelve el arreglo resultante.
   */
  function agregarReserva(reserva) {
    var actuales = leerReservas();
    if (!actuales.some(function (r) { return r.id === reserva.id; })) {
      actuales.push(reserva);
    }
    return guardarReservas(actuales);
  }

  /** Elimina reservas de días anteriores (no se conserva historial). */
  function depurarPorFecha(hoy) {
    var actuales = leerReservas();
    var limpias = logic.depurarReservas(actuales, hoy);
    if (limpias.length !== actuales.length) {
      guardarReservas(limpias);
    }
    return limpias;
  }

  function leerSesion() {
    var datos = leerJSON(config.CLAVES.sesion);
    if (datos && typeof datos.correo === 'string' && datos.rol === 'maestro') {
      respaldoSesion = datos;
      return datos;
    }
    respaldoSesion = null;
    return null;
  }

  function guardarSesion(sesion) {
    respaldoSesion = sesion;
    escribirJSON(config.CLAVES.sesion, sesion);
  }

  function cerrarSesion() {
    respaldoSesion = null;
    if (PERSISTE) {
      try { global.localStorage.removeItem(config.CLAVES.sesion); } catch (e) {}
    }
  }

  global.PL = global.PL || {};
  global.PL.storage = {
    hayPersistencia: function () { return PERSISTE; },
    leerReservas: leerReservas,
    guardarReservas: guardarReservas,
    agregarReserva: agregarReserva,
    depurarPorFecha: depurarPorFecha,
    leerSesion: leerSesion,
    guardarSesion: guardarSesion,
    cerrarSesion: cerrarSesion
  };
})(window);
