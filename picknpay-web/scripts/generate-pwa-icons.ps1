Add-Type -AssemblyName System.Drawing

$webRoot = Split-Path -Parent $PSScriptRoot
$outputFiles = @(
    @{ Size = 192; Path = Join-Path $webRoot "public/pwa-icon-192.png" },
    @{ Size = 512; Path = Join-Path $webRoot "public/pwa-icon-512.png" }
)

function New-RoundedRectanglePath([float]$X, [float]$Y, [float]$Width, [float]$Height, [float]$Radius) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $diameter = $Radius * 2
    $path.AddArc($X, $Y, $diameter, $diameter, 180, 90)
    $path.AddArc($X + $Width - $diameter, $Y, $diameter, $diameter, 270, 90)
    $path.AddArc($X + $Width - $diameter, $Y + $Height - $diameter, $diameter, $diameter, 0, 90)
    $path.AddArc($X, $Y + $Height - $diameter, $diameter, $diameter, 90, 90)
    $path.CloseFigure()
    return $path
}

foreach ($output in $outputFiles) {
    $bitmap = New-Object System.Drawing.Bitmap($output.Size, $output.Size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.ScaleTransform($output.Size / 512.0, $output.Size / 512.0)

    $background = New-RoundedRectanglePath 16 16 480 480 112
    $backgroundBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        [System.Drawing.RectangleF]::new(16, 16, 480, 480),
        [System.Drawing.Color]::FromArgb(109, 40, 217),
        [System.Drawing.Color]::FromArgb(32, 16, 47),
        45
    )
    $graphics.FillPath($backgroundBrush, $background)

    $bag = New-RoundedRectanglePath 150 218 212 168 18
    $graphics.FillPath([System.Drawing.Brushes]::WhiteSmoke, $bag)

    $handlePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(117, 240, 237), 24)
    $handlePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $handlePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $handle = New-Object System.Drawing.Drawing2D.GraphicsPath
    $handle.AddBezier(198, 222, 198, 154, 314, 154, 314, 222)
    $graphics.DrawPath($handlePen, $handle)

    $checkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(109, 40, 217), 24)
    $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $check = New-Object System.Drawing.Drawing2D.GraphicsPath
    $check.AddLines([System.Drawing.Point[]]@(
        [System.Drawing.Point]::new(214, 302),
        [System.Drawing.Point]::new(243, 331),
        [System.Drawing.Point]::new(300, 272)
    ))
    $graphics.DrawPath($checkPen, $check)

    $bitmap.Save($output.Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $check.Dispose()
    $checkPen.Dispose()
    $handle.Dispose()
    $handlePen.Dispose()
    $bag.Dispose()
    $backgroundBrush.Dispose()
    $background.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}
