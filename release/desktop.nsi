Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "Network Studio"
OutFile "Network-Studio-1.3.0-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Network Studio"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "network-studio.ico"
!define MUI_UNICON "network-studio.ico"
!define REGPATH "Software\Microsoft\Windows\CurrentVersion\Uninstall\NetworkStudio"
VIProductVersion 1.3.0.2
VIAddVersionKey "ProductName" "Network Studio"
VIAddVersionKey "FileDescription" "Network Studio x64 setup"
VIAddVersionKey "FileVersion" "1.3.0.2"
VIAddVersionKey "LegalCopyright" "Network Studio"
!uninstfinalize 'powershell.exe -NoProfile -File "sign.ps1" "%1"' = 0
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "English"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK "Requires 64-bit Windows."
    Abort
  ${EndIf}
FunctionEnd
Section
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File "NetworkStudio.exe"
 File "network-studio.ico"
 File "TRAINING.md"
 File "Web-Lab.pcap"
 File "Demo.pcap"
 File "Protocols.pcap"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "$SMPROGRAMS\Network Studio"
 CreateShortcut "$SMPROGRAMS\Network Studio\Network Studio.lnk" "$INSTDIR\NetworkStudio.exe"
 CreateShortcut "$SMPROGRAMS\Network Studio\Training files.lnk" "$INSTDIR"
 CreateShortcut "$DESKTOP\Network Studio.lnk" "$INSTDIR\NetworkStudio.exe"
 WriteRegStr HKCU "${REGPATH}" "DisplayName" "Network Studio"
 WriteRegStr HKCU "${REGPATH}" "DisplayVersion" "1.3.0.2"
 WriteRegStr HKCU "${REGPATH}" "DisplayIcon" "$INSTDIR\NetworkStudio.exe"
 WriteRegStr HKCU "${REGPATH}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegDWORD HKCU "${REGPATH}" "NoModify" 1
 WriteRegDWORD HKCU "${REGPATH}" "NoRepair" 1
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 Delete "$INSTDIR\NetworkStudio.exe"
 IfFileExists "$INSTDIR\NetworkStudio.exe" 0 +3
 MessageBox MB_OK "Exit Network Studio and run the uninstaller again."
 Abort
 Delete "$INSTDIR\network-studio.ico"
 Delete "$INSTDIR\Demo.pcap"
 Delete "$INSTDIR\Protocols.pcap"
 Delete "$INSTDIR\Web-Lab.pcap"
 Delete "$INSTDIR\TRAINING.md"
 Delete "$DESKTOP\Network Studio.lnk"
 Delete "$SMPROGRAMS\Network Studio\Network Studio.lnk"
 Delete "$SMPROGRAMS\Network Studio\Training files.lnk"
 RMDir "$SMPROGRAMS\Network Studio"
 DeleteRegKey HKCU "${REGPATH}"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
