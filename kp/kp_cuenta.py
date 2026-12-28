# ================================================================
# kp_cuenta.py — ◈ Primera Sinapsis, etapa 2 en KP del PC
# ================================================================
# KP del PC sincroniza con la CUENTA PROPIA de Google (cuentas/{uid}/…),
# sin firebase_clave.json. Es lo que permite que otra persona (por ejemplo tu
# señora, en su computador) instale KP, entre con su Google y tenga su propio
# espacio: sus aspectos, sus tareas, sus Pv, iguales en su PC y en kpweb.
#
#   PC de cualquier persona ── Google ──► cuentas/{uid}/aspectos, tareas, chat…
#                                          (lo mismo que ve kpweb con esa cuenta)
#
# Cómo se usa (no hay que tocar KP):
#   1. Junto a KP: kp_sinapsis.py, kp_cuenta.py, google_escritorio.json y este kp_nube.py.
#   2. En KP: Configuración › ◈ Primera Sinapsis › Continuar con Google
#      (o en una consola: python kp_sinapsis.py).
#   3. Reinicia KP. Si NO hay firebase_clave.json en la carpeta, kp_nube usa la
#      cuenta propia. Si la hay (tu PC de administrador), sigue todo como antes.
#
#   python kp_cuenta.py probar      muestra qué aspectos tiene esta cuenta en la nube
#
# Solo librería estándar: habla con Firestore por su API REST, con el token de
# la sesión de Google (sinapsis.json). Imita lo justo del cliente de
# firebase-admin que usa kp_nube.py: collection / document / collection_group /
# on_snapshot / batch / set / delete / commit. Los «oyentes» revisan cada 15 s.
# ================================================================

import datetime
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

API_KEY = "AIzaSyCryyIRkWlA_KDzBKV_LNclVlKv3bS-uiE"     # pública (la misma de kpweb/config.js)
PROYECTO = "killer-pendiente-f16fd"
RAIZ_DB = f"projects/{PROYECTO}/databases/(default)"
URL_DOCS = f"https://firestore.googleapis.com/v1/{RAIZ_DB}/documents"
INTERVALO = 15


