# CuentaClara · Parte B (Unidad 4)

> **APK para instalar en Android:** `apk/app-debug.apk`. Es un APK firmado con la clave de depuración, generado automáticamente desde este mismo código por GitHub Actions (workflow «Generar APK de depuracion», pestaña Actions). Para probarlo en un teléfono: descargar el archivo, abrirlo y permitir la instalación de orígenes desconocidos. El APK sin firmar (`apk/CuentaClara-release-unsigned.apk`) se conserva como evidencia del build de release.

Taller de Dispositivos Móviles · UNIACC · Alumno: Raúl Torres · Docente: José Luis Pino Cofre

CuentaClara ayuda a un grupo (casa, viaje, pichanga) a llevar los gastos compartidos y saber quién le debe a quién, sin registrarse. Esta entrega es la **Parte B de la Unidad 4**: parte del trabajo de la Parte A, completa el 50 % restante del contenido, agrega dos componentes nuevos y deja lista la plataforma Android para generar el **APK sin firmar** (carpeta `apk/`). Tecnología: Ionic 8 + Angular 20 + Capacitor 7.

## Contenido de la aplicación

| Pantalla | Qué hace | Parte |
|---|---|---|
| Bienvenida | Entrada sin registro. | A |
| Crear o unirse | Crea un grupo (valida nombre; quita integrantes repetidos), se une con un **código de invitación** o carga datos de ejemplo. | A + **B** (unirse) |
| Inicio | Saldo neto y saldo por integrante calculados desde los movimientos; selector de grupos (hoja inferior); campana con **contador de avisos**; saldos que se pueden **ocultar**. | A + **B** |
| Nuevo gasto | Monto, descripción, quién pagó y entre quiénes se reparte (con validación); **foto opcional del comprobante**. | A + **B** (foto) |
| Historial | Filtro Todos / Gastos / Pagos; el gasto se **elimina deslizándolo** (con confirmación); muestra el estado de cada pago. | A + **B** |
| Saldar deuda | Calcula las **transferencias mínimas** para dejar todo en cero y permite «Marcar como pagado». | **B** |
| Avisos | El receptor **confirma o rechaza** un pago; solo los confirmados cambian los saldos. | **B** |
| Perfil | **Vinculación opcional** de correo, **ajustes de privacidad** y **código de invitación** del grupo. | **B** |

Los datos se guardan en el almacenamiento local del dispositivo, así que la aplicación funciona **sin conexión** y conserva todo al cerrarse.

### Componentes de Ionic nuevos en esta parte

1. **`ion-toggle`** (Perfil): activa «Ocultar montos en Inicio» y «Avisarme de pagos por confirmar»; ambos ajustes cambian de inmediato el comportamiento de Inicio.
2. **`ion-item-sliding` / `ion-item-options` + `ion-alert`** (Historial): al deslizar un gasto aparece la opción de eliminar, que pide confirmación con un `ion-alert` antes de recalcular los saldos.

(En la Parte A se usaron `ion-segment`, `ion-select`, `ion-checkbox` y `ion-toast`.)

### Retroalimentación incorporada

El docente pidió en la Unidad 1 tres cambios que ahora funcionan de verdad (no solo en la navegación): **selector de grupos** (lista y cambia de grupo), **confirmación del receptor** (un pago marcado queda «esperando confirmación» hasta que el receptor lo confirme en Avisos) y **vinculación voluntaria** de la cuenta (Perfil).

## Requisitos

- Node.js 20.19 o superior (probado con 22) y npm.
- Solo para generar el APK: JDK 21 y Android Studio con el SDK de Android 35 (Android Studio instala ambos).

## Instalación y ejecución

```bash
npm install
npm start          # abre http://localhost:4200
```

Para verla como en un teléfono: herramientas del navegador (F12) → vista de dispositivo móvil.

```bash
npm run build      # genera dist/cuentaclara/browser
npm test           # 10 pruebas unitarias del cálculo de saldos, pagos y códigos (requiere Google Chrome)
```

### Cómo probarla rápido

1. En «Crear o unirse» pulsar **Probar con datos de ejemplo** (saldo del usuario: $6.075 a favor).
2. **Inicio → Saldar deudas → Marcar como pagado** en una transferencia: aparece el contador en la campana.
3. Abrir **Avisos** y pulsar **Confirmar**: el pago pasa al historial y los saldos se actualizan.
4. **Nuevo**: guardar vacío (validaciones) y luego con monto, descripción y una foto. En **Historial** deslizar el gasto para eliminarlo.
5. **Perfil**: vincular un correo, activar «Ocultar montos», generar el código de invitación y usarlo en «Crear o unirse → Unirme».

