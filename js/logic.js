/*
 * ProyectorLab — logic.js
 * Reglas de negocio PURAS: sin DOM, sin localStorage, sin efectos secundarios.
 * Todo lo que se pueda probar con aserciones vive aquí.
 */
(function (global) {
  'use strict';

  var config = global.PL.config;

  // ---------- Utilidades de fecha y hora ----------

  /**
   * Devuelve la fecha local del dispositivo en formato ISO corto (yyyy-mm-dd).
   * No usa toISOString() porque eso convierte a UTC y puede cambiar el día.
   */
  function fechaLocalISO(fecha) {
    var d = fecha || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var día = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + día;
  }

  /** Minutos desde medianoche según el reloj del dispositivo. */
  function ahoraEnMinutos(fecha) {
    var d = fecha || new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  /**
   * Convierte 'HH:mm' a minutos. Devuelve null si el formato no es válido.
   */
  function horaAMinutos(texto) {
    if (typeof texto !== 'string') return null;
    var match = /^(\d{1,2}):(\d{2})$/.exec(texto.trim());
    if (!match) return null;
    var horas = Number(match[1]);
    var minutos = Number(match[2]);
    if (horas > 23 || minutos > 59) return null;
    return horas * 60 + minutos;
  }

  /** Convierte minutos desde medianoche a 'HH:mm'. */
  function minutosAHora(minutos) {
    var h = Math.floor(minutos / 60);
    var m = minutos % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  /** Formato legible de un rango: '09:00 – 11:00'. */
  function formatearRango(inicio, fin) {
    return inicio + ' – ' + fin;
  }

  /**
   * Lista de horas 'HH:mm' entre desdeMin y hastaMin (inclusive),
   * avanzando de pasoMin en pasoMin. La usan los selectores del formulario.
   */
  function opcionesDeHora(desdeMin, hastaMin, pasoMin) {
    var opciones = [];
    for (var minutos = desdeMin; minutos <= hastaMin; minutos += pasoMin) {
      opciones.push(minutosAHora(minutos));
    }
    return opciones;
  }

  // ---------- Validaciones de dominio ----------

  /**
   * Acepta únicamente correos con el dominio institucional.
   * Ejemplo válido: juan.perez@escuela.edu.mx
   */
  function esCorreoInstitucional(correo) {
    if (typeof correo !== 'string') return false;
    var limpio = correo.trim().toLowerCase();
    var dominio = config.DOMINIO_INSTITUCIONAL;
    var regex = new RegExp('^[a-z0-9._%+-]+@' + dominio.replace(/\./g, '\\.') + '$');
    return regex.test(limpio);
  }

  /**
   * Dos intervalos [aIni, aFin) y [bIni, bFin) se solapan si y solo si
   * aIni < bFin y bIni < aFin. Los bordes tocados NO cuentan como solape:
   * 09:00–10:00 y 10:00–11:00 pueden convivir.
   */
  function seSolapan(aIni, aFin, bIni, bFin) {
    return aIni < bFin && bIni < aFin;
  }

  /** Reservas de un proyector para una fecha concreta. */
  function reservasDelDia(reservas, proyectorId, fecha) {
    return reservas.filter(function (r) {
      return r.proyectorId === proyectorId && r.fecha === fecha;
    });
  }

  /**
   * Estado derivado del proyector en un instante dado.
   * Devuelve { estado: 'en-uso' | 'disponible', reservaActual: reserva | null }.
   */
  function estadoProyector(proyectorId, reservas, fecha, ahoraMin) {
    var delDia = reservasDelDia(reservas, proyectorId, fecha);
    var actual = null;
    for (var i = 0; i < delDia.length; i++) {
      var ini = horaAMinutos(delDia[i].inicio);
      var fin = horaAMinutos(delDia[i].fin);
      if (ini === null || fin === null) continue;
      if (ini <= ahoraMin && ahoraMin < fin) {
        actual = delDia[i];
        break;
      }
    }
    return {
      estado: actual ? 'en-uso' : 'disponible',
      reservaActual: actual
    };
  }

  /**
   * Valida todos los campos del formulario de reserva y devuelve
   * { ok, errores: [{ campo, mensaje }] }. Se recogen TODOS los errores.
   */
  function validarReserva(datos, reservas, proyectorId, fecha) {
    var errores = [];
    var matricula = (datos.matricula || '').trim();
    var maestro = (datos.maestro || '').trim();
    var salon = (datos.salon || '').trim();
    var inicioTxt = (datos.inicio || '').trim();
    var finTxt = (datos.fin || '').trim();

    if (!/^[A-Za-z0-9]{6,12}$/.test(matricula)) {
      errores.push({ campo: 'matricula', mensaje: 'Matrícula: 6 a 12 caracteres alfanuméricos.' });
    }
    if (maestro.length < 3 || maestro.length > 80) {
      errores.push({ campo: 'maestro', mensaje: 'Nombre del maestro responsable: 3 a 80 caracteres.' });
    }
    if (salon.length < 1 || salon.length > 40) {
      errores.push({ campo: 'salon', mensaje: 'Indica el salón (máximo 40 caracteres).' });
    }

    var inicioMin = horaAMinutos(inicioTxt);
    var finMin = horaAMinutos(finTxt);

    if (inicioMin === null) {
      errores.push({ campo: 'inicio', mensaje: 'Selecciona la hora de inicio.' });
    }
    if (finMin === null) {
      errores.push({ campo: 'fin', mensaje: 'Selecciona la hora de fin.' });
    }

    if (inicioMin !== null && finMin !== null) {
      if (finMin <= inicioMin) {
        errores.push({ campo: 'fin', mensaje: 'La hora de fin debe ser posterior a la de inicio.' });
      } else if (inicioMin < config.HORA_MIN || finMin > config.HORA_MAX) {
        errores.push({
          campo: 'horario',
          mensaje: 'El horario permitido es de ' +
            minutosAHora(config.HORA_MIN) + ' a ' + minutosAHora(config.HORA_MAX) + '.'
        });
      } else {
        var delDia = reservasDelDia(reservas || [], proyectorId, fecha);
        for (var i = 0; i < delDia.length; i++) {
          var r = delDia[i];
          var rIni = horaAMinutos(r.inicio);
          var rFin = horaAMinutos(r.fin);
          if (rIni === null || rFin === null) continue;
          if (seSolapan(inicioMin, finMin, rIni, rFin)) {
            errores.push({
              campo: 'horario',
              mensaje: 'El proyector ya está reservado de ' +
                formatearRango(r.inicio, r.fin) + ' por ' + r.maestro + ' (' + r.salon + ').'
            });
            break;
          }
        }
      }
    }

    return { ok: errores.length === 0, errores: errores };
  }

  /** Genera un identificador único con fallback para navegadores antiguos. */
  function generarId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return 'res-' + global.crypto.randomUUID();
    }
    return 'res-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Construye un objeto reserva limpio a partir de los datos del formulario.
   * Asume que ya pasó validarReserva().
   */
  function construirReserva(datos, proyectorId, fecha) {
    return {
      id: generarId(),
      proyectorId: proyectorId,
      fecha: fecha,
      inicio: datos.inicio.trim(),
      fin: datos.fin.trim(),
      matricula: datos.matricula.trim(),
      maestro: datos.maestro.trim(),
      salon: datos.salon.trim(),
      creadaEn: new Date().toISOString()
    };
  }

  /** Elimina las reservas de días anteriores (la app no guarda historial). */
  function depurarReservas(reservas, hoy) {
    return (reservas || []).filter(function (r) {
      return r && typeof r.fecha === 'string' && r.fecha >= hoy;
    });
  }

  /** Ordena reservas por hora de inicio (útil para mostrar franjas del día). */
  function ordenarPorInicio(reservas) {
    return reservas.slice().sort(function (a, b) {
      return horaAMinutos(a.inicio) - horaAMinutos(b.inicio);
    });
  }

  global.PL = global.PL || {};
  global.PL.logic = {
    fechaLocalISO: fechaLocalISO,
    ahoraEnMinutos: ahoraEnMinutos,
    horaAMinutos: horaAMinutos,
    minutosAHora: minutosAHora,
    formatearRango: formatearRango,
    opcionesDeHora: opcionesDeHora,
    esCorreoInstitucional: esCorreoInstitucional,
    seSolapan: seSolapan,
    reservasDelDia: reservasDelDia,
    estadoProyector: estadoProyector,
    validarReserva: validarReserva,
    generarId: generarId,
    construirReserva: construirReserva,
    depurarReservas: depurarReservas,
    ordenarPorInicio: ordenarPorInicio
  };
})(window);
