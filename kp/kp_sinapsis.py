# ================================================================
# kp_sinapsis.py — ◈ Primera Sinapsis: KP del PC entra con Google
# ================================================================
# Solo librería estándar. Junto a KP debe estar google_escritorio.json
# (el cliente OAuth "App de escritorio" descargado de Google Cloud).
#
#   python kp_sinapsis.py                          entrar con Google
#   python kp_sinapsis.py estado                   quién está conectado
#   python kp_sinapsis.py salir                    desconectar este PC
#   python kp_sinapsis.py vigente                  ¿la sesión de Google sigue viva?
#   python kp_sinapsis.py ligar <correo> <Aspecto> (solo admin, usa firebase_clave.json)
#
# Esta etapa da IDENTIDAD. La sincronización sigue igual (kp_nube.py).
# sinapsis.json guarda tu sesión: no lo compartas ni lo subas.
# ================================================================

import base64
import hashlib
import json
import os
import secrets
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer

API_KEY = "AIzaSyCryyIRkWlA_KDzBKV_LNclVlKv3bS-uiE"     # pública (la misma de config.js)
PROYECTO = "killer-pendiente-f16fd"
BASE = os.path.dirname(os.path.abspath(sys.argv[0]))
CLIENTE = os.path.join(BASE, "google_escritorio.json")
SESION = os.path.join(BASE, "sinapsis.json")


def _pedir(url, datos, cabeceras=None, metodo="POST"):
    req = urllib.request.Request(url, data=datos, headers=cabeceras or {}, method=metodo)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{e.code}: {e.read().decode(errors='replace')[:300]}")


def _claims(token):
    cuerpo = token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(cuerpo + "=" * (-len(cuerpo) % 4)))


def _codigo_de_google(cliente_id, abrir, espera=180):
    """Abre el navegador y recibe la respuesta en 127.0.0.1 (OAuth de escritorio con PKCE)."""
    verificador = secrets.token_urlsafe(64)
    reto = base64.urlsafe_b64encode(hashlib.sha256(verificador.encode()).digest()).decode().rstrip("=")
    estado = secrets.token_urlsafe(16)
    caja = {}

    class Receptor(BaseHTTPRequestHandler):
        def do_GET(self):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(self.path).query))
            if q.get("state") != estado:
                self.send_response(404)
                self.end_headers()
                return
            caja.update(q)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write("<body style='background:#05080d;color:#5eead4;font:22px sans-serif;"
                             "text-align:center;padding-top:30vh'>◈ Puedes volver a KP</body>".encode())

        def log_message(self, *a):
            pass

    servidor = HTTPServer(("127.0.0.1", 0), Receptor)
    servidor.timeout = 1
    vuelta = f"http://127.0.0.1:{servidor.server_port}"
    abrir("https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": cliente_id, "redirect_uri": vuelta, "response_type": "code",
        "scope": "openid email profile", "state": estado, "prompt": "select_account",
        "code_challenge": reto, "code_challenge_method": "S256"}))
    fin = time.time() + espera
    try:
        while not caja and time.time() < fin:
            servidor.handle_request()
    finally:
        servidor.server_close()
    if "code" not in caja:
        raise RuntimeError(caja.get("error") or "No llegó respuesta de Google")
    return caja["code"], verificador, vuelta


def entrar(abrir=webbrowser.open):
    if not os.path.exists(CLIENTE):
        raise RuntimeError("Falta google_escritorio.json junto a KP")
    with open(CLIENTE, encoding="utf-8") as f:
        c = json.load(f)["installed"]
    codigo, verificador, vuelta = _codigo_de_google(c["client_id"], abrir)
    g = _pedir("https://oauth2.googleapis.com/token", urllib.parse.urlencode({
        "client_id": c["client_id"], "client_secret": c["client_secret"], "code": codigo,
        "code_verifier": verificador, "redirect_uri": vuelta, "grant_type": "authorization_code"}).encode(),
        {"Content-Type": "application/x-www-form-urlencoded"})
    u = _pedir(f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key={API_KEY}", json.dumps({
        "postBody": urllib.parse.urlencode({"id_token": g["id_token"], "providerId": "google.com"}),
        "requestUri": "http://localhost", "returnSecureToken": True}).encode(),
        {"Content-Type": "application/json"})
    if u.get("needConfirmation") or "idToken" not in u:
        raise RuntimeError("Ese correo ya existe con otro método de entrada")
    sesion = {"uid": u["localId"], "correo": u["email"], "nombre": u.get("displayName", ""),
              "aspecto": _claims(u["idToken"]).get("aspecto"), "refresh_token": u["refreshToken"]}
    with open(SESION, "w", encoding="utf-8") as f:
        json.dump(sesion, f, ensure_ascii=False)
    _registrar_cuenta(sesion, u["idToken"])
    return sesion


