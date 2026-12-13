# Dựng APK debug x86_64 từ một bản sao ngắn để tránh giới hạn đường dẫn
# của Ninja trên Windows. Metro vẫn chạy từ mã nguồn trong repository.
[CmdletBinding()]
param([string] $BuildDirectory)

$ErrorActionPreference = 'Stop'
$mobile = Split-Path -Parent $PSScriptRoot
if (-not $env:ANDROID_HOME) {
    $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
}
if (-not (Test-Path (Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'))) {
    throw 'Cần Android SDK. Kiểm tra biến ANDROID_HOME.'
}

if (-not $BuildDirectory) {
    $root = [IO.Path]::GetPathRoot($mobile)
    $BuildDirectory = Join-Path $root ('cm-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
}
$BuildDirectory = [IO.Path]::GetFullPath($BuildDirectory)
if ((Test-Path -LiteralPath $BuildDirectory) -or $BuildDirectory.Length -gt 15) {
    throw 'Chọn một thư mục mới có đường dẫn ngắn, ví dụ -BuildDirectory D:\cm-build.'
}
$stage = New-Item -ItemType Directory -Path $BuildDirectory
Write-Host "Thư mục dựng APK tạm thời $($stage.FullName)"
foreach ($item in 'package.json','package-lock.json','tsconfig.json','app.json','assets','src') {
    Copy-Item -LiteralPath (Join-Path $mobile $item) -Destination $stage.FullName -Recurse
}

Push-Location -LiteralPath $stage.FullName
try {
    npm.cmd ci --prefer-offline --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'npm ci thất bại.' }
    npx.cmd expo prebuild --platform android --no-install
    if ($LASTEXITCODE) { throw 'Expo prebuild thất bại.' }

    # CMake băm phần đường dẫn quá dài khi sinh tên file .o.
    @'
allprojects { p ->
    p.pluginManager.withPlugin('com.android.application') {
        p.android.defaultConfig.externalNativeBuild.cmake.arguments.add('-DCMAKE_OBJECT_PATH_MAX=250')
    }
}
'@ | Set-Content -LiteralPath 'windows-path.gradle' -Encoding ascii

    Set-Location android
    .\gradlew.bat :app:assembleDebug -PreactNativeArchitectures=x86_64 --max-workers=3 --console=plain -I ..\windows-path.gradle
    if ($LASTEXITCODE) { throw 'Gradle assembleDebug thất bại.' }
    $output = New-Item -ItemType Directory -Path (Join-Path $mobile '.expo') -Force
    $apk = Join-Path $output.FullName 'campusmate-debug-x86_64.apk'
    Copy-Item -LiteralPath 'app\build\outputs\apk\debug\app-debug.apk' -Destination $apk
    Write-Host "APK debug $apk"
} finally {
    Pop-Location
    Write-Host "Bạn có thể xóa thư mục tạm $BuildDirectory khi không cần kiểm tra kết quả dựng nữa."
}
