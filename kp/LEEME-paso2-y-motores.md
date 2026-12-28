# Killer Pendiente · Google paso 2 y los motores del .exe y de Mac (12-dic-2026)

Dos cosas quedan cimentadas en `musicosmosonline/kp/`:

| Archivo | Para qué |
|---|---|
| `kp_cuenta.py` | KP del PC sincroniza la **cuenta propia** de Google (`cuentas/{uid}/…`) sin `firebase_clave.json` |
| `parche_cuenta_propia.py` | Le enseña eso a tu `kp_nube.py` (una sola vez, deja copia de seguridad) |
| `kp_sinapsis.py` | El botón «◈ Primera Sinapsis» (ya existía) |
| `instalador/` | El kit: `construir.bat`, `instalador.iss`, `requirements.txt`, `CONDICIONES.txt`, íconos y `.github/workflows/construir.yml` |

---

## 1 · Google, paso 2: que tu señora entre desde su computador

**Lo que pasa cuando funcione:** ella instala KP, toca «◈ Primera Sinapsis», elige su Gmail y reinicia KP.
KP crea su espacio propio en la nube. Los aspectos que cree en su PC suben a su cuenta, y los que cree en
kpweb (musicosmosonline.com/kpweb, «Continuar con Google» → «Cambiar de aspecto») bajan a su PC.
Nadie ve los datos de nadie: las reglas de Firestore solo dejan entrar al dueño de cada cuenta.

### 1a · Una vez, en Firebase (si no lo hiciste el 3-dic)
1. Authentication → Método de acceso → **Google** habilitado.
2. Authentication → Configuración → Dominios autorizados: `durirock.github.io`, `musicosmosonline.com`, `chamalnquimyst.com`.
3. Firestore → Reglas → pega completo `public/kpweb/firestore.rules` (de esta versión: trae también `kairos`, `kairos_recuerdos` y `suscriptores`) → **Publicar**.

### 1b · El cliente de escritorio de Google (si no lo hiciste)
4. console.cloud.google.com → proyecto `killer-pendiente-f16fd` → Google Auth Platform → Clientes → Crear cliente → **App de escritorio** → `KP PC` → Descargar JSON.
5. Renómbralo `google_escritorio.json`. Este archivo **sí** viaja dentro del instalador: es lo que deja que cualquier persona entre con su Google desde KP. Google no lo trata como secreto en apps de escritorio.

### 1c · En tu carpeta de KP
6. Copia ahí `kp_cuenta.py`, `kp_sinapsis.py` y `parche_cuenta_propia.py`.
7. En una consola, en esa carpeta: `python parche_cuenta_propia.py` → debe decir «◈ Listo».
   Si dice que tu `kp_nube.py` es distinto, mándamelo.
8. **Tu PC no cambia:** como tienes `firebase_clave.json`, KP sigue usando la nube de siempre.

### 1d · Probar como lo haría ella (sin tocar tus datos)
9. Crea una carpeta nueva, por ejemplo `C:\KP_prueba_cuenta`, y copia ahí KP con sus módulos, `kp_cuenta.py`,
   `kp_sinapsis.py`, el `kp_nube.py` ya parchado y `google_escritorio.json`. **Sin** `firebase_clave.json` ni tus `.json` de datos.
10. `python kp_sinapsis.py` → elige una cuenta de Google de prueba → «◈ Sinapsis: … · cuenta propia».
11. `python kp_cuenta.py probar` → «◈ Cuenta … · aspectos en la nube: (ninguno todavía)».
12. Abre KP en esa carpeta, crea un aspecto y una tarea. En unos 15 segundos, entra a kpweb con esa misma cuenta de Google: debe aparecer.
13. Al revés: crea otro aspecto en kpweb. Reinicia KP: aparece en la lista, **sin contraseña** (quedó vacía porque ya entraste con Google). Se le pone una desde Configuración.

**Lo que todavía no hace:** la Botica y el Banco de la cuenta propia en el PC; el panel de personajes tipo juego online;
el Hermilaño web. Los oyentes revisan cada 15 s (no es instantáneo como con la llave maestra).

---

## 2 · Los motores: el .exe y la app de Mac

Ojo: `instalador.iss` trae un `AppId` nuevo. Si guardaste el `instalador.iss` del kit de noviembre, **usa el tuyo**:
con el mismo AppId, Windows reconoce las versiones nuevas como actualización.

### 2a · Desde tu PC (Windows)
1. Carpeta nueva `C:\KP_construir`. Copia ahí todo lo de `kp/instalador/` + tu `kp840.py` (o el que uses; cámbialo
   en la primera línea `set KP=` de `construir.bat`) + tus módulos (`chat_manager.py`, `kp_relay_bridge.py`, `kp_nube.py`
   parchado, `kp_cuenta.py`, `kp_sinapsis.py`, `kp_link.py`, `kp_botica.py`, `kp_wild.py`, `registro_sombra.py`)
   + `logo.png`, `epico.png`, `gong.mp3`, `gong1.mp3` + `google_escritorio.json`.
2. Instala **Inno Setup 6** (jrsoftware.org/isdl.php).
3. Doble clic en `construir.bat`. Seis pasos; al final: `salida\KillerPendiente-Setup.exe`.
   El paso 5 se detiene si encuentra un archivo tuyo (`firebase_clave.json`, `users.json`, tareas, huevos…).

### 2b · Que GitHub construya Windows **y Mac** (no necesitas un Mac)
Como dijiste, por ahora queda **expuesto y libre**: un solo repositorio público con el código. Después se da de baja.
1. github.com/new → `killer-pendiente` → **Public** → Create.
2. Add file → Upload files → arrastra lo mismo de 2a (incluida la carpeta `.github`; en el Explorador: Vista → Mostrar → Elementos ocultos). **Nunca** tus datos ni `firebase_clave.json`.
3. Releases → Create a new release → tag `v8.40` → Publish. En Actions corre «Construir instaladores» (~15 min).
4. La Release queda con `KillerPendiente-Setup.exe` y `KillerPendiente-Mac.dmg`. La web de KP ya apunta a
   `github.com/durirock/killer-pendiente/releases/latest/download/…`.

**Mac:** es para chip Apple. Sin la cuenta de desarrollador de Apple, la primera vez se abre desde Configuración del Sistema → Privacidad y seguridad → Abrir igualmente.
Si un módulo tuyo importa `win32…` al arrancar, la app de Mac se cierra sola: Actions → la ejecución → el paso en rojo, y me mandas las últimas líneas.

**Para darlo de baja:** Settings del repositorio → Change visibility → Private (las descargas dejan de funcionar), o bórralo.
