$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path "package.json")) {
    Write-Error "Execute este script na raiz do projeto feriaflow-frontend (onde esta o package.json)."
    exit 1
}

$sb = New-Object System.Text.StringBuilder
$outFile = Join-Path (Get-Location) "checkout-problemas.txt"
$achados = New-Object System.Collections.Generic.List[string]

function Add-Section([string]$Title) {
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("================================================================================")
    [void]$sb.AppendLine("  $Title")
    [void]$sb.AppendLine("================================================================================")
}

function Add-Line([string]$Text = "") {
    [void]$sb.AppendLine($Text)
}

function Registrar-Achado([string]$Nivel, [string]$Local, [string]$Descricao) {
    $achados.Add("[$Nivel] $Local -> $Descricao")
}

Add-Line "FERIAFLOW - CHECKOUT DE DIAGNOSTICO E BUSCA DE POSSIVEIS PROBLEMAS"
Add-Line "Data/Hora: $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')"
Add-Line "Diretorio: $(Get-Location)"

# ================= 1. COMPILACAO TYPESCRIPT ESTRITA =================
Add-Section "1. DIAGNOSTICO TYPESCRIPT (npx tsc --noEmit)"
$tscOut = npx tsc --noEmit --pretty false -p . 2>&1 | Out-String
$tscCode = $LASTEXITCODE
if ($tscCode -eq 0) {
    Add-Line "RESULTADO: 0 erros de tipagem encontrados."
} else {
    Add-Line "RESULTADO: Falha na verificacao de tipos (exit code $tscCode):"
    Add-Line $tscOut.TrimEnd()
    Registrar-Achado "CRITICO" "TypeScript (tsc)" "Encontrados erros de compilacao TS (ver Secao 1)."
}

# ================= 2. BUILD DE PRODUCAO (VITE + TAILWIND CSS V4) =================
Add-Section "2. DIAGNOSTICO DE BUILD (npm run build)"
$buildOut = npm run build 2>&1 | Out-String
$buildCode = $LASTEXITCODE
if ($buildCode -eq 0) {
    Add-Line "RESULTADO: Build de producao concluido com sucesso."
    Add-Line $buildOut.TrimEnd()
} else {
    Add-Line "RESULTADO: Falha no build de producao (exit code $buildCode):"
    Add-Line $buildOut.TrimEnd()
    Registrar-Achado "CRITICO" "Vite / CSS Build" "Falha no npm run build (ver Secao 2)."
}

# ================= 3. SUITE DE TESTES (VITEST) =================
Add-Section "3. DIAGNOSTICO DE TESTES AUTOMATIZADOS (npm test -- --run)"
$testFiles = Get-ChildItem "src" -Recurse -File | Where-Object { $_.Name -match '\.(test|spec)\.(ts|tsx)$' }
Add-Line "Arquivos de teste encontrados em src/: $($testFiles.Count)"
$testOut = npm test -- --run 2>&1 | Out-String
$testCode = $LASTEXITCODE
Add-Line $testOut.TrimEnd()
if ($testCode -ne 0) {
    Registrar-Achado "ALERTA" "Vitest (npm test)" "Execucao de testes retornou exit code $testCode (ver Secao 3)."
}

# ================= 4. VARREDURA ESTATICA DE CODIGO E CSS =================
Add-Section "4. VARREDURA ESTATICA (CSS, ENCODING, IMPORTS, DATAS, SEGURANCA)"

# 4.1 Seletor CSS invalido em src/index.css
if (Test-Path "src/index.css") {
    $cssLines = Get-Content "src/index.css" -Encoding UTF8
    for ($i = 0; $i -lt $cssLines.Count; $i++) {
        if ($cssLines[$i] -match '^\s*-\s*\{') {
            $msg = "Linha $($i + 1): seletor CSS invalido '$($cssLines[$i].Trim())' (deve ser '* {')"
            Add-Line "[CSS] src/index.css -> $msg"
            Registrar-Achado "CRITICO" "src/index.css:$($i + 1)" $msg
        }
    }
}

