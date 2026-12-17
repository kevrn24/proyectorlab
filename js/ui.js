/*
 * ProyectorLab — ui.js
 * Estado de la interfaz, render de pantallas, manejo de eventos y
 * temporizador de refresco del estado de los proyectores.
 */
(function (global) {
  'use strict';

  var config = global.PL.config;
  var logic = global.PL.logic;
  var storage = global.PL.storage;
  var vistas = global.PL.vistas;

  var INTERVALO_REFRESCO_MS = 30000;

  // Referencias del DOM (se llenan en cachearDom)
  var dom = {};
  var estado = {
    sesion: null,
    reservas: [],
    fechaHoy: '',
    proyectorActivoId: null
  };

  // ---------- Utilidades ----------

  function porId(id) { return document.getElementById(id); }

  function vaciar(nodo) {
    while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  }

  function buscarProyector(id) {
    for (var i = 0; i < config.PROYECTORES.length; i++) {
      if (config.PROYECTORES[i].id === id) return config.PROYECTORES[i];
    }
    return null;
  }

  function fechaHoy() { return logic.fechaLocalISO(); }

  /**
   * Llena un <select> con horas en pasos de 15 minutos.
   * La primera opción es "Selecciona…" (valor vacío) para no pre-elegir hora.
   */
  function llenarSelectDeHora(select, desdeMin, hastaMin) {
    vaciar(select);
    var inicial = document.createElement('option');
    inicial.value = '';
    inicial.textContent = 'Selecciona…';
    select.appendChild(inicial);

    logic.opcionesDeHora(desdeMin, hastaMin, config.PASO_MINUTOS).forEach(function (texto) {
      var opcion = document.createElement('option');
      opcion.value = texto;
      opcion.textContent = texto;
      select.appendChild(opcion);
    });
  }

  // Los selectores evitan la ambigüedad de los campos de 12 h y hacen
  // imposible escribir una hora fuera del horario permitido.
  function poblarSelectoresDeHora() {
    llenarSelectDeHora(dom.campos.inicio, config.HORA_MIN, config.HORA_MAX - config.PASO_MINUTOS);
    llenarSelectDeHora(dom.campos.fin, config.HORA_MIN + config.PASO_MINUTOS, config.HORA_MAX);
  }

  // ---------- Arranque ----------

  function cachearDom() {
    dom = {
      barra: porId('barra-app'),
      usuarioCorreo: porId('usuario-correo'),
      btnSalir: porId('btn-salir'),
      pantallaLogin: porId('pantalla-login'),
      formLogin: porId('form-login'),
      correo: porId('correo'),
      errorLogin: porId('error-login'),
      pantallaInicio: porId('pantalla-inicio'),
      resumenInicio: porId('resumen-inicio'),
      listaProyectores: porId('lista-proyectores'),
      pantallaFicha: porId('pantalla-ficha'),
      btnVolver: porId('btn-volver'),
      fichaContenido: porId('ficha-contenido'),
      formReserva: porId('form-reserva'),
      exitoReserva: porId('exito-reserva'),
      errorHorario: porId('error-horario'),
      avisoPersistencia: porId('aviso-persistencia'),
      campos: {
        matricula: porId('matricula'),
        maestro: porId('maestro'),
        salon: porId('salon'),
        inicio: porId('inicio'),
        fin: porId('fin')
      },
      errores: {
        matricula: porId('error-matricula'),
        maestro: porId('error-maestro'),
        salon: porId('error-salon'),
        inicio: porId('error-inicio'),
        fin: porId('error-fin')
      }
    };
  }

  function iniciar() {
    cachearDom();
    poblarSelectoresDeHora();

    if (!storage.hayPersistencia()) {
      dom.avisoPersistencia.hidden = false;
    }

    estado.fechaHoy = fechaHoy();
    estado.reservas = storage.depurarPorFecha(estado.fechaHoy);
    estado.sesion = storage.leerSesion();

    enlazarEventos();
    render();

    global.setInterval(refrescar, INTERVALO_REFRESCO_MS);

    // Recalcular al volver a la pestaña (el reloj pudo avanzar)
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refrescar();
    });

    // Sincronizar si otra pestaña guardó o cerró sesión
    global.addEventListener('storage', function () {
      estado.sesion = storage.leerSesion();
      estado.reservas = storage.depurarPorFecha(estado.fechaHoy);
      render();
    });
  }

  // ---------- Eventos ----------

  function enlazarEventos() {
    dom.formLogin.addEventListener('submit', manejarLogin);
    dom.btnSalir.addEventListener('click', manejarSalir);
    dom.btnVolver.addEventListener('click', volverAlInicio);
    dom.listaProyectores.addEventListener('click', manejarClickProyector);
    dom.formReserva.addEventListener('submit', manejarReservaSubmit);
    dom.formReserva.addEventListener('reset', manejarResetFormulario);

    // Al corregir un campo, su mensaje de error desaparece
    dom.correo.addEventListener('input', function () {
      ocultarErrorLogin();
      dom.correo.removeAttribute('aria-invalid');
    });
    Object.keys(dom.campos).forEach(function (campo) {
      dom.campos[campo].addEventListener('input', function () {
        limpiarErrorCampo(campo);
      });
    });
  }

  function manejarLogin(evento) {
    evento.preventDefault();
    var correo = dom.correo.value.trim();

    if (!correo) {
      mostrarErrorLogin('Escribe tu correo institucional.');
      return;
    }
    if (!logic.esCorreoInstitucional(correo)) {
      mostrarErrorLogin('Correo no válido. Debe terminar en @' + config.DOMINIO_INSTITUCIONAL + '.');
      return;
    }

    ocultarErrorLogin();
    dom.correo.removeAttribute('aria-invalid');

    estado.sesion = {
      correo: correo.toLowerCase(),
      rol: 'maestro',
      inicioSesion: new Date().toISOString()
    };
    storage.guardarSesion(estado.sesion);
    dom.correo.value = '';
    dom.formLogin.reset();
    render();
  }

  function mostrarErrorLogin(mensaje) {
    dom.errorLogin.textContent = mensaje;
    dom.errorLogin.hidden = false;
    dom.correo.setAttribute('aria-invalid', 'true');
    dom.correo.focus();
  }

  function ocultarErrorLogin() {
    dom.errorLogin.textContent = '';
    dom.errorLogin.hidden = true;
  }

  function manejarSalir() {
    storage.cerrarSesion();
    estado.sesion = null;
    estado.proyectorActivoId = null;
    ocultarExitoReserva();
    limpiarErroresFormulario();
    dom.formReserva.reset();
    render();
    dom.correo.focus();
  }

  function manejarClickProyector(evento) {
    var boton = evento.target.closest('[data-proyector]');
    if (!boton) return;
    abrirFicha(boton.getAttribute('data-proyector'));
  }

  function abrirFicha(proyectorId) {
    if (!buscarProyector(proyectorId)) return;
    estado.proyectorActivoId = proyectorId;
    ocultarExitoReserva();
    limpiarErroresFormulario();
    dom.formReserva.reset();
    render();
    global.scrollTo(0, 0);
  }

  function volverAlInicio() {
    estado.proyectorActivoId = null;
    ocultarExitoReserva();
    render();
    global.scrollTo(0, 0);
  }

  function manejarResetFormulario() {
    limpiarErroresFormulario();
    ocultarExitoReserva();
  }

  // ---------- Render ----------

  function render() {
    var haySesion = !!estado.sesion;
    dom.barra.hidden = !haySesion;

    if (!haySesion) {
      dom.pantallaLogin.hidden = false;
      dom.pantallaInicio.hidden = true;
      dom.pantallaFicha.hidden = true;
      ocultarErrorLogin();
      return;
    }

    dom.usuarioCorreo.textContent = estado.sesion.correo;
    dom.pantallaLogin.hidden = true;

    if (estado.proyectorActivoId) {
      dom.pantallaInicio.hidden = true;
      dom.pantallaFicha.hidden = false;
      renderFicha();
    } else {
      dom.pantallaFicha.hidden = true;
      dom.pantallaInicio.hidden = false;
      renderInicio();
    }
  }

  function textoResumenInicio() {
    var ahora = new Date();
    var fechaLarga = ahora.toLocaleDateString('es-MX', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    var hora = logic.minutosAHora(logic.ahoraEnMinutos(ahora));
    return 'Hoy, ' + fechaLarga + ' · ' + hora + ' h';
  }

  function renderInicio() {
    var ahoraMin = logic.ahoraEnMinutos();
    dom.resumenInicio.textContent = textoResumenInicio();

    vaciar(dom.listaProyectores);
    var fragmento = document.createDocumentFragment();
    config.PROYECTORES.forEach(function (proyector) {
      var info = logic.estadoProyector(proyector.id, estado.reservas, estado.fechaHoy, ahoraMin);
      fragmento.appendChild(vistas.crearTarjetaProyector(proyector, info));
    });
    dom.listaProyectores.appendChild(fragmento);
  }

  function renderFicha() {
    var proyector = buscarProyector(estado.proyectorActivoId);
    if (!proyector) {
      estado.proyectorActivoId = null;
      dom.pantallaFicha.hidden = true;
      dom.pantallaInicio.hidden = false;
      renderInicio();
      return;
    }

    var ahoraMin = logic.ahoraEnMinutos();
    var info = logic.estadoProyector(proyector.id, estado.reservas, estado.fechaHoy, ahoraMin);
    var delDia = logic.reservasDelDia(estado.reservas, proyector.id, estado.fechaHoy);

    vaciar(dom.fichaContenido);
    dom.fichaContenido.appendChild(
      vistas.crearFicha(proyector, info, delDia, ahoraMin, logic)
    );
  }

  // ---------- Formulario de reserva ----------

  function leerDatosFormulario() {
    return {
      matricula: dom.campos.matricula.value,
      maestro: dom.campos.maestro.value,
      salon: dom.campos.salon.value,
      inicio: dom.campos.inicio.value,
      fin: dom.campos.fin.value
    };
  }

  function manejarReservaSubmit(evento) {
    evento.preventDefault();

    var proyector = buscarProyector(estado.proyectorActivoId);
    if (!proyector) return;

    var datos = leerDatosFormulario();
    var resultado = logic.validarReserva(datos, estado.reservas, proyector.id, estado.fechaHoy);

    ocultarExitoReserva();
    limpiarErroresFormulario();

    if (!resultado.ok) {
      mostrarErroresFormulario(resultado.errores);
      return;
    }

    var reserva = logic.construirReserva(datos, proyector.id, estado.fechaHoy);
    estado.reservas = storage.agregarReserva(reserva);

    dom.formReserva.reset();
    renderFicha();
    mostrarExitoReserva(
      'Reserva confirmada: ' + proyector.nombre + ', ' +
      logic.formatearRango(reserva.inicio, reserva.fin) + ' · ' + reserva.salon + '.'
    );
  }

  function mostrarErroresFormulario(errores) {
    var primerCampoInvalido = null;

    errores.forEach(function (error) {
      if (error.campo === 'horario') {
        dom.errorHorario.textContent = error.mensaje;
        dom.errorHorario.hidden = false;
        return;
      }
      var nodoError = dom.errores[error.campo];
      var nodoCampo = dom.campos[error.campo];
      if (!nodoError || !nodoCampo) return;

      nodoError.textContent = error.mensaje;
      nodoError.hidden = false;
      nodoCampo.setAttribute('aria-invalid', 'true');
      if (!primerCampoInvalido) primerCampoInvalido = nodoCampo;
    });

    if (primerCampoInvalido) primerCampoInvalido.focus();
    else if (!dom.errorHorario.hidden) dom.campos.inicio.focus();
  }

  /** Oculta el error de un campo concreto cuando el usuario lo edita. */
  function limpiarErrorCampo(campo) {
    var nodoError = dom.errores[campo];
    var nodoCampo = dom.campos[campo];
    if (nodoError) {
      nodoError.textContent = '';
      nodoError.hidden = true;
    }
    if (nodoCampo) nodoCampo.removeAttribute('aria-invalid');

    // El aviso de horario/solapamiento depende de inicio y fin
    if ((campo === 'inicio' || campo === 'fin') && !dom.errorHorario.hidden) {
      dom.errorHorario.textContent = '';
      dom.errorHorario.hidden = true;
    }
  }

  function limpiarErroresFormulario() {
    Object.keys(dom.errores).forEach(function (campo) {
      var nodoError = dom.errores[campo];
      nodoError.textContent = '';
      nodoError.hidden = true;
      if (dom.campos[campo]) dom.campos[campo].removeAttribute('aria-invalid');
    });
    dom.errorHorario.textContent = '';
    dom.errorHorario.hidden = true;
  }

  function mostrarExitoReserva(mensaje) {
    dom.exitoReserva.textContent = mensaje;
    dom.exitoReserva.hidden = false;
  }

  function ocultarExitoReserva() {
    dom.exitoReserva.textContent = '';
    dom.exitoReserva.hidden = true;
  }

  // ---------- Refresco automático ----------

  /**
   * Recalcula el estado: si cambió el día purga reservas vencidas y
   * re-renderiza la pantalla activa. No toca los campos del formulario.
   */
  function refrescar() {
    var hoy = fechaHoy();
    if (hoy !== estado.fechaHoy) {
      estado.fechaHoy = hoy;
      estado.reservas = storage.depurarPorFecha(hoy);
    }

    if (!estado.sesion) return;

    if (estado.proyectorActivoId) {
      dom.usuarioCorreo.textContent = estado.sesion.correo;
      renderFicha();
    } else {
      dom.usuarioCorreo.textContent = estado.sesion.correo;
      renderInicio();
    }
  }

  // ---------- Exposición y arranque ----------

  global.PL = global.PL || {};
  global.PL.ui = { iniciar: iniciar, refrescar: refrescar };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})(window);
