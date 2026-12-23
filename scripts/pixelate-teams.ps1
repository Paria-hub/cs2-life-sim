<#
.SYNOPSIS
  Batch-converts authorized local team logo images into crisp 32x32 pixel-art PNGs.
.DESCRIPTION
  Reads all .png / .jpg / .jpeg images from -InputDir, downscales them to -Size x -Size
  using clean bilinear sampling + color quantization (posterized indexed palette look),
  and writes lowercase kebab-case PNG files into -OutputDir (default: public/teams).
  Also prints the ready-to-paste TEAM_LOGO_FILES map for src/components/TeamLogo.tsx.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/pixelate-teams.ps1 -InputDir team-logos-raw
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [string]$OutputDir = "public/teams",

  [ValidateRange(16, 64)]
  [int]$Size = 32,

  [ValidateRange(16, 128)]
  [int]$ColorStep = 42
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $InputDir)) {
  throw "Input directory not found: $InputDir"
}

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

function ConvertTo-Slug([string]$name) {
  $slug = $name.Trim().ToLowerInvariant()
  $slug = [regex]::Replace($slug, "[^a-z0-9]+", "-")
  $slug = $slug.Trim("-")
  return $slug
}

$files = Get-ChildItem -Path $InputDir -File | Where-Object {
  $_.Extension.ToLowerInvariant() -in @(".png", ".jpg", ".jpeg", ".bmp")
}

if ($files.Count -eq 0) {
  Write-Host "No .png/.jpg/.jpeg/.bmp files found in $InputDir"
  exit 0
}

$entries = @()

foreach ($file in $files) {
  $slug = ConvertTo-Slug $file.BaseName
  $outPath = Join-Path $OutputDir "$slug.png"

  $src = [System.Drawing.Bitmap]::FromFile($file.FullName)
  $small = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($small)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBilinear
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half

  # Fit proportionally centered inside the square canvas
  $ratio = [Math]::Min($Size / $src.Width, $Size / $src.Height)
  $w = [Math]::Max(1, [int][Math]::Round($src.Width * $ratio))
  $h = [Math]::Max(1, [int][Math]::Round($src.Height * $ratio))
  $ox = [int][Math]::Floor(($Size - $w) / 2)
  $oy = [int][Math]::Floor(($Size - $h) / 2)

  $g.DrawImage($src, $ox, $oy, $w, $h)
  $g.Dispose()

  # Snap pixels to crisp quantized palette & hard alpha edge
  for ($y = 0; $y -lt $Size; $y++) {
    for ($x = 0; $x -lt $Size; $x++) {
      $c = $small.GetPixel($x, $y)
      if ($c.A -lt 128) {
        $small.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
      } else {
        $r = [Math]::Min(255, [int]([Math]::Round($c.R / $ColorStep) * $ColorStep))
        $gr = [Math]::Min(255, [int]([Math]::Round($c.G / $ColorStep) * $ColorStep))
        $b = [Math]::Min(255, [int]([Math]::Round($c.B / $ColorStep) * $ColorStep))
        $small.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $r, $gr, $b))
      }
    }
  }

  $small.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $small.Dispose()
  $src.Dispose()

  Write-Host "OK  $($file.Name) -> $outPath (${Size}x${Size})"
  $entries += "  `"$slug`": `"$slug.png`""
}

Write-Host ""
Write-Host "=== Copy into TEAM_LOGO_FILES in src/components/TeamLogo.tsx ==="
Write-Host "const TEAM_LOGO_FILES: Record<string, string> = {"
Write-Host ($entries -join ",`n")
Write-Host "};"
