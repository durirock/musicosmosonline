; Killer Pendiente · instalador para Windows (Inno Setup 6)
; Si ya tienes un instalador.iss de una versión anterior, conserva TU AppId:
; con él Windows reconoce que es una actualización y no una app nueva.
#ifndef VERSION
  #define VERSION "8.40"
#endif

[Setup]
AppId={{692094C7-68E2-4ED6-BF85-7029F25564CE}
AppName=Killer Pendiente
AppVersion={#VERSION}
AppPublisher=Chamalnquimyst Labs
AppPublisherURL=https://chamalnquimyst.com/killerpendiente/
DefaultDirName={localappdata}\Programs\Killer Pendiente
DefaultGroupName=Killer Pendiente
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
LicenseFile=CONDICIONES.txt
OutputDir=salida
OutputBaseFilename=KillerPendiente-Setup
SetupIconFile=kp.ico
UninstallDisplayIcon={app}\KillerPendiente.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "escritorio"; Description: "Crear un acceso en el escritorio"; GroupDescription: "Accesos:"

[Files]
Source: "dist\KillerPendiente\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Killer Pendiente"; Filename: "{app}\KillerPendiente.exe"
Name: "{userdesktop}\Killer Pendiente"; Filename: "{app}\KillerPendiente.exe"; Tasks: escritorio

[Run]
Filename: "{app}\KillerPendiente.exe"; Description: "Abrir Killer Pendiente"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; los datos de la persona (tareas, aspectos, huevos) se quedan: solo se va el programa
Type: filesandordirs; Name: "{app}\_internal"
