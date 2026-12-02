$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path "package.json")) {
    Write-Error "Execute este script na raiz do projeto feriaflow-frontend (onde esta o package.json)."
    exit 1
}

$sb = New-Object System.Text.StringBuilder
$outFile = Join-Path (Get-Location) "checkout-especifico.txt"

function Add-Section([string]$Title) {
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("================================================================================")
    [void]$sb.AppendLine("  $Title")
    [void]$sb.AppendLine("================================================================================")
}

function Add-Line([string]$Text = "") {
    [void]$sb.AppendLine($Text)
}

Add-Line "FERIAFLOW - CHECKOUT ESPECIFICO DE ARQUITETURA E MODULOS"
Add-Line "Data/Hora: $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')"
Add-Line "Diretorio: $(Get-Location)"

# ================= 1. CHECKLIST DOS BLOCOS 01 A 15 =================
Add-Section "1. CONFERENCIA DE ARQUIVOS OBRIGATORIOS (BLOCOS 01 A 15)"
$esperados = @(
    "package.json",
    "tsconfig.json",
    "vite.config.ts",
    "index.html",
    ".env.example",
    ".gitignore",
    "public/favicon.svg",
    "src/vite-env.d.ts",
    "src/index.css",
    "src/main.tsx",
    "src/App.tsx",
    "src/types/index.ts",
    "src/lib/api.ts",
    "src/lib/errors.ts",
    "src/lib/dates.ts",
    "src/lib/password.ts",
    "src/lib/image.ts",
    "src/lib/download.ts",
    "src/lib/format.ts",
    "src/services/auth.ts",
    "src/services/arquivos.ts",
    "src/services/ferias.ts",
    "src/services/setores.ts",
    "src/services/usuarios.ts",
    "src/services/feriados.ts",
    "src/services/delegacoes.ts",
    "src/services/auditoria.ts",
    "src/services/relatorios.ts",
    "src/context/AuthContext.tsx",
    "src/context/ThemeContext.tsx",
    "src/context/ToastContext.tsx",
    "src/hooks/useAsync.ts",
    "src/hooks/useSetorSelecionado.ts",
    "src/components/ui/cn.ts",
    "src/components/ui/Button.tsx",
    "src/components/ui/Field.tsx",
    "src/components/ui/Card.tsx",
    "src/components/ui/Badge.tsx",
    "src/components/ui/StatusBadge.tsx",
    "src/components/ui/Modal.tsx",
    "src/components/ui/ConfirmDialog.tsx",
    "src/components/ui/Avatar.tsx",
    "src/components/ui/feedback.tsx",
    "src/components/ui/Pagination.tsx",
    "src/components/PageHeader.tsx",
    "src/components/PasswordField.tsx",
    "src/components/DateRangePicker.tsx",
    "src/components/Timeline.tsx",
    "src/components/NavBar.tsx",
    "src/components/AuthShell.tsx",
    "src/components/AppLayout.tsx",
    "src/routes/guards.tsx",
    "src/pages/LoginPage.tsx",
    "src/pages/CadastroPage.tsx",
    "src/pages/NaoEncontradaPage.tsx",
    "src/pages/InicioPage.tsx",
    "src/pages/MeusPedidosPage.tsx",
    "src/pages/SolicitarFeriasPage.tsx",
    "src/pages/GestorCalendarioPage.tsx",
    "src/pages/GestorAprovacoesPage.tsx",
    "src/pages/GestorSetorPage.tsx",
    "src/pages/PerfilPage.tsx",
    "src/pages/AdminSetoresPage.tsx",
    "src/pages/AdminUsuariosPage.tsx",
    "src/pages/AdminFeriadosPage.tsx",
    "src/pages/AdminRelatoriosPage.tsx",
    "src/pages/AdminAuditoriaPage.tsx",
    "src/test/setup.ts"
)

$ausentes = 0
foreach ($item in $esperados) {
    if (Test-Path $item) {
        Add-Line ("[OK]      {0}" -f $item)
    } else {
        Add-Line ("[AUSENTE] {0}" -f $item)
        $ausentes++
    }
}
Add-Line ""
Add-Line "Resumo Checklist: $($esperados.Count - $ausentes)/$($esperados.Count) presentes | $ausentes ausentes."

# ================= 2. AUDITORIA DE ROTAS E PAGINAS =================
Add-Section "2. AUDITORIA DE ROTAS (App.tsx) E NAVEGACAO (NavBar.tsx)"
if (Test-Path "src/App.tsx") {
    Add-Line "Rotas declaradas em src/App.tsx:"
    $appLines = Get-Content "src/App.tsx" -Encoding UTF8
    foreach ($l in $appLines) {
        if ($l -match '<Route\s+path=') {
            Add-Line ("  " + $l.Trim())
        }
    }
}
Add-Line ""
if (Test-Path "src/components/NavBar.tsx") {
    Add-Line "Links/destinos encontrados em src/components/NavBar.tsx:"
    $navLines = Get-Content "src/components/NavBar.tsx" -Encoding UTF8
    foreach ($l in $navLines) {
        if ($l -match "to:\s*'|to=['""]") {
            Add-Line ("  " + $l.Trim())
        }
    }
}

# ================= 3. MAPA DE ENDPOINTS REST CONSUMIDOS =================
Add-Section "3. ENDPOINTS DA API CONSUMIDOS POR src/services/*.ts"
if (Test-Path "src/services") {
    $srvFiles = Get-ChildItem "src/services" -File | Sort-Object Name
    foreach ($sf in $srvFiles) {
        Add-Line "Servico: $($sf.Name)"
        $sLines = Get-Content $sf.FullName -Encoding UTF8
        foreach ($l in $sLines) {
            if ($l -match 'api\.(get|post|put|patch|delete)|baixar') {
                Add-Line ("  " + $l.Trim())
            }
        }
        Add-Line ""
    }
}

# ================= 4. CONFIGURACOES (ENV, VITE, TSCONFIG) =================
Add-Section "4. CONFIGURACOES DE AMBIENTE E COMPILACAO"
foreach ($cfg in @(".env.example", ".env", "vite.config.ts", "tsconfig.json")) {
    Add-Line "--- $cfg ---"
    if (Test-Path $cfg) {
        Add-Line ((Get-Content $cfg -Raw -Encoding UTF8).TrimEnd())
    } else {
        Add-Line "(arquivo nao existe)"
    }
    Add-Line ""
}

# ================= 5. TESTE DE CONECTIVIDADE COM BACK-END LOCAL =================
Add-Section "5. CONECTIVIDADE COM API BACK-END (http://localhost:8080)"
try {
    $health = Invoke-WebRequest -Uri "http://localhost:8080/actuator/health" -TimeoutSec 3 -UseBasicParsing
    Add-Line "GET /actuator/health -> HTTP $($health.StatusCode): $($health.Content)"
} catch {
    Add-Line "GET /actuator/health -> INDISPONIVEL ($($_.Exception.Message))"
}

try {
    $cfgResp = Invoke-WebRequest -Uri "http://localhost:8080/api/auth/config" -TimeoutSec 3 -UseBasicParsing
    Add-Line "GET /api/auth/config -> HTTP $($cfgResp.StatusCode): $($cfgResp.Content)"
} catch {
    Add-Line "GET /api/auth/config -> INDISPONIVEL ($($_.Exception.Message))"
}

[System.IO.File]::WriteAllText($outFile, $sb.ToString(), [System.Text.UTF8Encoding]::new($true))
Write-Host "Checkout Especifico concluido! Arquivo gerado: $outFile" -ForegroundColor Green