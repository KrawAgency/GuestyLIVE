# Cruce de reportes y Resumen del mes

Documentación del cruce de GuestyLIVE (v1.39 → v1.43, noviembre 2026).
Este repo es la fuente de verdad: si algo de aquí cambia, se actualiza este archivo.

## Para qué sirve

GuestyLIVE muestra en **Turno** la tarjeta **Resumen del mes**, con tus números por mes y por año:
abordados, tours, cierre, asistencia, Q/CT/NS, ventas, llamadas, salas, motivos de no cierre,
tú contra el resto de tu sala y contra el equipo.

La tarjeta solo **lee** números. El trabajo pesado lo hace `cruce.html`.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | GuestyLIVE. En Turno pinta la tarjeta y tiene el botón **Procesar reportes**. |
| `cruce.html` | El taller: cargas reportes, calcula el resumen y lo publica. Se abre dentro de la app. |
| `resumen.js` | Pinta la tarjeta (la usan las dos páginas) y maneja las secciones plegables. |
| `resumen.json` | El resumen publicado (solo números, sin nombres). Lo leen todos los dispositivos. |

`index.html` y `cruce.html` cargan `resumen.js?v=X.XX`. **Cada vez que cambie `resumen.js`, sube ese `?v=`
en las dos páginas junto con `APP_VERSION`**; si no, el navegador puede usar uno viejo en caché y Turno
se queda en blanco (pasó en la v1.40).

## Cómo se usa

1. GuestyLIVE → Turno → **Procesar reportes**.
2. **Agregar reportes**: los que tengas, en cualquier orden. Se reconocen por sus columnas.
3. Si es un dashboard de todos, elige de qué periodo es (no trae la fecha adentro).
4. El resumen queda en ese dispositivo al instante. **Publicar resumen** lo sube a `resumen.json`
   para verlo en los demás (1–2 min). La primera vez pide un token de GitHub
   (Fine-grained, solo el repo GuestyLIVE, *Contents: Read and write*), una vez por dispositivo.
5. **Recalcular** vuelve a calcular sin cargar nada (por ejemplo, para meter llamadas nuevas).

Los reportes se guardan en IndexedDB (`guestylive-cruce`), aparte de la lista del día. Se juntan sin
duplicar: CRM por reserva + nombre, tours y hosteo por folio.

## Reportes que entiende

| Reporte | Se reconoce por | Qué aporta |
|---|---|---|
| **CRM** (llegadas mensual/anual, in-house) | `NAME` + `ROOM` | Tus OPEN/WBD, motivos de no cierre, Q.PRE, INV de otros |
| **Dashboard R53** ("Tours vs Sales", tuyo) | `FOLIO NO` + `TOUR DATE` + `Q OUT` | Tus tours (firmas), Q/CT/NS, ventas, sala |
| **Hosteo** (tours de todo el hotel) | `FOLIO NO` + `LAST NAME` | Nombre del folio, fecha de invitación (DIR, días de anticipación), duración, resto del hotel |
| **Dashboard de todos** ("VC View") | `EMPLOYEE` + `BO` | Tú contra el equipo: ranking, ventas, volumen, regalos, cancelado |
| **Llamadas de GuestyLIVE** | se leen solas (mismo dispositivo) | Llamadas, contestadas, WBD por mes |

## Reglas acordadas con Fernando

**Quién es quién**
- Código en dashboards: **R53**. Firma en el CRM: **Fer**.

**Comentarios del CRM**
- `OPEN Fer` = hablaste con él e intentaste invitarlo y **no cerraste** → abordado sin cerrar.
- `WBD Fer` (también `WBD5 FER`, `WBD 14 FER`) = **le llamaste** y quedó en bajar. No es abordaje: va en "Llamadas".
  El CRM solo trae las que se anotaron (30 en 2026); el conteo real sale del registro de llamadas de GuestyLIVE.
- `OPEN Fer` **con INV** después:
  - si su tour está en tu R53 → lo cerraste tú después (cuenta como tu tour);
  - si su tour ya pasó y no está en tu R53 → **lo cerró otro**;
  - si su tour es hoy o después → **pendiente**.
- Para ligar un huésped a tu tour: misma fecha de tour y apellido (con el hosteo); sin hosteo, misma fecha y mismo resultado.

**Abordados y cierre**
- Abordados del mes = OPEN Fer (por mes de llegada) + tus tours (por mes de tour).
- Cierre = tours / abordados. Si el mes no tiene llegadas completas del CRM, abordados y cierre salen "—".

**Fecha del cruce**
- Tours de **hoy en adelante** son *pendientes*, aunque el CRM ya diga NS. No entran en asistencia ni Q/CT.

**Resultados (Q OUT / STATUS OUT)**
- **Q** = Q, QA, QB, QG… · **CT** = CT, CTG, CTP, CT6… · **NS** · otros con su código (ESC, QCT, NA, IO, NT).
- **DIR** = invitado el mismo día que entró a la presentación (ISSUED DATE = ARRIVAL DATE en el hosteo).

**Ventas (STATUS del R53)**
- Canceladas: **CA**, **CB**, **NU** (nula, no terminó de comprar), **C5** (cancelada en los 5 días de gracia).
- **PE** = pendiente. Todo lo demás (OK, PA, OF, DG, UP…) es venta.
- Comprobado: 2026 da 20 ventas por $598,136, igual que el dashboard oficial.

**Salas de ventas** (2 primeras letras de SALES ROOM)

| Código | Sala |
|---|---|
| DW | Dreams Natura |
| SM | Secrets Maroma |
| SF | Secrets Moxche |
| BE | Breathless Riviera |
| BR | Breathless |
| MJ | Dreams Jade |
| DI | Dreams Playa Mujeres |
| SV | Secrets The Vine |
| TC | Secrets Playa Blanca |

Una sala nueva sale con su código; se le pone nombre en `SALAS` dentro de `resumen.js`.

**Comparaciones**
- "Resto" del hotel = hosteo sin tus folios y solo en tu locación (**DR1**); las otras salas (DRS, DRW, DRI…) no cuentan.
- El dashboard anual R53 trae ventas de 2024–2025 sin sus tours: esos meses se dejan fuera de la tendencia.
- Ventas del hotel desde el CRM **no** se usan (dan más que el dashboard oficial); la comparación de ventas sale del dashboard de todos.

## Comprobaciones hechas

- Noviembre 2026: 12 tours = 6 Q · 4 CT · 2 NS, 2 DIR (KIEDINGER y BAI). Coincide con el dashboard de todos (R53).
- 2026: 242 tours, 47 NS, 40 CT, 20 ventas — iguales en el dashboard anual R53 y en el de todos.
- STEPHENS (OPEN FER + INV, folio que no es tuyo) → lo cerró otro. MEINHARDT (tour 1 dic) → pendiente.

## Pendiente / ideas

- Cuando se carguen reportes de un mes nuevo, comparar con un número que Fernando sepa de memoria.
- Si cambian las columnas de algún reporte, el cruce dice cuál no reconoció.
