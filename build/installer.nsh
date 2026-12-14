!ifndef BUILD_UNINSTALLER
  !include "LogicLib.nsh"
  Function .onInit
    # Desinstalar versión previa automáticamente (silencioso) antes de instalar
    ReadRegStr $R0 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Sanctuary Codex" "UninstallString"
    ${If} $R0 != ""
      ExecWait '"$R0" /S'
    ${EndIf}
    ReadRegStr $R0 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\com.snolls.sanctuarycodex" "UninstallString"
    ${If} $R0 != ""
      ExecWait '"$R0" /S'
    ${EndIf}
  FunctionEnd

!endif
