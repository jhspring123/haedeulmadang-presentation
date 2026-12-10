param(
  [int]$Port = 8765,
  [string]$Root = (Get-Location).Path
)

$mime = @{
  ".html"  = "text/html; charset=utf-8"
  ".css"   = "text/css; charset=utf-8"
  ".js"    = "application/javascript; charset=utf-8"
  ".mjs"   = "application/javascript; charset=utf-8"
  ".json"  = "application/json; charset=utf-8"
  ".glb"   = "model/gltf-binary"
  ".gltf"  = "model/gltf+json"
  ".png"   = "image/png"
  ".jpg"   = "image/jpeg"
  ".jpeg"  = "image/jpeg"
  ".svg"   = "image/svg+xml"
  ".woff2" = "font/woff2"
  ".woff"  = "font/woff"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  해들마당 3D 웹 발표 로컬 서버 실행 중 (Port $Port)" -ForegroundColor Green
Write-Host "  브라우저 주소: http://localhost:$Port/index.html" -ForegroundColor Yellow
Write-Host "  ※ 발표가 끝날 때까지 이 창을 닫지 마세요!" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Cyan

Start-Process "http://localhost:$Port/index.html"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $relPath = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }
    $fullPath = Join-Path $Root ($relPath -replace '/', '\')

    if ((Test-Path $fullPath) -and -not (Get-Item $fullPath).PSIsContainer) {
      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $res.Headers.Add("Cache-Control", "no-cache")
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      $res.StatusCode = 200
    } else {
      $res.StatusCode = 404
    }
    $res.Close()
  }
} finally {
  $listener.Stop()
}