# ── valores de Firestore ⇄ Python ─────────────────────────────────────
def _a_valor(v):
    if v is None:
        return {"nullValue": None}
    if isinstance(v, bool):
        return {"booleanValue": v}
    if isinstance(v, int):
        return {"integerValue": str(v)}
    if isinstance(v, float):
        return {"doubleValue": v}
    if isinstance(v, str):
        return {"stringValue": v}
    if isinstance(v, (list, tuple)):
        return {"arrayValue": {"values": [_a_valor(x) for x in v]}}
    if isinstance(v, dict):
        return {"mapValue": {"fields": {str(k): _a_valor(x) for k, x in v.items()}}}
    if isinstance(v, datetime.datetime):
        return {"timestampValue": v.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")}
    return {"stringValue": str(v)}


def _de_valor(v):
    if "nullValue" in v:
        return None
    if "booleanValue" in v:
        return v["booleanValue"]
    if "integerValue" in v:
        return int(v["integerValue"])
    if "doubleValue" in v:
        return float(v["doubleValue"])
    if "stringValue" in v:
        return v["stringValue"]
    if "timestampValue" in v:
        return v["timestampValue"]
    if "arrayValue" in v:
        return [_de_valor(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v:
        return {k: _de_valor(x) for k, x in v["mapValue"].get("fields", {}).items()}
    if "referenceValue" in v:
        return v["referenceValue"]
    if "geoPointValue" in v:
        return v["geoPointValue"]
    return None


def _campos(d):
    return {str(k): _a_valor(x) for k, x in d.items()}


def _ruta_campo(k):
    k = str(k)
    if k and (k[0].isalpha() or k[0] == "_") and all(c.isalnum() and c.isascii() or c == "_" for c in k):
        return k
    return "`" + k.replace("\\", "\\\\").replace("`", "\\`") + "`"


def _hora(s):
    try:
        return datetime.datetime.strptime(s[:26].rstrip("Z") + ("" if "." in s[:26] else ".0"), "%Y-%m-%dT%H:%M:%S.%f").replace(tzinfo=datetime.timezone.utc)
    except Exception:
        return datetime.datetime.now(datetime.timezone.utc)


# ── la sesión de Google (la deja kp_sinapsis.py en sinapsis.json) ─────
class _Token:
    def __init__(self, ruta):
        self.ruta = ruta
        with open(self.ruta, encoding="utf-8") as f:
            self.sesion = json.load(f)
        self._id, self._vence, self._lock = None, 0, threading.Lock()

    @property
    def uid(self):
        return self.sesion["uid"]

    def __call__(self):
        with self._lock:
            if self._id and time.time() < self._vence - 120:
                return self._id
            datos = urllib.parse.urlencode({"grant_type": "refresh_token", "refresh_token": self.sesion["refresh_token"]}).encode()
            r = urllib.request.Request(f"https://securetoken.googleapis.com/v1/token?key={API_KEY}", data=datos,
                                       headers={"Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(r, timeout=20) as resp:
                j = json.loads(resp.read().decode())
            self._id, self._vence = j["id_token"], time.time() + int(j.get("expires_in", 3600))
            if j.get("refresh_token") and j["refresh_token"] != self.sesion.get("refresh_token"):
                self.sesion["refresh_token"] = j["refresh_token"]
                with open(self.ruta, "w", encoding="utf-8") as f:
                    json.dump(self.sesion, f, ensure_ascii=False)
            return self._id


class _Cliente:
    def __init__(self, token):
        self.token = token
        self.raiz = f"cuentas/{token.uid}"

    def _pedir(self, metodo, url, cuerpo=None):
        r = urllib.request.Request(url, method=metodo, data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
                                   headers={"Authorization": "Bearer " + self.token(), "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=30) as resp:
                t = resp.read().decode()
                return json.loads(t) if t else {}
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            raise RuntimeError(f"Firestore {e.code}: {e.read().decode()[:300]}")

    # interfaz parecida a firebase_admin.firestore.Client
    def collection(self, nombre):
        return _Coleccion(self, f"{self.raiz}/{nombre}")

    def collection_group(self, nombre):
        return _Grupo(self, nombre)

    def batch(self):
        return _Lote(self)

    def listar(self, ruta):
        docs, token = [], None
        while True:
            q = {"pageSize": 300}
            if token:
                q["pageToken"] = token
            j = self._pedir("GET", f"{URL_DOCS}/{ruta}?" + urllib.parse.urlencode(q)) or {}
            docs += j.get("documents", [])
            token = j.get("nextPageToken")
            if not token:
                return docs


class _Doc:
    def __init__(self, cli, ruta):
        self.cli, self.ruta = cli, ruta
        self.id = ruta.rsplit("/", 1)[-1]

    @property
    def parent(self):
        return _Coleccion(self.cli, self.ruta.rsplit("/", 1)[0])

    def collection(self, nombre):
        return _Coleccion(self.cli, f"{self.ruta}/{nombre}")

    def get(self):
        j = self.cli._pedir("GET", f"{URL_DOCS}/{self.ruta}")
        return _Instantanea(self.cli, j) if j else None

    def set(self, datos, merge=False):
        _Lote(self.cli).set(self, datos, merge=merge).commit()

    def delete(self):
        _Lote(self.cli).delete(self).commit()


class _Coleccion:
    def __init__(self, cli, ruta):
        self.cli, self.ruta = cli, ruta
        self.id = ruta.rsplit("/", 1)[-1]

    @property
    def parent(self):
        partes = self.ruta.rsplit("/", 1)
        return _Doc(self.cli, partes[0]) if "/" in partes[0] else None

    def document(self, doc_id):
        return _Doc(self.cli, f"{self.ruta}/{doc_id}")

    def stream(self):
        return [_Instantanea(self.cli, d) for d in self.cli.listar(self.ruta)]

    def limit(self, _n):
        return self

    def on_snapshot(self, fn):
        return _Oyente(self.cli, lambda: self.cli.listar(self.ruta), fn)


class _Grupo:
    """collection_group dentro de la cuenta: cuentas/{uid}/aspectos/*/tareas."""
    def __init__(self, cli, nombre):
        self.cli, self.nombre = cli, nombre

    def _todos(self):
        docs = []
        for a in self.cli.listar(f"{self.cli.raiz}/aspectos"):
            ruta = a["name"].split("/documents/", 1)[1]
            docs += self.cli.listar(f"{ruta}/{self.nombre}")
        return docs

    def on_snapshot(self, fn):
        return _Oyente(self.cli, self._todos, fn)


class _Instantanea:
    def __init__(self, cli, j):
        self.reference = _Doc(cli, j["name"].split("/documents/", 1)[1])
        self.id = self.reference.id
        self._datos = {k: _de_valor(v) for k, v in j.get("fields", {}).items()}
        self.update_time = _hora(j.get("updateTime", ""))
        self.exists = True

    def to_dict(self):
        return dict(self._datos)


class _Tipo:
    def __init__(self, nombre):
        self.name = nombre


class _Cambio:
    def __init__(self, tipo, doc):
        self.type, self.document = _Tipo(tipo), doc


class _Oyente:
    """Revisa cada INTERVALO segundos y avisa ADDED / MODIFIED / REMOVED, como on_snapshot."""
    def __init__(self, cli, listar, fn):
        self.cli, self.listar, self.fn, self.vivo = cli, listar, fn, True
        self.vistos = {}
        threading.Thread(target=self._bucle, daemon=True, name="kp_cuenta").start()

    def _bucle(self):
        while self.vivo:
            try:
                ahora, cambios = {}, []
                for j in self.listar():
                    nombre, hora = j["name"], j.get("updateTime", "")
                    ahora[nombre] = hora
                    if self.vistos.get(nombre) != hora:
                        cambios.append(_Cambio("ADDED" if nombre not in self.vistos else "MODIFIED", _Instantanea(self.cli, j)))
                for nombre in set(self.vistos) - set(ahora):
                    cambios.append(_Cambio("REMOVED", _Instantanea(self.cli, {"name": nombre})))
                self.vistos = ahora
                self.fn([], cambios, None)        # la primera vuelta siempre avisa (aunque esté vacía)
            except Exception as e:
                print(f"[CUENTA] {e}")
            time.sleep(INTERVALO)

    def unsubscribe(self):
        self.vivo = False


class _Resultado:
    def __init__(self, hora):
        self.update_time = _hora(hora) if hora else None


class _Lote:
    def __init__(self, cli):
        self.cli, self.escrituras = cli, []

    def set(self, ref, datos, merge=False):
        w = {"update": {"name": f"{RAIZ_DB}/documents/{ref.ruta}", "fields": _campos(datos)}}
        if merge:
            w["updateMask"] = {"fieldPaths": [_ruta_campo(k) for k in datos]}
        self.escrituras.append(w)
        return self

    def delete(self, ref):
        self.escrituras.append({"delete": f"{RAIZ_DB}/documents/{ref.ruta}"})
        return self

    def commit(self):
        res = []
        for i in range(0, len(self.escrituras), 400):
            j = self.cli._pedir("POST", f"https://firestore.googleapis.com/v1/{RAIZ_DB}/documents:commit",
                                {"writes": self.escrituras[i:i + 400]}) or {}
            res += [_Resultado(w.get("updateTime")) for w in j.get("writeResults", [])]
        self.escrituras = []
        return res


_CLIENTE = [None]


def cliente(base_dir):
    """→ cliente de la cuenta propia, o None si este PC no entró con Google
    o si entró con una cuenta ligada a un aspecto (esa usa la nube de siempre)."""
    ruta = os.path.join(base_dir, "sinapsis.json")
    if not os.path.exists(ruta):
        try:                                  # en Mac los datos y el programa viven en carpetas distintas
            import kp_sinapsis
            ruta = kp_sinapsis.SESION
        except Exception:
            pass
    if not os.path.exists(ruta):
        return None
    t = _Token(ruta)
    if t.sesion.get("aspecto"):
        return None
    t()                                   # valida la sesión ahora: si falló, mejor saberlo al arrancar
    _CLIENTE[0] = _Cliente(t)
    return _CLIENTE[0]


def asegurar_usuarios(app, remotos):
    """Aspectos que existen en la nube de esta cuenta pero no en este PC → se crean aquí.
    Entran sin contraseña (vacía): la persona ya se identificó con Google al abrir KP.
    Puede ponerle una desde Configuración."""
    um = getattr(app, "user_manager", None)
    if um is None:
        return []
    nuevos = []
    for nombre, d in remotos.items():
        if not nombre or nombre == "Dios" or nombre in um.users:
            continue
        um.users[nombre] = {"password": um.hash_password(""), "color": d.get("color", "#7fd8ff"),
                            "security_question": "¿Con qué cuenta entraste?", "security_answer": um.hash_password("google"),
                            "pv_canjeados": 0, "descripcion": d.get("descripcion", ""), "cuenta_google": True}
        nuevos.append(nombre)
    if nuevos:
        um.save_users()
        print(f"[CUENTA] aspectos traídos de la nube: {', '.join(nuevos)}")
    return nuevos


if __name__ == "__main__":
    base = os.path.dirname(os.path.abspath(sys.argv[0]))
    if sys.argv[1:] == ["probar"]:
        try:
            c = cliente(base)
            if not c:
                print("Este PC no tiene cuenta propia: entra con python kp_sinapsis.py (o la cuenta está ligada a un aspecto).")
                sys.exit(1)
            asp = [d.id for d in c.collection("aspectos").stream()]
            print(f"◈ Cuenta {c.token.sesion.get('correo')} · aspectos en la nube: {', '.join(asp) or '(ninguno todavía)'}")
        except Exception as e:
            print(f"[CUENTA] {e}")
            sys.exit(1)
    else:
        print("Uso: python kp_cuenta.py probar")
