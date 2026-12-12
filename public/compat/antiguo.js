/*
  LO QUE LE FALTA A UN NAVEGADOR ANTIGUO  ·  01/12/2026
  ---------------------------------------------------------------------------
  Lo carga `src/lib/compat/js.ts` ANTES de arrancar la aplicación y solo si
  falta algo. Escrito en ES5 a mano (lo comprueba `js.test.ts`): este archivo
  no pasa por el compilador. Cada bloque pregunta antes de actuar, así que un
  navegador al que solo le falten los menús recibe solo los menús.
*/
;(function (w, d) {
  'use strict'
  var html = d.documentElement
  var proto = w.HTMLElement.prototype

  function emitir(nodo, tipo, datos, opciones) {
    var e
    try {
      e = new Event(tipo, opciones || {})
    } catch (x) {
      e = d.createEvent('Event')
      e.initEvent(tipo, !!(opciones && opciones.bubbles), !!(opciones && opciones.cancelable))
    }
    for (var k in datos || {}) e[k] = datos[k]
    return nodo.dispatchEvent(e)
  }

  /* --- Los menús (`popover`: Chrome 114, Safari 17, Firefox 125) ----------- */
  if (!('popover' in proto)) {
    var abiertos = []
    html.setAttribute('data-sin-popover', '')

    var estaAbierto = function (n) {
      return n.hasAttribute('data-popover-abierto')
    }
    proto.showPopover = function () {
      if (estaAbierto(this)) return
      for (var i = abiertos.length - 1; i >= 0; i--) {
        if (!abiertos[i].contains(this)) abiertos[i].hidePopover()
      }
      this.setAttribute('data-popover-abierto', '')
      abiertos.push(this)
      emitir(this, 'toggle', { oldState: 'closed', newState: 'open' })
    }
    proto.hidePopover = function () {
      if (!estaAbierto(this)) return
      this.removeAttribute('data-popover-abierto')
      abiertos = abiertos.filter(function (n) {
        return n !== this
      }, this)
      emitir(this, 'toggle', { oldState: 'open', newState: 'closed' })
    }
    proto.togglePopover = function () {
      if (estaAbierto(this)) this.hidePopover()
      else this.showPopover()
    }

    /* En captura y sobre `document`: corre antes que React. El botón que lo
       abre lo dice `popovertarget`; tocar fuera lo cierra. */
    d.addEventListener(
      'click',
      function (e) {
        var n = e.target
        while (n && n !== d && !(n.getAttribute && n.getAttribute('popovertarget'))) n = n.parentNode
        var menu = n && n !== d ? d.getElementById(n.getAttribute('popovertarget')) : null
        if (menu) {
          if (!n.disabled) menu.togglePopover()
          return
        }
        abiertos.slice().forEach(function (m) {
          if (!m.contains(e.target)) m.hidePopover()
        })
      },
      true
    )
    d.addEventListener(
      'keydown',
      function (e) {
        if (e.key !== 'Escape' && e.key !== 'Esc') return
        var m = abiertos[abiertos.length - 1]
        if (!m) return
        // Cierra el menú, no la ventana que tiene detrás.
        e.preventDefault()
        e.stopPropagation()
        var boton = d.querySelector('[popovertarget="' + m.id + '"]')
        m.hidePopover()
        if (boton) boton.focus()
      },
      true
    )
  }

  /* --- Las ventanas (`<dialog>`: Safari 15.4, Firefox 98) ------------------- */
  var Dialogo = w.HTMLDialogElement
  if (!Dialogo || !Dialogo.prototype.showModal) {
    html.setAttribute('data-sin-dialogo', '')
    var ventanas = []
    var esVentana = function (n) {
      return n.nodeName === 'DIALOG'
    }
    if (!('open' in proto)) {
      Object.defineProperty(proto, 'open', {
        configurable: true,
        get: function () {
          return this.hasAttribute('open')
        },
        set: function (v) {
          if (v) this.setAttribute('open', '')
          else this.removeAttribute('open')
        },
      })
    }
    proto.showModal = function () {
      if (!esVentana(this) || this.hasAttribute('open')) return
      this.setAttribute('open', '')
      this.setAttribute('aria-modal', 'true')
      ventanas.push(this)
      var foco = this.querySelector('[autofocus],button,[href],input,select,textarea')
      if (foco) foco.focus()
    }
    proto.close = function () {
      if (!esVentana(this) || !this.hasAttribute('open')) return
      this.removeAttribute('open')
      ventanas = ventanas.filter(function (n) {
        return n !== this
      }, this)
      emitir(this, 'close')
    }
    d.addEventListener('keydown', function (e) {
      var v = ventanas[ventanas.length - 1]
      if (v && (e.key === 'Escape' || e.key === 'Esc') && !e.defaultPrevented) {
        if (emitir(v, 'cancel', null, { cancelable: true })) v.close()
      }
    })
  }

  /* --- `ResizeObserver` (Chrome 64, Safari 13.1) ----------------------------- */
  if (!w.ResizeObserver) {
    w.ResizeObserver = function (aviso) {
      this._aviso = aviso
      this._vistos = []
    }
    w.ResizeObserver.prototype = {
      observe: function (nodo) {
        var yo = this
        yo._vistos.push({ target: nodo, w: -1, h: -1 })
        if (!yo._reloj) {
          yo._mirar = function () {
            var cambios = []
            yo._vistos.forEach(function (v) {
              var r = v.target.getBoundingClientRect()
              if (r.width !== v.w || r.height !== v.h) {
                v.w = r.width
                v.h = r.height
                cambios.push({ target: v.target, contentRect: r })
              }
            })
            if (cambios.length) yo._aviso(cambios, yo)
          }
          yo._reloj = w.setInterval(yo._mirar, 400)
          w.addEventListener('resize', yo._mirar)
        }
        w.setTimeout(function () {
          if (yo._mirar) yo._mirar()
        }, 0)
      },
      unobserve: function (nodo) {
        this._vistos = this._vistos.filter(function (v) {
          return v.target !== nodo
        })
      },
      disconnect: function () {
        this._vistos = []
        w.clearInterval(this._reloj)
        if (this._mirar) w.removeEventListener('resize', this._mirar)
        this._reloj = this._mirar = null
      },
    }
  }

  /* --- Cancelar peticiones (Chrome 66; `timeout` 103; `any` 116) ------------- */
  if (!w.AbortController) {
    var Senal = function () {
      this.aborted = false
      this.reason = undefined
      this.onabort = null
      this._oyentes = []
    }
    Senal.prototype = {
      addEventListener: function (tipo, f) {
        if (tipo === 'abort' && f) this._oyentes.push(f)
      },
      removeEventListener: function (tipo, f) {
        this._oyentes = this._oyentes.filter(function (o) {
          return o !== f
        })
      },
      dispatchEvent: function () {
        return true
      },
      throwIfAborted: function () {
        if (this.aborted) throw this.reason
      },
    }
    w.AbortSignal = Senal
    w.AbortController = function () {
      this.signal = new Senal()
    }
    w.AbortController.prototype.abort = function (motivo) {
      var s = this.signal
      if (s.aborted) return
      var error = new Error('Cancelado')
      error.name = 'AbortError'
      s.aborted = true
      s.reason = motivo === undefined ? error : motivo
      var evento = { type: 'abort', target: s }
      if (s.onabort) s.onabort(evento)
      s._oyentes.slice().forEach(function (f) {
        if (typeof f === 'function') f.call(s, evento)
        else f.handleEvent(evento)
      })
    }
  }
  if (!w.AbortSignal.timeout) {
    w.AbortSignal.timeout = function (ms) {
      var c = new w.AbortController()
      w.setTimeout(function () {
        var error = new Error('Se acabó el tiempo')
        error.name = 'TimeoutError'
        c.abort(error)
      }, ms)
      return c.signal
    }
  }
  if (!w.AbortSignal.any) {
    w.AbortSignal.any = function (senales) {
      var c = new w.AbortController()
      Array.prototype.forEach.call(senales, function (s) {
        if (s.aborted) c.abort(s.reason)
        else
          s.addEventListener('abort', function () {
            c.abort(s.reason)
          })
      })
      return c.signal
    }
  }

  /* --- Texto suelto junto a un icono, sin `gap` (ver `lib/compat/css.ts`) ----
     Solo pone atributos: React no los conoce y no los toca. ---------------- */
  if (html.hasAttribute('data-sin-gap') && w.MutationObserver) {
    var esTexto = function (n) {
      return !!n && n.nodeType === 3 && /\S/.test(n.nodeValue)
    }
    var marcar = function (n) {
      if (n.nodeType !== 1 || n.nodeName === 'SCRIPT') return
      if (esTexto(n.previousSibling)) n.setAttribute('data-tras-texto', '')
      if (esTexto(n.nextSibling)) n.setAttribute('data-ante-texto', '')
    }
    var marcarTodo = function (raiz) {
      if (raiz.nodeType !== 1) {
        // Llegó un texto: los que cambian son sus vecinos.
        if (raiz.previousSibling) marcar(raiz.previousSibling)
        if (raiz.nextSibling) marcar(raiz.nextSibling)
        return
      }
      marcar(raiz)
      Array.prototype.forEach.call(raiz.querySelectorAll('*'), marcar)
    }
    new w.MutationObserver(function (cambios) {
      cambios.forEach(function (c) {
        Array.prototype.forEach.call(c.addedNodes, marcarTodo)
      })
    }).observe(html, { childList: true, subtree: true })
    marcarTodo(html)
  }

  /* --- Los precios ------------------------------------------------------------
     Dos fallos de los navegadores de entonces (también iPhone, hasta iOS 15):
       · «maximumFractionDigits: 0» con una moneda LANZA un error, y la
         pantalla con un precio (la caja, los planes) no se pintaba.
       · Sin los datos de Colombia escriben «120.000 COP» y no «$ 120.000»,
         que es lo que manda el servidor: React veía dos textos distintos.
     ------------------------------------------------------------------------ */
  ;(function () {
    var Original = w.Intl && w.Intl.NumberFormat
    if (!Original) return
    var PESOS = { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }
    var falla = false
    var sinSigno = true
    try {
      new Original('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
    } catch (x) {
      falla = true
    }
    try {
      sinSigno = new Original('es-CO', PESOS).format(1000) !== '$\u00a01.000'
    } catch (x) {
      sinSigno = true
    }
    if (!falla && !sinSigno) return

    var completar = function (o) {
      if (!o || o.maximumFractionDigits === undefined || o.minimumFractionDigits !== undefined) return o
      var c = {}
      for (var k in o) c[k] = o[k]
      c.minimumFractionDigits = Math.min(o.maximumFractionDigits, o.style === 'currency' ? 2 : 0)
      return c
    }
    var Formato = function (idioma, opciones) {
      var o = completar(opciones)
      var f = new Original(idioma, o)
      if (!sinSigno || !o || o.style !== 'currency' || o.currency !== 'COP') return f
      var r = f.resolvedOptions()
      var numero = new Original(idioma, {
        minimumFractionDigits: r.minimumFractionDigits,
        maximumFractionDigits: r.maximumFractionDigits
      })
      return {
        format: function (n) {
          return (n < 0 ? '-' : '') + '$\u00a0' + numero.format(Math.abs(n))
        },
        resolvedOptions: function () {
          return r
        }
      }
    }
    Formato.prototype = Original.prototype
    Formato.supportedLocalesOf = Original.supportedLocalesOf
    w.Intl.NumberFormat = Formato

    var antes = Number.prototype.toLocaleString
    Number.prototype.toLocaleString = function (idioma, opciones) {
      return opciones ? new Formato(idioma, opciones).format(Number(this)) : antes.call(this, idioma)
    }
  })()

  /* --- Que React deje cargar los archivos ------------------------------------
     NO LO QUITES: sin esto la página SE CONGELA (01/12/2026). Al arrancar, si
     a React le falta un archivo por llegar, vuelve a intentarlo sin pausa. En
     un navegador moderno los archivos entran entre un intento y otro; en
     Chromium 59 los reintentos ocupaban toda la cola (34.382 en 14 segundos)
     y el archivo que faltaba no llegaba NUNCA. React usa `setImmediate` si
     existe —y core-js lo añade, con mensajes—, así que aquí va con un
     temporizador, que sí deja sitio a las descargas. ------------------------ */
  w.setImmediate = function (f) {
    var datos = Array.prototype.slice.call(arguments, 1)
    return w.setTimeout(function () {
      f.apply(undefined, datos)
    }, 1)
  }
  w.clearImmediate = function (n) {
    w.clearTimeout(n)
  }

  /* --- El QR, cuadrado (sin `aspect-ratio`: antes de Chrome 88 y Safari 15) --
     Ahí un <svg> con `height: auto` NO toma el alto de su ancho: toma el de
     su atributo (256 px), y la placa del QR del carnet salía estirada y el
     carnet, más alto. El QR mide un porcentaje de su caja, así que el CSS no
     sabe cuánto: se iguala aquí su alto a su ancho, también al abrir el
     carnet ampliado o al girar el teléfono (02/12/2026). ------------------ */
  if (!(w.CSS && w.CSS.supports && w.CSS.supports('aspect-ratio', '1'))) {
    var cuadrarQr = function () {
      Array.prototype.forEach.call(d.querySelectorAll('[data-qr] svg'), function (s) {
        // El ancho de maquetación, no el de pantalla: abriendo el carnet
        // ampliado está a escala 0,96 y el QR salía 8 px más bajo que ancho.
        var ancho = parseFloat(w.getComputedStyle(s).width)
        if (ancho > 0) s.style.height = ancho + 'px'
      })
    }
    var pendiente = 0
    var pedir = function () {
      if (pendiente) return
      pendiente = w.requestAnimationFrame(function () {
        pendiente = 0
        cuadrarQr()
      })
    }
    w.addEventListener('resize', pedir)
    // Al acabar la entrada de una ventana su ancho final ya es otro.
    d.addEventListener('animationend', pedir, true)
    d.addEventListener('transitionend', pedir, true)
    if (w.MutationObserver) {
      new w.MutationObserver(pedir).observe(html, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'class'] })
    }
    pedir()
  }

  /* --- Piezas sueltas ------------------------------------------------------- */
  var formulario = w.HTMLFormElement.prototype
  if (!formulario.requestSubmit) {
    // Chrome 76, Safari 16. Enviar con un botón de verdad: valida y avisa a React.
    formulario.requestSubmit = function (boton) {
      if (boton) {
        boton.click()
        return
      }
      var b = d.createElement('button')
      b.type = 'submit'
      b.hidden = true
      this.appendChild(b)
      b.click()
      this.removeChild(b)
    }
  }
  ;[w.Element && w.Element.prototype, w.Document && w.Document.prototype, w.DocumentFragment && w.DocumentFragment.prototype].forEach(
    function (p) {
      if (!p || p.replaceChildren) return
      p.replaceChildren = function () {
        while (this.lastChild) this.removeChild(this.lastChild)
        if (arguments.length) this.append.apply(this, arguments)
      }
    }
  )
  if (w.Element && !w.Element.prototype.getAnimations) {
    w.Element.prototype.getAnimations = function () {
      return []
    }
  }
  if (w.Element && !w.Element.prototype.toggleAttribute) {
    w.Element.prototype.toggleAttribute = function (nombre, fuerza) {
      var poner = fuerza === undefined ? !this.hasAttribute(nombre) : !!fuerza
      if (poner) this.setAttribute(nombre, '')
      else this.removeAttribute(nombre)
      return poner
    }
  }
  if (w.crypto && w.crypto.getRandomValues && !w.crypto.randomUUID) {
    // Chrome 92, Safari 15.4. Con el mismo azar seguro del navegador.
    w.crypto.randomUUID = function () {
      var b = w.crypto.getRandomValues(new Uint8Array(16))
      b[6] = (b[6] & 15) | 64
      b[8] = (b[8] & 63) | 128
      var t = ''
      for (var i = 0; i < 16; i++) {
        t += (b[i] + 256).toString(16).slice(1)
        if (i === 3 || i === 5 || i === 7 || i === 9) t += '-'
      }
      return t
    }
  }

  /* --- El aviso, solo en los muy antiguos (sin `clamp()`: antes de Chrome 79,
     Safari 13.1 o Firefox 75). Cuelga de `<html>`, FUERA de `<body>`:
     ahí React no lo ve. Se cierra y no vuelve hasta la próxima visita. ------ */
  var pegado = null
  if (w.__orumAntiguo) {
    var CLAVE = 'orum-aviso-navegador'
    var cerrado = false
    try {
      cerrado = w.sessionStorage.getItem(CLAVE) === '1'
    } catch (x) {
      cerrado = false
    }
    if (!cerrado) {
      var aviso = (pegado = d.createElement('div'))
      aviso.className = 'orum-aviso-navegador'
      aviso.setAttribute('role', 'status')
      var parrafo = d.createElement('p')
      parrafo.textContent =
        'Tu navegador es muy antiguo. Si algo falla, como iniciar sesión, actualízalo o usa Chrome.'
      var boton = d.createElement('button')
      boton.type = 'button'
      boton.textContent = 'Entendido'
      boton.addEventListener('click', function () {
        try {
          w.sessionStorage.setItem(CLAVE, '1')
        } catch (x) {
          /* sin almacenamiento: se cierra igual */
        }
        pegado = null
        html.removeChild(aviso)
      })
      aviso.appendChild(parrafo)
      aviso.appendChild(boton)
      html.appendChild(aviso)
    }
  }

  /* --- Que nada borre las marcas de `<html>` ----------------------------------
     Si el texto del servidor y el del navegador no coinciden (una fecha
     escrita de otra forma), React vuelve a crear la página ENTERA y deja
     `<html>` como salió del servidor: sin las marcas, sin los espacios, sin
     los menús y sin el aviso. Se reponen antes de que se pinte. ------------- */
  if (w.MutationObserver) {
    var marcas = ['data-sin-gap', 'data-sin-popover', 'data-sin-dialogo'].filter(function (m) {
      return html.hasAttribute(m)
    })
    if (marcas.length || pegado) {
      new w.MutationObserver(function () {
        marcas.forEach(function (m) {
          if (!html.hasAttribute(m)) html.setAttribute(m, '')
        })
        if (pegado && pegado.parentNode !== html) html.appendChild(pegado)
      }).observe(html, { attributes: true, childList: true })
    }
  }
})(window, document)
