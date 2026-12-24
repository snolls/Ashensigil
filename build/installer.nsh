!ifndef BUILD_UNINSTALLER
  !include "LogicLib.nsh"
  !include "nsDialogs.nsh"

  Var DialogOptions
  Var CheckboxDesktop
  Var CheckboxStartMenu
  Var OptDesktop
  Var OptStartMenu

  !macro customInit
    StrCpy $OptDesktop ${BST_CHECKED}
    StrCpy $OptStartMenu ${BST_CHECKED}

    # Ensure any lingering instance of Sanctuary Codex releases file locks before
    # electron-builder's uninstallOldVersion runs (prevents NSIS exit code 2).
    ${If} ${Silent}
    ${OrIf} ${isUpdated}
      Sleep 500
      nsExec::ExecToStack 'taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /T'
      Pop $0
      Pop $1
      nsExec::ExecToStack 'taskkill /F /IM "Sanctuary Codex.exe" /T'
      Pop $0
      Pop $1
      Sleep 350
    ${EndIf}
  !macroend

  # Fallback when upgrading from older versions (e.g. v1.0.42) installed on a non-C: drive
  # (like D:\Sanctuary Codex): their baked-in un.atomicRMDir fails cross-drive Rename() with
  # exit code 2. Cleanly terminate lingering processes and remove $INSTDIR directly so the
  # upgrade completes without aborting.
  !macro customUnInstallCheck
    ${If} $R0 != 0
      nsExec::ExecToStack 'taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /T'
      Pop $0
      Pop $1
      nsExec::ExecToStack 'taskkill /F /IM "Sanctuary Codex.exe" /T'
      Pop $0
      Pop $1
      Sleep 350
      ${If} "$INSTDIR" != ""
        SetOutPath $TEMP
        RMDir /r "$INSTDIR"
      ${EndIf}
      ClearErrors
    ${EndIf}
  !macroend

  !macro customUnInstallCheckCurrentUser
    ${If} $R0 != 0
      nsExec::ExecToStack 'taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /T'
      Pop $0
      Pop $1
      nsExec::ExecToStack 'taskkill /F /IM "Sanctuary Codex.exe" /T'
      Pop $0
      Pop $1
      Sleep 350
      ${If} "$INSTDIR" != ""
        SetOutPath $TEMP
        RMDir /r "$INSTDIR"
      ${EndIf}
      ClearErrors
    ${EndIf}
  !macroend

  !macro customWelcomePage
    !insertmacro skipPageIfUpdated
    !insertmacro MUI_PAGE_WELCOME
  !macroend

  !macro customPageAfterChangeDir
    Page custom OptionsPageCreate OptionsPageLeave

    Function OptionsPageCreate
      ${If} ${isUpdated}
        Abort
      ${EndIf}

      !insertmacro MUI_HEADER_TEXT "Opciones de instalacion" "Elige los accesos directos que deseas crear para Ashensigil."

      nsDialogs::Create 1018
      Pop $DialogOptions
      ${If} $DialogOptions == error
        Abort
      ${EndIf}

      ${NSD_CreateLabel} 0 8u 100% 24u "Selecciona las opciones adicionales para completar la instalacion de Ashensigil:"
      Pop $0

      ${NSD_CreateCheckbox} 10u 40u 90% 14u "Crear acceso directo en el Escritorio"
      Pop $CheckboxDesktop
      ${NSD_SetState} $CheckboxDesktop $OptDesktop

      ${NSD_CreateCheckbox} 10u 62u 90% 14u "Crear acceso directo en el Menu Inicio"
      Pop $CheckboxStartMenu
      ${NSD_SetState} $CheckboxStartMenu $OptStartMenu

      nsDialogs::Show
    FunctionEnd

    Function OptionsPageLeave
      ${NSD_GetState} $CheckboxDesktop $OptDesktop
      ${NSD_GetState} $CheckboxStartMenu $OptStartMenu
    FunctionEnd
  !macroend

  !macro customInstall
    # On silent auto-updates, always relaunch directly via the installed .exe path so
    # --force-run works even if the user disabled or moved the Start Menu shortcut.
    ${If} ${Silent}
      StrCpy $launchLink "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    ${EndIf}

    # Only manage shortcut creation/removal on interactive fresh installs;
    # NEVER delete or recreate shortcuts on auto-updates so the user's desktop icon position is preserved!
    ${IfNot} ${Silent}
      ${IfNot} ${isUpdated}
        ${If} $keepShortcuts == "false"
          ${If} $OptDesktop != ${BST_CHECKED}
            Delete "$newDesktopLink"
          ${Else}
            Delete "$newDesktopLink"
            CreateShortCut "$newDesktopLink" "$appExe" "" "$INSTDIR\resources\icon.ico" 0
            WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
          ${EndIf}
          ${If} $OptStartMenu != ${BST_CHECKED}
            Delete "$newStartMenuLink"
            StrCpy $launchLink "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
          ${Else}
            Delete "$newStartMenuLink"
            CreateShortCut "$newStartMenuLink" "$appExe" "" "$INSTDIR\resources\icon.ico" 0
            WinShell::SetLnkAUMI "$newStartMenuLink" "${APP_ID}"
          ${EndIf}
          System::Call 'shell32.dll::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
        ${EndIf}
      ${EndIf}
    ${EndIf}
  !macroend
!else
  # Uninstaller build: override default un.atomicRMDir which calls Rename($INSTDIR -> $PLUGINSDIR on C:\Temp)
  # and ALWAYS fails with exit code 2 when the app is installed on another drive (e.g. D:\).
  !macro customRemoveFiles
    SetOutPath $TEMP
    RMDir /r $INSTDIR
  !macroend
!endif
