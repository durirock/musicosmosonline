# ═══════════════════════════════════════════════════════════════════════
# PARCHE KP · Primera Sinapsis, etapa 2: KP del PC sincroniza la cuenta propia
# ─────────────────────────────────────────────────────────────────────────
# Corre esto UNA vez en la carpeta de KP (donde está kp_nube.py):
#
#     python parche_cuenta_propia.py
#
# Deja una copia kp_nube.py.antes-de-cuenta y cambia dos cosas en kp_nube.py:
#   1. _conectar(): si NO hay firebase_clave.json pero este PC entró con Google
#      (sinapsis.json) con una cuenta propia, usa kp_cuenta.py → cuentas/{uid}/…
#      Con firebase_clave.json (tu PC de administrador) todo sigue igual.
#   2. sincronizar(): con cuenta propia, los aspectos que existen en la nube y
#      no en este PC se crean aquí (así un PC nuevo recibe los aspectos creados
#      en kpweb, y los que se creen en este PC suben a la nube).
# Es idempotente: si ya está aplicado, no hace nada.
# ═══════════════════════════════════════════════════════════════════════
import os
import shutil
import sys

BASE = os.path.dirname(os.path.abspath(sys.argv[0]))
RUTA = os.path.join(BASE, "kp_nube.py")

VIEJO_CONECTAR = '''def _conectar(base_dir):
    if firebase_admin is None:
        return None, "Falta instalar: pip install firebase-admin"
    ruta = os.path.join(base_dir, ARCHIVO_CLAVE)
    if not os.path.exists(ruta) and not os.environ.get("FIRESTORE_EMULATOR_HOST"):
        return None, f"No está {ARCHIVO_CLAVE} junto a KP"
'''
NUEVO_CONECTAR = '''def _conectar(base_dir):
    ruta = os.path.join(base_dir, ARCHIVO_CLAVE)
    if not os.path.exists(ruta) and not os.environ.get("FIRESTORE_EMULATOR_HOST"):
        # ◈ Primera Sinapsis etapa 2: sin llave maestra, la cuenta propia de Google (kp_cuenta.py)
        try:
            import kp_cuenta
            cli = kp_cuenta.cliente(base_dir)
            if cli is not None:
                print(f"[NUBE] cuenta propia: {cli.token.sesion.get('correo')}")
                return cli, None
        except ImportError:
            pass
        except Exception as e:
            return None, f"cuenta propia: {e}"
        return None, f"No está {ARCHIVO_CLAVE} junto a KP (ni una cuenta de Google en ◈ Primera Sinapsis)"
    if firebase_admin is None:
        return None, "Falta instalar: pip install firebase-admin"
'''
VIEJO_SYNC = '''    def sincronizar(self):
        local = self._en_tk(self._leer_local)
'''
NUEVO_SYNC = '''    def sincronizar(self):
        if type(self.db).__name__ == "_Cliente":            # cuenta propia: traer los aspectos de la nube
            with self._lock:
                remotos = {k: dict(v) for k, v in self.remoto["aspectos"].items()}
            import kp_cuenta
            if self._en_tk(lambda: kp_cuenta.asegurar_usuarios(self.app, remotos)):
                for metodo in ("update_user_list", "refresh_users", "update_interface"):
                    try:
                        self._en_tk(getattr(self.app, metodo))
                    except Exception:
                        pass
        local = self._en_tk(self._leer_local)
'''


def main():
    if not os.path.exists(RUTA):
        print("No encuentro kp_nube.py en esta carpeta.")
        return 1
    if not os.path.exists(os.path.join(BASE, "kp_cuenta.py")):
        print("Falta kp_cuenta.py junto a kp_nube.py (cópialo primero).")
        return 1
    with open(RUTA, encoding="utf-8") as f:
        s = f.read()
    if "Primera Sinapsis etapa 2" in s:
        print("Ya estaba aplicado. Nada que hacer.")
        return 0
    faltan = [n for n, t in (("_conectar", VIEJO_CONECTAR), ("sincronizar", VIEJO_SYNC)) if t not in s]
    if faltan:
        print(f"Tu kp_nube.py es distinto al esperado ({', '.join(faltan)}). Mándamelo y lo ajusto.")
        return 1
    shutil.copy2(RUTA, RUTA + ".antes-de-cuenta")
    s = s.replace(VIEJO_CONECTAR, NUEVO_CONECTAR, 1).replace(VIEJO_SYNC, NUEVO_SYNC, 1)
    with open(RUTA, "w", encoding="utf-8") as f:
        f.write(s)
    print("◈ Listo. kp_nube.py ya sabe usar la cuenta propia. Copia de seguridad: kp_nube.py.antes-de-cuenta")
    return 0


if __name__ == "__main__":
    sys.exit(main())
