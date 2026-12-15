# =====================================================================
# Genereaza documentul Word al proiectului din lectiile Markdown.
#   sursa:   docs/NN-*.md (in ordine) + docs/anexa-*.md (anexele)
#   stiluri: model/eStudent-Aplicatie-curs.docx (copia modelului cursului
#            de baze de date eStudent: antet, subsol, titluri; antetul se schimba mai jos)
#   filtru:  scripts/word.lua (pagina de garda, cuprins, cod, casete)
#   rezultat: word/eStudent-Aplicatie-curs.docx
# Necesita doar pandoc (https://pandoc.org/installing.html).
# Utilizare (din radacina proiectului):
#   powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1
# =====================================================================
param([string]$Etapa = "")

$ErrorActionPreference = "Stop"
$radacina = Split-Path -Parent $PSScriptRoot
Set-Location $radacina

$lectii = @(Get-ChildItem docs -Filter "*.md" | Where-Object { $_.Name -match "^\d\d-" } | Sort-Object Name)
if ($lectii.Count -eq 0) { throw "Nu exista lectii in docs/." }

# etapa implicita = numarul ultimei lectii
if ($Etapa -eq "") { $Etapa = "etapa-" + $lectii[-1].Name.Substring(0, 2) }

$surse = @($lectii | ForEach-Object { "docs/" + $_.Name })
$surse += @(Get-ChildItem docs -Filter "anexa-*.md" | Sort-Object Name | ForEach-Object { "docs/" + $_.Name })

$model = Get-ChildItem model -Filter "*.docx" | Select-Object -First 1
New-Item -ItemType Directory -Force word | Out-Null
$iesire = "word/eStudent-Aplicatie-curs.docx"

# Copie a modelului, completata cu stilurile din scripts/stiluri-extra.xml
# (tabele, cod in text, paragrafe). Modelul original ramane neschimbat.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$referinta = Join-Path ([System.IO.Path]::GetTempPath()) "estudent-app-referinta.docx"
Copy-Item $model.FullName $referinta -Force
$extra = (Get-Content scripts/stiluri-extra.xml -Raw -Encoding UTF8) -replace '(?s)<!--.*?-->', ''
$zip = [System.IO.Compression.ZipFile]::Open($referinta, "Update")
try {
    $intrare = $zip.GetEntry("word/styles.xml")
    $cititor = New-Object System.IO.StreamReader($intrare.Open(), [System.Text.Encoding]::UTF8)
    $stiluri = $cititor.ReadToEnd(); $cititor.Close()
    $stiluri = $stiluri.Replace("</w:styles>", $extra.Trim() + "</w:styles>")
    $intrare.Delete()
    $scriitor = New-Object System.IO.StreamWriter($zip.CreateEntry("word/styles.xml").Open(), (New-Object System.Text.UTF8Encoding($false)))
    $scriitor.Write($stiluri); $scriitor.Close()

    # Pandoc ia proprietatile paginii (antet, subsol, margini) din PRIMA sectiune a
    # modelului, iar in model prima sectiune este pagina de garda, fara antet.
    # In copie pastram doar ultima sectiune (cea cu antetul si numarul paginii),
    # cu "prima pagina diferita": pagina de garda ramane fara antet, ca in model.
    $intrare = $zip.GetEntry("word/document.xml")
    $cititor = New-Object System.IO.StreamReader($intrare.Open(), [System.Text.Encoding]::UTF8)
    $document = $cititor.ReadToEnd(); $cititor.Close()
    $radacinaXml = [regex]::Match($document, '<w:document[^>]*>').Value
    $sectiuni = [regex]::Matches($document, '(?s)<w:sectPr[ >].*?</w:sectPr>')
    $sectiune = $sectiuni[$sectiuni.Count - 1].Value -replace '<w:docGrid', '<w:titlePg/><w:docGrid'
    $intrare.Delete()
    $scriitor = New-Object System.IO.StreamWriter($zip.CreateEntry("word/document.xml").Open(), (New-Object System.Text.UTF8Encoding($false)))
    $scriitor.Write('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + $radacinaXml +
                    '<w:body><w:p/>' + $sectiune + '</w:body></w:document>')
    $scriitor.Close()
    # imaginile modelului (din capitolele cursului de baze de date) nu sunt folosite:
    # le scoatem, altfel pandoc le copiaza in fiecare document generat
    foreach ($imagine in @($zip.Entries | Where-Object { $_.FullName -match '^word/media/' })) { $imagine.Delete() }
    $intrare = $zip.GetEntry("word/_rels/document.xml.rels")
    $cititor = New-Object System.IO.StreamReader($intrare.Open(), [System.Text.Encoding]::UTF8)
    $relatii = $cititor.ReadToEnd(); $cititor.Close()
    $relatii = $relatii -replace '<Relationship [^>]*Target="media/[^"]*"[^>]*/>', ''
    $intrare.Delete()
    $scriitor = New-Object System.IO.StreamWriter($zip.CreateEntry("word/_rels/document.xml.rels").Open(), (New-Object System.Text.UTF8Encoding($false)))
    $scriitor.Write($relatii); $scriitor.Close()
    # antetul paginilor: titlul acestui curs
    foreach ($antet in @($zip.Entries | Where-Object { $_.FullName -match '^word/header\d+\.xml$' })) {
        $nume = $antet.FullName
        $cititor = New-Object System.IO.StreamReader($antet.Open(), [System.Text.Encoding]::UTF8)
        $xml = $cititor.ReadToEnd(); $cititor.Close()
        # (textele au diacritice: le scriem cu codurile lor, ca fisierul sa ramana ASCII)
        $vechi = "Baze de date " + [char]0x0219 + "i limbajul SQL"
        $nou = "Aplica" + [char]0x021B + "ia web eStudent"
        $xml = $xml.Replace($vechi, $nou)
        $antet.Delete()
        $scriitor = New-Object System.IO.StreamWriter($zip.CreateEntry($nume).Open(), (New-Object System.Text.UTF8Encoding($false)))
        $scriitor.Write($xml); $scriitor.Close()
    }
}
finally { $zip.Dispose() }

$argumente = @("-f", "gfm", "-t", "docx",
               "--reference-doc=$referinta",
               "--lua-filter=scripts/word.lua",
               "--resource-path=docs;.",
               "-M", "etapa=$Etapa",
               "-o", $iesire) + $surse
& pandoc @argumente
if ($LASTEXITCODE -ne 0) { throw "pandoc a esuat." }
Write-Host "Generat $iesire ($Etapa) din $($surse.Count) fisiere."
