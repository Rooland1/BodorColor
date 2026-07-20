# ============================================================================
# BodorColor - PowerShell Backend Szerver
# Inditas: powershell -ExecutionPolicy Bypass -File server.ps1
# ============================================================================

$PORT = 3000
$ROOT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$MESSAGES_DIR = Join-Path $ROOT_DIR "uzenetek"

# Ellenorizzuk, hogy az 'uzenetek' mappa letezik-e
if (-not (Test-Path $MESSAGES_DIR)) {
    New-Item -ItemType Directory -Path $MESSAGES_DIR -Force | Out-Null
    Write-Host "[OK] 'uzenetek' mappa letrehozva."
}

# ============================================================================
# HTTP Listener
# ============================================================================
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$PORT/")
$listener.Start()

Write-Host "[OK] BodorColor szerver fut: http://localhost:$PORT"
Write-Host "[OK] Uzenetek mappaja: $MESSAGES_DIR"
Write-Host "[OK] Leallitas: CTRL+C`n"

# MIME tipusok
$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".gif"  = "image/gif"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".txt"  = "text/plain; charset=utf-8"
}

# ============================================================================
# Segedfuggvenyek
# ============================================================================

function Send-JsonResponse {
    param($context, $statusCode, $data)
    $context.Response.StatusCode = $statusCode
    $context.Response.ContentType = "application/json; charset=utf-8"
    $json = $data | ConvertTo-Json
    $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
    $context.Response.ContentLength64 = $buffer.Length
    $context.Response.OutputStream.Write($buffer, 0, $buffer.Length)
    $context.Response.OutputStream.Close()
}

function Send-FileResponse {
    param($context, $filePath)
    $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
    $contentType = $mimeTypes[$ext]
    if (-not $contentType) { $contentType = "application/octet-stream" }
    
    $context.Response.ContentType = $contentType
    $buffer = [System.IO.File]::ReadAllBytes($filePath)
    $context.Response.ContentLength64 = $buffer.Length
    $context.Response.OutputStream.Write($buffer, 0, $buffer.Length)
    $context.Response.OutputStream.Close()
}

function Get-SafeFolderName {
    param($name)
    # Csak biztonsagos karakterek, nagybetusse alakitassal
    $safe = $name.ToUpper() -replace '[^A-Z0-9_\-ÁÉÍÓÖŐÚÜŰ ]', ''
    $safe = $safe -replace '\s+', '_'
    $safe = $safe -replace '_+', '_'
    $safe = $safe.Trim('_')
    if ([string]::IsNullOrEmpty($safe)) { $safe = "ISEMERETLEN" }
    return $safe
}

# ============================================================================
# Fo ciklus - kérések fogadása
# ============================================================================

$stopRequested = $false
$consoleInput = $null

