#ifndef Payload
#define Payload "..\out\Textotheque-win32-x64"
#endif
[Setup]
AppId=McSkys.Textotheque.Windows
AppName=Textothèque
AppVersion={#Version}
AppPublisher=David
VersionInfoVersion={#Version}
DefaultDirName={localappdata}\Programs\Textotheque
UsePreviousAppDir=no
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\Textotheque.exe
OutputBaseFilename=Textotheque-Inno-{#Version}-x64
OutputDir=..\out\inno
SetupIconFile=Noisette\Windows\Textotheque.ico
WizardStyle=modern
WizardImageFile=Noisette\Assistant\Cachette-*.png
WizardSmallImageFile=Noisette\Assistant\Noisette-*.png
DisableWelcomePage=no
DisableFinishedPage=no
DisableReadyPage=no
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=no
RestartApplications=no
UsePreviousTasks=yes
SetupLogging=yes

[Languages]
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[Messages]
WelcomeLabel1=Bienvenue dans Textothèque
WelcomeLabel2=Écrire et retrouver ses textes.%n%nCet assistant va installer Textothèque sur votre ordinateur.%n%nPour continuer, cliquez sur Suivant.
FinishedHeadingLabel=Fin de l’installation de Textothèque
FinishedLabel=Textothèque est installée.
ClickFinish=Cliquez sur Terminer pour fermer l’assistant.

[Tasks]
Name: "desktop"; Description: "Créer un raccourci sur le &Bureau"

[Files]
Source: "{#Payload}\*"; DestDir: "{app}"; Excludes: "\Textotheque.exe"; Flags: ignoreversion recursesubdirs
Source: "{#Payload}\Textotheque.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{userprograms}\Textothèque"; Filename: "{app}\Textotheque.exe"; AppUserModelID: "McSkys.Textotheque"; Flags: uninsneveruninstall
Name: "{userdesktop}\Textothèque"; Filename: "{app}\Textotheque.exe"; AppUserModelID: "McSkys.Textotheque"; Tasks: desktop; Flags: uninsneveruninstall

[Run]
Filename: "{app}\Textotheque.exe"; Description: "Lancer &Textothèque"; Flags: nowait postinstall skipifsilent

[Code]
const
  OldKey = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\Textotheque';
  NewKey = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\McSkys.Textotheque.Windows_is1';
var
  Legacy: Boolean;
  OldRoot: String;

function Owned(Link, Target: String): Boolean;
var W, L: Variant;
begin
  Result := False;
  if not FileExists(Link) then exit;
  W := CreateOleObject('WScript.Shell');
  L := W.CreateShortcut(Link);
  Result := CompareText(L.TargetPath, Target) = 0;
end;

procedure RemoveOwned(Link, Target: String);
begin
  if Owned(Link, Target) and not DeleteFile(Link) then
    RaiseException('Raccourci verrouillé. Fermez les applications et réessayez.');
end;

function OpenExclusive(Name: String; Access, Share, Security, Disposition, Flags, Template: Cardinal): THandle;
  external 'CreateFileW@kernel32.dll stdcall';
function ReleaseHandle(Handle: THandle): Boolean;
  external 'CloseHandle@kernel32.dll stdcall';

function Available(Name: String): Boolean;
var Handle: THandle;
begin
  Handle := OpenExclusive(Name, $80000000, 0, 0, 3, 0, 0);
  Result := Handle <> THandle(-1);
  if Result then ReleaseHandle(Handle);
end;

function Running: Boolean;
var Locator, Service, Processes: Variant;
begin
  Locator := CreateOleObject('WbemScripting.SWbemLocator');
  Service := Locator.ConnectServer('.', 'root\cimv2');
  Processes := Service.ExecQuery('SELECT ProcessId FROM Win32_Process WHERE Name="Textotheque.exe"');
  Result := Processes.Count > 0;
end;

function SafeRoot: Boolean;
var Entry: TFindRec;
begin
  Result := False;
  if not FindFirst(OldRoot + '\*', Entry) then exit;
  try
    repeat
      if (Entry.Attributes and $400) <> 0 then exit;
      if (Entry.Name <> '.') and (Entry.Name <> '..') and (Entry.Name <> 'packages') and
         (Entry.Name <> 'app-0.1.31') and (Entry.Name <> 'Update.exe') and
         (Entry.Name <> 'Squirrel-Shortcut.log') and (Entry.Name <> 'app.ico') and (Entry.Name <> 'Textotheque.exe') then exit;
    until not FindNext(Entry);
    Result := True;
  finally
    FindClose(Entry);
  end;
end;

function ValidLegacy: Boolean;
var Dir, Cmd, Ver: String;
begin
  Result := SafeRoot and RegQueryStringValue(HKCU, OldKey, 'InstallLocation', Dir) and
    (CompareText(Dir, OldRoot) = 0) and
    RegQueryStringValue(HKCU, OldKey, 'DisplayVersion', Ver) and (Ver = '0.1.31') and
    RegQueryStringValue(HKCU, OldKey, 'UninstallString', Cmd) and
    (CompareText(Cmd, '"' + OldRoot + '\Update.exe" --uninstall') = 0) and
    FileExists(OldRoot + '\Textotheque.exe') and FileExists(OldRoot + '\Update.exe') and
    FileExists(OldRoot + '\app-0.1.31\Textotheque.exe') and
    (GetSHA256OfFile(OldRoot + '\Update.exe') = 'cb9f5ac5b58f68bc14c1163eb18e1f1200c123c127500422622ab26691552fdf') and
    (GetSHA256OfFile(OldRoot + '\Textotheque.exe') = 'c7a485341d02e093224b50447a20957d7d7a9ce687ef0fffa64ae6aa3caa6d21') and
    (GetSHA256OfFile(OldRoot + '\app-0.1.31\Textotheque.exe') = 'ce016f6f7349b705167207ff466932f4719e1e33a589a283d2bb139f0e6724d9');
end;

function InitializeSetup: Boolean;
begin
  OldRoot := ExpandConstant('{localappdata}\Textotheque');
  Legacy := RegKeyExists(HKCU, OldKey) or FileExists(OldRoot + '\Textotheque.exe') or
    (FileExists(OldRoot + '\Update.exe') and not FileExists(OldRoot + '\.dead'));
  Result := not Legacy or ValidLegacy;
  if not Result then SuppressibleMsgBox('Installation précédente non reconnue. Aucun retrait effectué.', mbError, MB_OK, IDOK);
end;

procedure InitializeWizard;
begin
  if Legacy then begin
    WizardForm.WelcomeLabel2.Caption := 'Textothèque 0.1.31 sera remplacée après sauvegarde. Fermez-la avant de continuer. Au premier lancement, vous pourrez accepter ou refuser la migration de votre bibliothèque.';
    if not RegKeyExists(HKCU, NewKey) then
      if Owned(ExpandConstant('{userdesktop}\Textotheque.lnk'), OldRoot + '\Textotheque.exe') then WizardSelectTasks('desktop') else WizardSelectTasks('!desktop');
  end;
end;

procedure CurPageChanged(Page: Integer);
begin
  if Page = wpFinished then begin
    WizardForm.RunList.Height := ScaleY(32);
    WizardForm.RunList.Top := WizardForm.FinishedPage.ClientHeight - WizardForm.RunList.Height - ScaleY(12);
  end;
end;

function Conflict(Link, Target: String): Boolean;
begin
  Result := FileExists(Link) and not Owned(Link, Target);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var Code, I: Integer; Target, TempExe: String; FreeSpace, Total: Cardinal;
begin
  Result := 'Fermez Textothèque et réessayez. Aucun arrêt forcé.';
  if Running then exit;
  Result := 'Espace insuffisant pour la copie de sécurité et le programme.';
  if not GetSpaceOnDisk(ExpandConstant('{localappdata}'), True, FreeSpace, Total) or (FreeSpace < 1024) then exit;
  Result := 'Destination ou raccourci non reconnu. Installation interrompue.';
  Target := ExpandConstant('{app}\Textotheque.exe');
  if (CompareText(ExpandConstant('{app}'), ExpandConstant('{localappdata}\Programs\Textotheque')) <> 0) or
     (DirExists(ExpandConstant('{app}')) and not RegKeyExists(HKCU, NewKey)) or
     Conflict(ExpandConstant('{userdesktop}\Textothèque.lnk'), Target) or
     Conflict(ExpandConstant('{userprograms}\Textothèque.lnk'), Target) then exit;
  if Legacy then begin
    if not ValidLegacy or Conflict(ExpandConstant('{userdesktop}\Textotheque.lnk'), OldRoot + '\Textotheque.exe') or
       Conflict(ExpandConstant('{userprograms}\David\Textotheque.lnk'), OldRoot + '\Textotheque.exe') then exit;
    Result := 'Sauvegarde impossible. Installation précédente conservée. Vérifiez les bibliothèques et l’espace disponible.';
    ExtractTemporaryFiles('{app}\*');
    TempExe := ExpandConstant('{tmp}\') + '{app}\Textotheque.exe';
    if not Exec(TempExe, '--backup-before-inno --user-data-dir="' + ExpandConstant('{tmp}\session') + '"', '', SW_HIDE, ewWaitUntilTerminated, Code) or (Code <> 0) then exit;
    Log('Sauvegarde de reprise vérifiée');
    Result := 'Installation précédente modifiée ou ouverte.';
    if Running or not ValidLegacy or not Available(OldRoot + '\Update.exe') or
       not Available(OldRoot + '\Textotheque.exe') or not Available(OldRoot + '\app-0.1.31\Textotheque.exe') then exit;
    if not GetSpaceOnDisk(ExpandConstant('{localappdata}'), True, FreeSpace, Total) or (FreeSpace < 512) then exit;
    Result := 'Retrait incomplet. Conservez la sauvegarde et vérifiez les applications installées.';
    if not Exec(OldRoot + '\Update.exe', '--uninstall -s', ExpandConstant('{tmp}'), SW_HIDE, ewWaitUntilTerminated, Code) or (Code <> 0) then exit;
    for I := 1 to 120 do begin
      if not RegKeyExists(HKCU, OldKey) and not FileExists(OldRoot + '\Textotheque.exe') and
         (not FileExists(OldRoot + '\Update.exe') or FileExists(OldRoot + '\.dead')) then break;
      Sleep(250);
    end;
    if RegKeyExists(HKCU, OldKey) or FileExists(OldRoot + '\Textotheque.exe') or
       (FileExists(OldRoot + '\Update.exe') and not FileExists(OldRoot + '\.dead')) then exit;
    Log('Retrait Squirrel confirmé. Lanceur et inscription absents.');
    Legacy := False;
    RemoveOwned(ExpandConstant('{userdesktop}\Textotheque.lnk'), OldRoot + '\Textotheque.exe');
    RemoveOwned(ExpandConstant('{userprograms}\David\Textotheque.lnk'), OldRoot + '\Textotheque.exe');
  end;
  Result := '';
end;

procedure CurStepChanged(Step: TSetupStep);
begin
  if (Step = ssPostInstall) and not WizardIsTaskSelected('desktop') then
    RemoveOwned(ExpandConstant('{userdesktop}\Textothèque.lnk'), ExpandConstant('{app}\Textotheque.exe'));
end;

function InitializeUninstall: Boolean;
begin
  Result := not Running;
  if not Result then SuppressibleMsgBox('Fermez Textothèque avant le retrait.', mbError, MB_OK, IDOK);
end;

procedure CurUninstallStepChanged(Step: TUninstallStep);
begin
  if Step = usUninstall then begin
    RemoveOwned(ExpandConstant('{userdesktop}\Textothèque.lnk'), ExpandConstant('{app}\Textotheque.exe'));
    RemoveOwned(ExpandConstant('{userprograms}\Textothèque.lnk'), ExpandConstant('{app}\Textotheque.exe'));
  end;
end;