## Generar el APK (sin firmar)

La plataforma Android ya está agregada en `android/` (id `cl.uniacc.cuentaclara`). Desde la raíz del proyecto:

```bash
npm install
npm run build:android        # compila la web y la copia al proyecto Android
cd android
./gradlew assembleRelease    # en Windows: gradlew.bat assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Se copia a `apk/CuentaClara-release-unsigned.apk`, que es el archivo incluido en este repositorio. (El `.gitignore` de la carpeta `android/` ignora los `*.apk`; por eso el APK se guarda en la carpeta `apk/` de la raíz.)

Alternativa desde Android Studio: abrir la carpeta `android/` y usar *Build → Generate Signed Bundle / APK → APK → release*. Un APK sin firmar no se puede instalar directamente en un teléfono; para probarlo en un equipo se firma con la clave de depuración (`./gradlew assembleDebug`) o se usa un emulador.

## Estructura

```
src/app/
  app.ts, app.config.ts, app.routes.ts   raíz, proveedores de Ionic y rutas (con guarda: sin grupo se pide crear uno)
  models/modelos.ts                       Grupo, Miembro, Movimiento, Transferencia y Perfil
  services/cuentas.service.ts             estado (señales), saldos, sugerencias, pagos, códigos y almacenamiento local
  services/cuentas.service.spec.ts        pruebas unitarias
  pipes-clp.ts                            formato de pesos chilenos ($48.500)
  pages/                                  una carpeta por pantalla
  components/selector-grupos/             hoja inferior del selector de grupos
android/                                  proyecto Android generado por Capacitor
apk/                                      APK sin firmar
capturas/                                 capturas de pantalla
```

## Cómo se enfrentó el desarrollo

1. Se partió de la Parte A (estado con señales de Angular y saldos calculados siempre desde los movimientos) y se agregaron los movimientos de tipo «pago» con un estado (`pendiente`, `confirmado`, `rechazado`).
2. Los saldos oficiales cuentan solo pagos confirmados; las **sugerencias** usan además los pendientes, para no proponer dos veces una transferencia ya marcada.
3. Cada funcionalidad nueva se escribió con su prueba unitaria y se verificó en el navegador con vista móvil, recorriendo el flujo completo.
4. Al final se agregó la plataforma Android con Capacitor y se documentó la generación del APK.

## Problemas enfrentados y cómo se resolvieron

1. **Gastos que no se dividen exacto** ($1.000 entre 3): los saldos dejaban de sumar cero. Se reparte la parte entera y el resto de a $1 a los primeros; una prueba comprueba que los saldos suman 0.
2. **Unirse con código sin servidor**: no hay backend, así que el código de invitación (`CC1-…`) lleva codificados el nombre del grupo y de los integrantes; al usarlo se crea el grupo en el otro teléfono (sin los gastos). Se validan códigos mal formados.
3. **Confirmación del receptor en un solo dispositivo**: como no hay cuentas ni servidor, el mismo dispositivo hace de pagador y de receptor para poder probar el flujo; se explica en la pantalla de Avisos.
4. **Fotos y almacenamiento local**: una foto de cámara pesa varios MB y el almacenamiento local tiene un límite de unos 5 MB. La foto se reduce a 480 px y JPEG al 70 % antes de guardarla.
5. **`*.apk` ignorado por Git**: el `.gitignore` que genera Capacitor en `android/` ignora los APK; el APK se guarda en la carpeta `apk/` de la raíz.
6. **Aviso de tamaño de paquete** (3,65 kB sobre el límite de 1 MB por defecto): se subió el límite a 1,5 MB (aviso) y 2 MB (error), razonable para una aplicación Ionic.
7. **Selector de pruebas**: en las pruebas automáticas el botón del segmento interceptaba el clic sobre su texto; se hace clic en `ion-segment-button`.
8. Problemas de la Unidad 3 que siguen vigentes: la plantilla `ionic start` no se pudo descargar (se agregó Ionic a un proyecto de Angular CLI), Angular CLI debe ser compatible con la versión de Node (Angular 20 con Node 22) y los íconos se registran con `addIcons`.
