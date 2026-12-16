param(
  [Parameter(Mandatory=$true)][string]$Tools,
  [Parameter(Mandatory=$true)][string]$AndroidJar,
  [Parameter(Mandatory=$true)][string]$KeyStore,
  [Parameter(Mandatory=$true)][string]$Apk
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
if (!$env:BIRCH_SIGNING_PASSWORD) {throw "Set BIRCH_SIGNING_PASSWORD for the local keystore"}
$web = (Resolve-Path "$PSScriptRoot/../dist").Path
$stage = Join-Path ([IO.Path]::GetDirectoryName($KeyStore)) ('stage-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path "$stage/res/drawable","$stage/classes" | Out-Null
Copy-Item "$web/icon-192.png" "$stage/res/drawable/icon.png"
Push-Location $stage
try {
  & "$Tools/aapt2.exe" compile --dir res -o compiled.zip
  & "$Tools/aapt2.exe" link -o unsigned.apk -I $AndroidJar --manifest "$PSScriptRoot/AndroidManifest.xml" compiled.zip
  Copy-Item -Recurse -LiteralPath $web -Destination assets
  & "$env:JAVA_HOME/bin/jar.exe" uf unsigned.apk assets
  & "$env:JAVA_HOME/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath $AndroidJar -d classes "$PSScriptRoot/Island.java"
  & "$env:JAVA_HOME/bin/jar.exe" cf classes.jar -C classes .
  & "$env:JAVA_HOME/bin/java.exe" -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $AndroidJar --output . classes.jar
  & "$Tools/aapt.exe" add unsigned.apk classes.dex
  $zip=[IO.Compression.ZipFile]::OpenRead("$stage/unsigned.apk")
  try {
    foreach ($file in Get-ChildItem -LiteralPath $web -File -Recurse) {
      $entry = $zip.GetEntry('assets/'+[IO.Path]::GetRelativePath($web,$file.FullName).Replace('\','/'))
      if (!$entry) {throw "Missing $($file.Name)"}
      $stream=$entry.Open()
      try {
        if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) { throw "Asset mismatch" }
      } finally {$stream.Dispose()}
    }
  } finally {$zip.Dispose()}
  & "$Tools/zipalign.exe" -f -p 4 unsigned.apk aligned.apk
  if (!(Test-Path -LiteralPath $KeyStore)) {
    & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -keystore $KeyStore -storetype PKCS12 -storepass:env BIRCH_SIGNING_PASSWORD -alias birchbay -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Birch Bay"
  }
  & "$env:JAVA_HOME/bin/java.exe" -jar "$Tools/lib/apksigner.jar" sign --ks $KeyStore --ks-pass env:BIRCH_SIGNING_PASSWORD --v4-signing-enabled false --out $Apk aligned.apk
  & "$env:JAVA_HOME/bin/java.exe" -jar "$Tools/lib/apksigner.jar" verify --verbose $Apk
  & "$Tools/aapt.exe" dump badging $Apk | Select-String 'package:|Version:|launchable-activity:|uses-permission'
} finally { Pop-Location }
