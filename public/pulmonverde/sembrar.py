#!/usr/bin/env python3
"""Sembrador de Pulmón Verde.
Deja fotos, videos y sonidos en entrada/ (o en entrada/lenca, entrada/puelo, entrada/curarrehue) y corre:
    python sembrar.py
Ordena por fecha de creación, asigna territorio (carpeta o GPS), achica los archivos y escribe media.js.
Las copias publicadas NO llevan GPS ni otros metadatos. Los originales quedan en entrada/ (no se suben).
Requiere: pip install pillow   (opcional: pillow-heif para fotos HEIC; ffmpeg para videos)
"""
import hashlib, json, math, re, shutil, subprocess, sys
from datetime import datetime
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow:  pip install pillow")
try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

AQUI = Path(__file__).resolve().parent
ENTRADA, MEDIA, SALIDA = AQUI / "entrada", AQUI / "media", AQUI / "media.js"
FOTOS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
VIDEOS = {".mp4", ".mov", ".m4v", ".webm", ".3gp", ".mkv"}
AUDIOS = {".mp3", ".m4a", ".wav", ".ogg", ".aac", ".opus", ".flac"}
RADIO_KM = 15


def territorios():
    txt = (AQUI / "mundo.js").read_text(encoding="utf-8")
    return {m[0]: (float(m[1]), float(m[2])) for m in
            re.findall(r"id:\s*'(\w+)'.*?lat:\s*(-?[\d.]+),\s*lon:\s*(-?[\d.]+)", txt)}


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def cercano(punto, terr):
    if not punto:
        return None
    nombre, d = min(((k, km(punto, v)) for k, v in terr.items()), key=lambda x: x[1])
    return nombre if d <= RADIO_KM else None


def fecha_de_nombre(p):
    m = re.search(r"(20\d{2})[-_]?(\d{2})[-_]?(\d{2})(?:[-_ T]?(\d{2})(\d{2})(\d{2}))?", p.name)
    if m:
        try:
            return datetime(*(int(x or 0) for x in m.groups()))
        except ValueError:
            pass
    return None


def exif_foto(img):
    fecha = punto = None
    ex = img.getexif()
    cruda = ex.get_ifd(0x8769).get(36867) or ex.get(306)
    if cruda:
        try:
            fecha = datetime.strptime(str(cruda)[:19], "%Y:%m:%d %H:%M:%S")
        except ValueError:
            pass
    gps = ex.get_ifd(0x8825)
    try:
        grados = lambda v: float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
        lat = grados(gps[2]) * (-1 if gps[1] == "S" else 1)
        lon = grados(gps[4]) * (-1 if gps[3] == "W" else 1)
        punto = (lat, lon)
    except (KeyError, TypeError, ValueError, ZeroDivisionError, IndexError):
        pass
    return fecha, punto


def info_video(p):
    fecha = punto = None
    if shutil.which("ffprobe"):
        r = subprocess.run(["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", str(p)],
                           capture_output=True, text=True)
        tags = json.loads(r.stdout or "{}").get("format", {}).get("tags", {})
        if tags.get("creation_time"):
            fecha = datetime.fromisoformat(tags["creation_time"].replace("Z", "+00:00")).astimezone().replace(tzinfo=None)
        m = re.match(r"([+-][\d.]+)([+-][\d.]+)", tags.get("location", ""))
        if m:
            punto = (float(m[1]), float(m[2]))
    return fecha, punto


def previos():
    if not SALIDA.exists():
        return {}
    m = re.search(r"window\.PV_MEDIA\s*=\s*(\[.*\])\s*;", SALIDA.read_text(encoding="utf-8"), re.S)
    if not m:
        sys.exit("No entiendo media.js; revísalo antes de sembrar (no lo voy a pisar).")
    return {x["id"]: x for x in json.loads(m[1])}


def main():
    terr = territorios()
    for t in terr:
        (ENTRADA / t).mkdir(parents=True, exist_ok=True)
    MEDIA.mkdir(exist_ok=True)
    todo, nuevos, avisos = previos(), 0, []

    for p in sorted(ENTRADA.rglob("*")):
        ext = p.suffix.lower()
        if not p.is_file() or ext not in FOTOS | VIDEOS | AUDIOS:
            continue
        ident = hashlib.sha1(p.read_bytes()).hexdigest()[:12]
        if ident in todo:
            continue
        carpeta = p.parent.name if p.parent.name in terr else None
        prefijo = p.name.split("__")[0]
        carpeta = carpeta or (prefijo if prefijo in terr else None)   # lugar__AAAAMMDD_HHMMSS.ext
        try:
            if ext in FOTOS:
                img = Image.open(p)
                fecha, punto = exif_foto(img)
            else:
                if not shutil.which("ffmpeg"):
                    avisos.append(f"{p.name}: para videos y sonidos instala ffmpeg (así se borra el GPS y pesa menos)")
                    continue
                fecha, punto = info_video(p)
            lugar = carpeta or cercano(punto, terr)
            if not lugar:
                avisos.append(f"{p.name}: no sé de qué territorio es; muévelo a entrada/<territorio>/")
                continue
            fecha = fecha or fecha_de_nombre(p)
            aprox = fecha is None
            fecha = fecha or datetime.fromtimestamp(p.stat().st_mtime)
            item = {"id": ident, "lugar": lugar, "fecha": fecha.strftime("%Y-%m-%dT%H:%M:%S"),
                    "fechaAprox": aprox, "titulo": "", "destacado": False, "oculto": False}
            if ext in FOTOS:
                img = ImageOps.exif_transpose(img).convert("RGB")
                for sufijo, lado, q in (("", 1600, 82), ("_m", 360, 72)):
                    copia = img.copy()
                    copia.thumbnail((lado, lado))
                    copia.save(MEDIA / f"{ident}{sufijo}.jpg", quality=q, optimize=True)
                item.update(tipo="foto", src=f"media/{ident}.jpg", mini=f"media/{ident}_m.jpg")
            elif ext in AUDIOS:
                base = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(p), "-map_metadata", "-1"]
                subprocess.run(base + ["-vn", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                                       str(MEDIA / f"{ident}.m4a")], check=True)
                subprocess.run(base + ["-filter_complex", "showwavespic=s=360x200:colors=0x7dffb0", "-frames:v", "1",
                                       str(MEDIA / f"{ident}_m.jpg")], check=True)
                item.update(tipo="audio", src=f"media/{ident}.m4a", mini=f"media/{ident}_m.jpg")
            else:
                base = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(p), "-map_metadata", "-1"]
                subprocess.run(base + ["-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-crf", "28",
                                       "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
                                       "-movflags", "+faststart", str(MEDIA / f"{ident}.mp4")], check=True)
                subprocess.run(base + ["-frames:v", "1", "-vf", "scale=360:-2", str(MEDIA / f"{ident}_m.jpg")], check=True)
                item.update(tipo="video", src=f"media/{ident}.mp4", mini=f"media/{ident}_m.jpg")
            todo[ident] = item
            nuevos += 1
        except Exception as e:
            avisos.append(f"{p.name}: no pude leerlo ({e})")

    lista = sorted(todo.values(), key=lambda x: x["fecha"])
    SALIDA.write_text('// Lo escribe sembrar.py. Puedes editar "titulo", "destacado" y "oculto"; se conservan al volver a sembrar.\n'
                      "window.PV_MEDIA = " + json.dumps(lista, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"◈ {nuevos} registros nuevos · {len(lista)} en total")
    for a in avisos:
        print("  ·", a)


if __name__ == "__main__":
    main()
