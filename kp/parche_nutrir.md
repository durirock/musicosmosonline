# Parche KP · botón «Nutrir» (kp826.py en adelante)

Dos cambios con bisturí. Nada más se toca.

## 1. El método (pegar dentro de `class KillerPendienteApp`, justo antes de `def _tray_add_task`)

```python
    NUTRIR_URL = "https://durirock.github.io/musicosmosonline/public/nutrir/?nodo=kp"

    def abrir_nutrir(self, icon=None, item=None):
        """Abre la página Nutrir (el Sol Verde) con el destino «Killer Pendiente» ya elegido."""
        try:
            webbrowser.open(self.NUTRIR_URL)
        except Exception as e:
            print(f"No se pudo abrir Nutrir: {e}")
```

## 2. La bandeja (en `minimizar_a_bandeja`, dentro de `menu = pystray.Menu(`)

Buscar:

```python
            TrayItem("Agregar tarea rapida", self._tray_add_task),
            pystray.Menu.SEPARATOR,
            TrayItem("Salir", self._tray_quit),
```

Reemplazar por:

```python
            TrayItem("Agregar tarea rapida", self._tray_add_task),
            TrayItem("◈ Nutrir el Sol Verde", self.abrir_nutrir),
            pystray.Menu.SEPARATOR,
            TrayItem("Salir", self._tray_quit),
```

## 3. (Opcional) En el menú de configuración

Buscar:

```python
                self._config_menu.add_cascade(label="Opciones Generales", menu=opciones_menu)
```

Agregar justo debajo:

```python
                self._config_menu.add_command(label="◈ Nutrir el Sol Verde", command=self.abrir_nutrir)
```

Recordatorio: nutrir no da Pv ni Dhana. Es solo una puerta.
