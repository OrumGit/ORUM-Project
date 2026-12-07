# Mercado Pago · pendientes para pasar a producción

Estado al 06/12/2026, rama `feat/mercadopago-backend`. Anotaciones de trabajo, no un plan cerrado.

## 1. Lo que ya está probado

- **Pago rechazado.** Probado a mano. La vuelta a ORUM muestra «No aprobado · Tu pago no se aprobó» con «Intentar con otra tarjeta» (`registro/pago/_components/estado-pago.tsx`). Mercado Pago puede dejar reintentar dentro de su propia ventana; eso no lo controla ORUM.
- **Pago aprobado.** Probado a mano: membresía activa y bienvenida.
- **Renovaciones.** Probadas a mano.
- **Efectivo (Efecty).** Pagado en el entorno de prueba; falta confirmar que el aviso de Mercado Pago llega y que la membresía se activa o se rechaza según corresponda.

## 2. Estado de la base de datos

- **Base de Preview:** Preview se conecta a la base local por túnel de cloudflared. Esa base se recreó el 04/12, así que los registros anteriores no existen en ella.
- **Base de producción** (Supabase de producción):
  - Solo tiene un registro pendiente, el id 1 (cuenta de prueba, creada el 12/11). Nunca pagó y no tiene perfil ni ficha. El cron de limpieza lo borraría en cuanto corriera en producción. **Decidir antes de promover.**
  - Tiene dos eventos de prueba en `eventos_mercadopago` del 13/11: uno con `firma_invalida` y otro con `recurso_no_encontrado`. Revisar y, si son de prueba, limpiar.
- **Cobro de Efecty pendiente:** cobro pendiente de Efecty, referencia `7`, vence el 08/12 a las 00:59 (hora que devuelve Mercado Pago). **El registro 7 no existe en ninguna base accesible.** Si se paga, el webhook registrará `cobro_sin_registro:7` y no activará nada.

## 3. Pendientes antes de promover

### Bases de datos
- [ ] **Confirmar qué base usa cada despliegue** (Preview y producción). La nota de pruebas del 18/11 dice que comparten base; hoy Preview usa la local por túnel. Revisar ese dato antes de promover.
- [ ] **Decidir sobre el registro 1 de producción.** Si es una prueba, borrarlo a mano o dejar que el cron lo haga.
- [ ] **Verificar migraciones en producción.** `list_migrations` no muestra por nombre `20261123120000_mercadopago_cobro_encadenado` ni `20261113120000_alta_socio_mercadopago`. Comprobar el cuerpo de las funciones (`activar_membresia_desde_cobro`, `alta_socio_mercadopago`) o los scripts de `supabase/verificacion/`.
- [ ] **Limpiar datos de prueba de producción:** eventos de prueba, pagos de sandbox y suscripciones de prueba (plan de pruebas §6).

### Mercado Pago
- [ ] **Credenciales de producción.** La aplicación de Mercado Pago de ORUM (ORUMMembresias) figura como `Homologated (payments scope): no`. Activar las credenciales productivas y poner `MP_ACCESS_TOKEN` de producción en Vercel.
- [ ] **`notification_url` pública** y secreto de firma del webhook en producción. Investigar las firmas inválidas de noviembre.
- [ ] **Confirmar que el webhook recibe avisos.** El plan de pruebas (§9, punto 1) dice que no los recibía. Hoy la membresía depende de `conciliar-pagos`, que corre cada hora.
- [ ] **Efectivo:** confirmar que el aviso llega al pagar y que `cobro_sin_registro` aparece en la bitácora.
- [ ] **Vencimiento del efectivo:** lo fija Mercado Pago (unos 6 días). El propietario debe confirmar que es aceptable.

### Código
- [ ] **Commit de los cambios sin commitear:**
  - `src/app/api/cron/limpiar-pendientes/route.ts`: plazo de 7 días, consulta de pagos pendientes en Mercado Pago, verificación de membresías vinculadas.
  - `src/lib/auth/limpieza-pendientes.ts` y su prueba: plazo de 7 días y condición `tieneMembresia`.
  - `src/lib/mercadopago/procesar.ts`: aviso `cobro_sin_registro` en logs.
- [ ] **Promover el cron de limpieza.** Hoy no está en `main` (`vercel.json`). Antes de incluirlo, probar la ruta con un registro vencido en una base de prueba.
- [ ] **Buscar referencias al plazo anterior de 10 días** en la documentación y en los comentarios.
- [ ] **Suscripciones antiguas** (`mp_preapproval_id`): hoy bloquean el borrado porque la ruta no las consulta. Decidir si se limpian o se quedan.

### Pruebas pendientes
- [ ] Registro con el código real del correo.
- [ ] Reenvío del código de verificación.
- [ ] Login de un registro sin pagar.
- [ ] Vuelta de Mercado Pago con sondeo de estado, en producción.
- [ ] Gracia de acceso de punta a punta.
- [ ] Limpieza: un registro vencido con y sin pago pendiente, en base de prueba.

### Decisiones del propietario
- [ ] **Plazo de 7 días** para cuentas sin pago. Ya implementado; confirmar.
- [ ] **Cuenta de acceso antes del pago.** Se mantiene; la limpieza la borra si no paga en 7 días.
- [ ] **Vencimiento del efectivo** (ver arriba).

## 4. Riesgos conocidos

- Un cobro aprobado sin registro en la base no da membresía y deja el dinero cobrado sin cuenta. Hay que revisarlo a mano.
- La ruta de limpieza conserva las cuentas cuando Mercado Pago no responde. Eso no borra por error, pero puede acumular cuentas si la consulta falla de forma persistente.
