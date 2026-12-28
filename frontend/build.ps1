# Assembles sections/*.html into index.html (works on both file:// and HTTP servers)
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$sectionsDir = Join-Path $root "sections"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$header = [System.IO.File]::ReadAllText((Join-Path $sectionsDir "01-header.html"), $utf8NoBom)
$footer = [System.IO.File]::ReadAllText((Join-Path $sectionsDir "10-footer.html"), $utf8NoBom)

$mainSectionFiles = @(
  "02-hero.html",
  "03-product-range.html",
  "04-industries.html",
  "05-about.html",
  "06-why-choose.html",
  "07-clients.html",
  "08-more-from-cosign.html",
  "09-project-enquiry.html"
)

$mainParts = foreach ($file in $mainSectionFiles) {
  $content = [System.IO.File]::ReadAllText((Join-Path $sectionsDir $file), $utf8NoBom)
  "    <!-- section: $file -->`r`n$content"
}

$mainHtml = $mainParts -join "`r`n`r`n"

$html = @"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Starlight Displays &mdash; Modular Sign Systems</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <link rel="stylesheet" href="css/colors.css" />
  <link rel="stylesheet" href="css/typography.css" />
  <link rel="stylesheet" href="css/base.css" />
  <link rel="stylesheet" href="css/header.css" />
  <link rel="stylesheet" href="css/hero.css" />
  <link rel="stylesheet" href="css/product-range.css" />
  <link rel="stylesheet" href="css/industries.css" />
  <link rel="stylesheet" href="css/about.css" />
  <link rel="stylesheet" href="css/why-choose.css" />
  <link rel="stylesheet" href="css/clients.css" />
  <link rel="stylesheet" href="css/more-from-cosign.css" />
  <link rel="stylesheet" href="css/project-enquiry.css" />
  <link rel="stylesheet" href="css/footer.css" />
  <link rel="stylesheet" href="css/responsive.css" />
</head>
<body>
  <!-- section: 01-header.html -->
$header

  <main class="hero">
$mainHtml
  </main>

  <!-- section: 10-footer.html -->
$footer

  <script src="js/config.js" defer></script>
  <script src="js/navigation.js" defer></script>
  <script src="js/product-tabs.js" defer></script>
  <script src="js/industries.js" defer></script>
  <script src="js/enquiry-form.js" defer></script>
  <script src="js/back-to-top.js" defer></script>
  <script src="js/live-content.js" defer></script>
  <script src="js/main.js" defer></script>
</body>
</html>
"@

[System.IO.File]::WriteAllText((Join-Path $root "index.html"), $html, $utf8NoBom)
Write-Output "Built index.html from $($mainSectionFiles.Count + 2) sections."
