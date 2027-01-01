!macro customWelcomePage
  Var AvAskGmail
  Var AvGmailCheck
  Page custom AvStart AvChoose
  Function AvStart
    ${If} ${isUpdated}
      Abort
    ${EndIf}
    !insertmacro MUI_HEADER_TEXT "Bienvenido a AV" "Agenda Virtual · Configuración inicial"
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    ${NSD_CreateLabel} 0 8u 100% 20u "¿Quieres conectar tus cuentas de Gmail?"
    Pop $0
    ${NSD_CreateCheckbox} 0 35u 100% 16u "Configurar Gmail al abrir AV después de instalar"
    Pop $AvGmailCheck
    ${If} $AvAskGmail == ${BST_CHECKED}
      ${NSD_Check} $AvGmailCheck
    ${EndIf}
    ${NSD_CreateLabel} 0 62u 100% 64u "Puedes añadir varias cuentas. Gmail se consulta en modo de lectura. Calendar es opcional.$\r$\n$\r$\nEl permiso se concede en Google, nunca en el instalador. También puedes hacerlo más tarde en Ajustes > Conexiones."
    Pop $0
    nsDialogs::Show
  FunctionEnd
  Function AvChoose
    ${NSD_GetState} $AvGmailCheck $AvAskGmail
  FunctionEnd
!macroend

!macro customFinishPage
  !ifndef HIDE_RUN_AFTER_FINISH
    Function StartApp
      StrCpy $1 ""
      ${If} ${isUpdated}
        StrCpy $1 "--updated"
      ${ElseIf} $AvAskGmail == ${BST_CHECKED}
        StrCpy $1 "--av-gmail"
      ${EndIf}
      ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    FunctionEnd
    !define MUI_FINISHPAGE_RUN
    !define MUI_FINISHPAGE_RUN_FUNCTION "StartApp"
  !endif
  !insertmacro MUI_PAGE_FINISH
!macroend

; Al desinstalar de verdad se quita el arranque con Windows. Al actualizar se conserva lo que la persona eligió.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "${APP_ID}"
    DeleteRegKey HKCU "Software\Classes\CLSID\{6D0E6C1B-3C0B-4B7A-9C52-7E1B5A2F84D3}"
  ${endIf}
!macroend