def _registrar_cuenta(s, token):
    """Ficha propia en cuentas/{uid}. Si las reglas aún no se publicaron, no detiene la entrada."""
    campos = {"correo": {"stringValue": s["correo"]}, "nombre": {"stringValue": s["nombre"][:80]},
              "visto": {"timestampValue": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}}
    try:
        _pedir(f"https://firestore.googleapis.com/v1/projects/{PROYECTO}/databases/(default)/documents/cuentas/{s['uid']}",
               json.dumps({"fields": campos}).encode(),
               {"Content-Type": "application/json", "Authorization": "Bearer " + token}, "PATCH")
    except Exception as e:
        print(f"[SINAPSIS] ficha no registrada: {e}")


def sesion():
    try:
        with open(SESION, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def salir():
    if os.path.exists(SESION):
        os.remove(SESION)


def vigente(espera=6):
    """¿La sesión de Google de este PC sigue viva? True · False (Google la revocó/venció) · None (sin internet)."""
    s = sesion()
    if not s or not s.get("refresh_token"):
        return False
    try:
        r = _pedir(f"https://securetoken.googleapis.com/v1/token?key={API_KEY}",
                   urllib.parse.urlencode({"grant_type": "refresh_token", "refresh_token": s["refresh_token"]}).encode(),
                   {"Content-Type": "application/x-www-form-urlencoded"})
        return bool(r.get("id_token"))
    except RuntimeError as e:                      # 400: token revocado, cuenta borrada o deshabilitada
        return False if str(e).startswith(("400", "401", "403")) else None
    except Exception:                              # sin red o Google no responde: se entra con la sesión guardada
        return None


def recordar_aspecto(aspecto):
    """El último aspecto con que se entró desde este PC: el login de KP lo pone primero."""
    s = sesion()
    if not s:
        return
    s["ultimo_aspecto"] = aspecto
    with open(SESION, "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False)


def ventana(root):
    """Ventana para KP (Tk): kp_sinapsis.ventana(self.root)"""
    import tkinter as tk
    v = tk.Toplevel(root)
    v.title("Primera Sinapsis")
    v.configure(bg="#05080d", padx=34, pady=24)
    v.resizable(False, False)
    tk.Label(v, text="◈ Primera Sinapsis", bg="#05080d", fg="#5eead4", font=("Segoe UI", 16)).pack()
    quien = tk.Label(v, bg="#05080d", fg="#cfe9e4", font=("Segoe UI", 10), wraplength=300)
    quien.pack(pady=12)

    def pintar(aviso=None):
        s = sesion()
        if not v.winfo_exists():
            return
        quien.config(text=aviso or (f"{s['correo']}\n◆ {s['aspecto']}" if s and s.get("aspecto")
                                    else f"{s['correo']}\n◇ cuenta propia · este PC aún no la sincroniza" if s else "◇ sin contacto"))
        boton.config(state="normal", text="Desconectar" if s else "Continuar con Google")

    def tocar():
        if sesion():
            salir()
            return pintar()
        boton.config(state="disabled")
        quien.config(text="Elige tu cuenta en el navegador…")
        caja = {}

        def hilo():
            try:
                entrar()
            except Exception as e:
                caja["error"] = str(e)

        t = threading.Thread(target=hilo, daemon=True)
        t.start()

        def esperar():                      # Tk solo se toca desde su propio hilo
            if t.is_alive():
                root.after(300, esperar)
            else:
                pintar(caja.get("error"))
        esperar()

    boton = tk.Button(v, command=tocar, bg="#5eead4", fg="#04110a", relief="flat", padx=18, pady=6)
    boton.pack()
    pintar()
    return v


def ligar(correo, aspecto):
    import firebase_admin
    from firebase_admin import auth, credentials, firestore
    if not firebase_admin._apps:
        firebase_admin.initialize_app(credentials.Certificate(os.path.join(BASE, "firebase_clave.json")))
    if not firestore.client().collection("aspectos").document(aspecto).get().exists:
        raise RuntimeError(f"No existe el aspecto «{aspecto}» en la nube (revisa mayúsculas)")
    u = auth.get_user_by_email(correo)       # la persona debe haber entrado al menos una vez
    auth.set_custom_user_claims(u.uid, {**(u.custom_claims or {}), "aspecto": aspecto})
    print(f"◆ {correo} germinó como «{aspecto}». Que toque «Revisar» o vuelva a entrar.")


if __name__ == "__main__":
    a = sys.argv[1:]
    try:
        if not a:
            s = entrar()
            print(f"◈ Sinapsis: {s['correo']} · {s['aspecto'] or 'cuenta propia'}")
        elif a == ["estado"]:
            s = sesion()
            print(f"{s['correo']} · {s['aspecto'] or 'cuenta propia'}" if s else "Sin contacto")
        elif a == ["vigente"]:
            print({True: "◈ Sesión viva", False: "◇ Sesión vencida: vuelve a entrar", None: "Sin internet (se usa la guardada)"}[vigente()])
        elif a == ["salir"]:
            salir()
            print("Desconectado")
        elif len(a) == 3 and a[0] == "ligar":
            ligar(a[1], a[2])
        else:
            print("Uso: python kp_sinapsis.py [estado | salir | ligar <correo> <Aspecto>]")
    except Exception as e:
        print(f"[SINAPSIS] {e}")
        sys.exit(1)
