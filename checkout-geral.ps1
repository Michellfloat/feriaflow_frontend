$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path "package.json")) {
    Write-Error "Execute este script na raiz do projeto feriaflow-frontend (onde esta o package.json)."
    exit 1
}

$sb = New-Object System.Text.StringBuilder
$outFile = Join-Path (Get-Location) "checkout-geral.txt"

function Add-Section([string]$Title) {
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("================================================================================")
    [void]$sb.AppendLine("  $Title")
    [void]$sb.AppendLine("================================================================================")
}

function Add-Line([string]$Text = "") {
    [void]$sb.AppendLine($Text)
}

function Run-Cmd([string]$Label, [scriptblock]$Cmd) {
    Add-Line "--- $Label ---"
    try {
        $output = & $Cmd 2>&1 | Out-String
        if ([string]::IsNullOrWhiteSpace($output)) {
            Add-Line "(sem saida)"
        } else {
            Add-Line $output.TrimEnd()
        }
    } catch {
        Add-Line "[ERRO AO EXECUTAR]: $($_.Exception.Message)"
    }
    Add-Line ""
}

# ================= CABECALHO =================
Add-Line "FERIAFLOW - CHECKOUT GERAL DO PROJETO"
Add-Line "Data/Hora: $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')"
Add-Line "Diretorio: $(Get-Location)"
Add-Line "Maquina/Usuario: $env:COMPUTERNAME / $env:USERNAME"

# ================= 1. AMBIENTE E FERRAMENTAS =================
Add-Section "1. AMBIENTE E VERSOES DE FERRAMENTAS"
Run-Cmd "Node.js" { node -v }
Run-Cmd "npm" { npm -v }
Run-Cmd "Git" { git --version }
Run-Cmd "Java (se disponivel)" { java -version }
Run-Cmd "Docker (se disponivel)" { docker --version }

# ================= 2. CONTROLE DE VERSAO (GIT - FRONT-END) =================
Add-Section "2. GIT - FERIAFLOW FRONT-END"
Run-Cmd "Branches locais e remotas" { git branch -a }
Run-Cmd "Remotes configurados" { git remote -v }
Run-Cmd "Status da arvore de trabalho" { git status -s }
Run-Cmd "Ultimos 10 commits" { git log --oneline -n 10 }

# ================= 3. LOCALIZACAO E GIT DO BACK-END (SE EXISTIR) =================
Add-Section "3. VERIFICACAO DE DIRETORIO BACK-END (AUTO-DETECCAO)"
$candidatosBack = @(
    "..\feriaflow-backend\feriaflow",
    "..\feriaflow-backend",
    "..\feriaflow_backend\feriaflow",
    "..\feriaflow_backend",
    "..\..\feriaflow-backend\feriaflow",
    "..\..\feriaflow_backend\feriaflow"
)
$backEncontrado = $null
foreach ($cand in $candidatosBack) {
    if (Test-Path (Join-Path $cand "pom.xml")) {
        $backEncontrado = (Resolve-Path $cand).Path
        break
    }
}

if ($backEncontrado) {
    Add-Line "Back-End localizado em: $backEncontrado"
    Push-Location $backEncontrado
    Run-Cmd "Branches Back-End" { git branch -a }
    Run-Cmd "Status Git Back-End" { git status -s }
    Run-Cmd "Ultimos 5 commits Back-End" { git log --oneline -n 5 }
    Pop-Location
} else {
    Add-Line "Diretorio do Back-End (pom.xml) nao encontrado nos caminhos irmaos padrao."
}

# ================= 4. INVENTARIO DE ARQUIVOS DO FRONT-END =================
Add-Section "4. INVENTARIO ESTRUTURAL DO FRONT-END (src/ e raiz)"
$raizArquivos = Get-ChildItem -File | Sort-Object Name
Add-Line "Arquivos na raiz ($($raizArquivos.Count)):"
foreach ($f in $raizArquivos) {
    Add-Line ("  - {0,-28} ({1} bytes)" -f $f.Name, $f.Length)
}
Add-Line ""

$srcArquivos = Get-ChildItem "src" -Recurse -File | Sort-Object FullName
$totalLinhas = 0
Add-Line "Arquivos dentro de src/ ($($srcArquivos.Count)):"
foreach ($f in $srcArquivos) {
    $rel = $f.FullName.Substring((Get-Location).Path.Length + 1)
    $linhas = (Get-Content $f.FullName -Encoding UTF8).Count
    $totalLinhas += $linhas
    Add-Line ("  - {0,-52} | {1,4} linhas | {2,6} bytes" -f $rel, $linhas, $f.Length)
}
Add-Line ""
Add-Line "Total geral em src/: $($srcArquivos.Count) arquivos | $totalLinhas linhas de codigo."

# ================= 5. DEPENDENCIAS E SCRIPTS (package.json) =================
Add-Section "5. PACKAGE.JSON (SCRIPTS E DEPENDENCIAS)"
$pkg = Get-Content "package.json" -Raw -Encoding UTF8 | ConvertFrom-Json
Add-Line "Nome: $($pkg.name) | Versao: $($pkg.version)"
Add-Line ""
Add-Line "Scripts:"
$pkg.scripts.PSObject.Properties | ForEach-Object { Add-Line ("  - {0}: {1}" -f $_.Name, $_.Value) }
Add-Line ""
Add-Line "Dependencies:"
$pkg.dependencies.PSObject.Properties | ForEach-Object { Add-Line ("  - {0}: {1}" -f $_.Name, $_.Value) }
Add-Line ""
Add-Line "DevDependencies:"
$pkg.devDependencies.PSObject.Properties | ForEach-Object { Add-Line ("  - {0}: {1}" -f $_.Name, $_.Value) }

# ================= 6. RESUMO EXECUTIVO DE SAUDE =================
Add-Section "6. RESUMO RAPIDO DE SAUDE (BUILD, TIPAGEM E TESTES)"
$temEnv = Test-Path ".env"
$temNodeModules = Test-Path "node_modules"
Add-Line ("Arquivo .env presente:        {0}" -f $(if ($temEnv) { "SIM" } else { "NAO (usando fallback / .env.example)" }))
Add-Line ("Pasta node_modules presente:  {0}" -f $(if ($temNodeModules) { "SIM" } else { "NAO" }))

$null = npx tsc --noEmit -p . 2>&1
$tscOk = ($LASTEXITCODE -eq 0)
Add-Line ("Typecheck (npx tsc --noEmit): {0}" -f $(if ($tscOk) { "OK (0 erros)" } else { "FALHOU (exit code $LASTEXITCODE)" }))

$null = npm run build 2>&1
$buildOk = ($LASTEXITCODE -eq 0)
Add-Line ("Build Vite (npm run build):   {0}" -f $(if ($buildOk) { "OK" } else { "FALHOU (exit code $LASTEXITCODE)" }))

$null = npm test -- --run 2>&1
$testOk = ($LASTEXITCODE -eq 0)
Add-Line ("Testes (npm test -- --run):   {0}" -f $(if ($testOk) { "OK" } else { "FALHOU / SEM TESTES (exit code $LASTEXITCODE)" }))

[System.IO.File]::WriteAllText($outFile, $sb.ToString(), [System.Text.UTF8Encoding]::new($true))
Write-Host "Checkout Geral concluido! Arquivo gerado: $outFile" -ForegroundColor Green