# 4.2 Verificacao de .env rastreado no Git
$envTracked = git ls-files .env 2>&1 | Out-String
if (-not [string]::IsNullOrWhiteSpace($envTracked)) {
    Add-Line "[SEGURANCA] Arquivo .env esta rastreado pelo Git!"
    Registrar-Achado "CRITICO" ".gitignore / Git" "Arquivo .env rastreado no repositorio."
} else {
    Add-Line "[OK] Arquivo .env nao esta rastreado pelo Git."
}

# 4.3 Varredura linha a linha em src/ (regex 100% ASCII)
$srcFiles = Get-ChildItem "src" -Recurse -File | Sort-Object FullName
$cA = [char]0x00C3
$cE = [char]0x00E2
$cRep = [char]0xFFFD
$mojibakeRegex = "$cA[\u0080-\u00BF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013-\u203A\u20AC\u2122]|$cE\u20AC|$cRep"

foreach ($f in $srcFiles) {
    $rel = $f.FullName.Substring((Get-Location).Path.Length + 1)
    $lines = Get-Content $f.FullName -Encoding UTF8
    $dirAtual = Split-Path -Parent $f.FullName

    for ($idx = 0; $idx -lt $lines.Count; $idx++) {
        $ln = $lines[$idx]
        $num = $idx + 1

        # Encoding / Mojibake
        if ($ln -cmatch $mojibakeRegex) {
            Add-Line "[ENCODING] ${rel}:${num} -> possivel mojibake: $($ln.Trim())"
            Registrar-Achado "ALERTA" "${rel}:${num}" "Possivel caractere corrompido (mojibake)."
        }

        # toISOString().slice(0, 10) em vez de hojeISO()
        if ($ln -match 'toISOString\(\)\.slice\(0,\s*10\)') {
            Add-Line "[DATA/UTC] ${rel}:${num} -> uso de toISOString().slice(0, 10): $($ln.Trim())"
            Registrar-Achado "ALERTA" "${rel}:${num}" "Uso de data UTC em vez de hojeISO() local."
        }

        # console.log / debugger / dangerouslySetInnerHTML
        if ($ln -match '\b(console\.log|debugger|dangerouslySetInnerHTML)\b') {
            Add-Line "[QUALIDADE] ${rel}:${num} -> $($ln.Trim())"
            Registrar-Achado "INFO" "${rel}:${num}" "Ocorrencia de console.log / debugger / dangerouslySetInnerHTML."
        }

        # TODO / FIXME
        if ($ln -match '\b(TODO|FIXME|HACK|XXX)\b') {
            Add-Line "[PENDENCIA] ${rel}:${num} -> $($ln.Trim())"
            Registrar-Achado "INFO" "${rel}:${num}" "Marcador TODO/FIXME encontrado."
        }

        # Imports relativos quebrados
        if ($ln -match '^\s*import\s+.*from\s+[''"](\.[^''"]+)[''"]') {
            $imp = $Matches[1]
            $baseTarget = Join-Path $dirAtual $imp
            $candidatos = @(
                $baseTarget,
                "$baseTarget.ts",
                "$baseTarget.tsx",
                "$baseTarget.js",
                "$baseTarget.jsx",
                "$baseTarget.css",
                (Join-Path $baseTarget "index.ts"),
                (Join-Path $baseTarget "index.tsx")
            )
            $existe = $false
            foreach ($c in $candidatos) {
                if (Test-Path $c) { $existe = $true; break }
            }
            if (-not $existe) {
                Add-Line "[IMPORT] ${rel}:${num} -> import relativo nao encontrado: '$imp'"
                Registrar-Achado "CRITICO" "${rel}:${num}" "Import relativo quebrado: '$imp'."
            }
        }
    }
}

# ================= 5. SUMARIO CONSOLIDADO DE ACHADOS =================
Add-Section "5. SUMARIO CONSOLIDADO DE PROBLEMAS ENCONTRADOS ($($achados.Count))"
if ($achados.Count -eq 0) {
    Add-Line "Nenhum problema encontrado na varredura automatica!"
} else {
    foreach ($a in $achados) {
        Add-Line "  * $a"
    }
}

[System.IO.File]::WriteAllText($outFile, $sb.ToString(), [System.Text.UTF8Encoding]::new($true))
Write-Host "Checkout de Problemas concluido! Arquivo gerado: $outFile" -ForegroundColor Yellow
Write-Host "Total de achados registrados: $($achados.Count)" -ForegroundColor Cyan