while ($listener.IsListening -and -not $stopRequested) {
    $task = $listener.GetContextAsync()
    
    # Varjunk a kérésre, de kozben ellenorizzuk a CTRL+C-t
    while (-not $task.IsCompleted) {
        Start-Sleep -Milliseconds 100
    }
    
    $context = $task.Result
    $request = $context.Request
    $response = $context.Response
    
    $urlPath = $request.Url.AbsolutePath
    $timestamp = Get-Date -Format "HH:mm:ss"
    
    Write-Host "[$timestamp] $($request.HttpMethod) $urlPath"
    
    try {
        # ===== API: Uzenet kuldes =====
        if ($urlPath -eq "/api/uzenet" -and $request.HttpMethod -eq "POST") {
            # Beolvassuk a POST body-t
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()
            
            $data = $body | ConvertFrom-Json
            
            $name = $data.name
            $email = $data.email
            $phone = $data.phone
            $service = $data.service
            $message = $data.message
            
            # Validacio
            if ([string]::IsNullOrWhiteSpace($name) -or [string]::IsNullOrWhiteSpace($email) -or [string]::IsNullOrWhiteSpace($message)) {
                Send-JsonResponse $context 400 @{
                    success = $false
                    message = "Kerjuk, toltse ki a kotelezo mezőket (nev, email, uzenet)!"
                }
                continue
            }
            
            # Datum es ido
            $now = Get-Date
            $dateStr = $now.ToString("yyyy-MM-dd")
            $timeStr = $now.ToString("HH-mm-ss")
            $dateTimeStr = "$dateStr`_$timeStr"
            
            # Nev mappa letrehozasa
            $folderName = Get-SafeFolderName $name
            $userFolderPath = Join-Path $MESSAGES_DIR $folderName
            if (-not (Test-Path $userFolderPath)) {
                New-Item -ItemType Directory -Path $userFolderPath -Force | Out-Null
            }
            
            # Fajl nev
            $fileName = "$dateTimeStr.txt"
            $filePath = Join-Path $userFolderPath $fileName
            
            # Magyar datum
            $huMonths = @{1="januar";2="februar";3="marcius";4="aprilis";5="majus";6="junius";7="julius";8="augusztus";9="szeptember";10="oktober";11="november";12="december"}
            $huDate = "$($now.Day). $($huMonths[$now.Month]) $($now.Year)"
            $huTime = $now.ToString("HH:mm:ss")
            
            # Szolgaltatasnev
            $serviceName = ""
            switch ($service) {
                "festes" { $serviceName = "Festes" }
                "gipszkartonozas" { $serviceName = "Gipszkartonozas" }
                "lakasfelujitas" { $serviceName = "Lakasfelujitas" }
                "egyeb" { $serviceName = "Egyeb" }
                default { $serviceName = $service }
            }
            
            # Uzenet tartalma - egyszeru ASCII keret
            $line = "=" * 50
            $subLine = "-" * 50
            
            $content = @"
$line
         UJ UZENET - $folderName
$line

Datum: $huDate
Ido: $huTime

$subLine
         KULDO ADATAI
$subLine

Nev:          $name
Email:        $email

"@
            if ($phone) { $content += "Telefon:      $phone`r`n" }
            if ($service) { $content += "Szolgaltatas: $serviceName`r`n" }
            
            $content += @"

$subLine
         UZENET
$subLine

$message

$line
           BodorColor - bodorcolor.hu
$line

"@
            
            # UTF-8 BOM hozzaadasa
            $utf8WithBom = [System.Text.Encoding]::UTF8.GetBytes($content)
            $bom = [System.Text.Encoding]::UTF8.GetPreamble()
            $finalBytes = $bom + $utf8WithBom
            
            # Fajl mentese
            [System.IO.File]::WriteAllBytes($filePath, $finalBytes)
            
            Write-Host "   [OK] Uzenet mentve: $folderName\$fileName"
            
            Send-JsonResponse $context 200 @{
                success = $true
                message = "Koszönjük! Uzenetet sikeresen elküldtuk. Hamarosan felvesszük Önnel a kapcsolatot!"
            }
            continue
        }
        
        # ===== Statikus fajlok kiszolgalasa =====
        if ($urlPath -eq "/" -or $urlPath -eq "") {
            $urlPath = "/index.html"
        }
        
        $filePath = Join-Path $ROOT_DIR $urlPath.TrimStart("/")
        
        if (Test-Path $filePath -PathType Leaf) {
            Send-FileResponse $context $filePath
        } else {
            # 404 helyett index.html
            $indexPath = Join-Path $ROOT_DIR "index.html"
            if (Test-Path $indexPath) {
                $context.Response.StatusCode = 200
                Send-FileResponse $context $indexPath
            } else {
                $context.Response.StatusCode = 404
                $context.Response.ContentType = "text/plain; charset=utf-8"
                $buffer = [System.Text.Encoding]::UTF8.GetBytes("404 - Nem talalhato")
                $context.Response.ContentLength64 = $buffer.Length
                $context.Response.OutputStream.Write($buffer, 0, $buffer.Length)
                $context.Response.OutputStream.Close()
            }
        }
    }
    catch {
        Write-Host "   [HIBA] $($_.Exception.Message)"
        try {
            Send-JsonResponse $context 500 @{
                success = $false
                message = "Szerver hiba tortent."
            }
        } catch {
            # Ha a valaszkuldes is hibazik
        }
    }
}

$listener.Stop()
Write-Host "[OK] Szerver leallitva."

