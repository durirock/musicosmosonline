# Nutrir · lo que haces tú, una sola vez

Todo lo demás ya está hecho: la página, el Sol Verde, los mini soles de cada universo y el Puente. Mientras no hagas esto, el botón Nutrir lleva a Ko-fi y nada se rompe.

Tiempo total: alrededor de una hora.

## 1. Mercado Pago (15 min)
1. Abre tu cuenta en mercadopago.cl con tu RUT y conecta tu cuenta corriente BCI para retirar.
2. Entra a **Tus integraciones** (mercadopago.cl/developers/panel) → **Crear aplicación** → nombre «Nutrir», tipo «Pagos online», con suscripciones.
3. En **Credenciales de producción**, copia el **Access Token** (empieza con `APP_USR-`). No lo pegues en ningún chat.

## 2. El Puente Nutrir en Google (20 min)
1. Abre **script.new** con tu cuenta de Google (la misma de Firebase). Nombre del proyecto: «Puente Nutrir».
2. Borra lo que trae y pega todo `Codigo.gs`.
3. **Configuración del proyecto** (engranaje) → marca «Mostrar el archivo de manifiesto». Abre `appsscript.json` y reemplázalo por el de esta carpeta.
4. En la misma Configuración → **Propiedades del script** → agrega `MP_TOKEN` con el Access Token.
5. Arriba, elige la función **instalar** → **Ejecutar** → acepta los permisos. El registro te muestra el enlace de la planilla «Nutrir · cuentas claras».
6. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: **yo**. Quién tiene acceso: **cualquier persona**. Copia la URL que termina en `/exec`.
7. Pega esa URL en `public/nutrir/config.js`, en `puente: ''` (o pásamela y lo dejo yo).

## 3. Reglas de Firestore (2 min)
Consola de Firebase → Firestore → Reglas → pega `public/kpweb/firestore.rules` → Publicar. Las reglas nuevas solo permiten leer las luces y las cuentas; nadie puede escribir desde la web.

## 4. Ko-fi para el extranjero (10 min)
1. Crea ko-fi.com/chamalnquimyst y conéctalo a tu PayPal.
2. Ko-fi → Settings → More → **API** → Webhook URL: la misma URL `/exec` del paso 2.6. Copia el **Verification Token**.
3. En el Puente, Propiedades del script → agrega `KOFI_TOKEN` con ese token.
   (Opcional: `USD_CLP` con el valor del dólar; si no, usa 950.)

## 5. Probar sin pagar (2 min)
En el Puente ejecuta **probarSinPagar**. Abre la página Nutrir: aparece «luz de prueba» orbitando. Luego ejecuta **borrarPrueba**.

## 6. Cuando tengas los datos
- **Meta del cerco de Puelo**: en la planilla, pestaña «objetivos», columna «meta (pesos)». Ahí también cambias el texto o la foto (URL). Se sube solo en 10 minutos.
- **Un gasto** (ej. compraste postes): una fila en la pestaña «gastos». Aparece solo en «cuentas claras».
- **Bandcamp**: pásame el enlace y lo dejo en `config.js`.

## Qué pasa con cada pago (para que lo sepas, no para que hagas nada)
- Una vez: Mercado Pago cobra → el Puente lo ve en menos de un minuto → nace la luz con el nombre elegido, crece el Sol Verde y el mini sol de ese universo, y queda en cuentas claras.
- Cada mes: Mercado Pago cobra solo y avisa a la persona antes; cada cobro hace crecer su luz. Si cancela, su luz queda quieta en el tiempo.
- Del aporte a un universo, el 10 % se marca para el fondo Pulmón Verde. Lo nutrido para un objetivo va completo a él.
- Impuestos: lo que entra a tu nombre se boletea (pregúntale al contador si mensual por plataforma). Cuando exista la fundación, los objetivos pasan a su cuenta.
