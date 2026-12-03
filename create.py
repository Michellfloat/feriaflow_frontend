import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

# Palette matching FeriaFlow (Deep Teal / Slate)
HEX_BRAND = "0F5C6E"       # Deep Teal
HEX_BRAND_DARK = "0A3D49"  # Darker Teal
HEX_BRAND_SOFT = "E6F2F5"  # Soft Teal tint
HEX_SLATE = "1E293B"       # Dark Slate text
HEX_MUTED = "475569"       # Muted Slate
HEX_BORDER = "CBD5E1"      # Subtle Border
HEX_ZEBRA = "F8FAFC"       # Table alternating row
HEX_OK_BG = "DCFCE7"       # Soft Green
HEX_OK_BD = "15803D"       # Green border
HEX_CODE_BG = "F1F5F9"     # Code block background

COLOR_BRAND = RGBColor(0x0F, 0x5C, 0x6E)
COLOR_BRAND_DARK = RGBColor(0x0A, 0x3D, 0x49)
COLOR_SLATE = RGBColor(0x1E, 0x29, 0x3B)
COLOR_MUTED = RGBColor(0x47, 0x55, 0x69)
COLOR_WHITE = RGBColor(0xFF, 0xFF, 0xFF)
COLOR_OK = RGBColor(0x16, 0x65, 0x34)

def set_cell_shading(cell, color_hex):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def set_cell_margins(cell, top=95, bottom=95, left=130, right=130):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_table_borders(table, color=HEX_BORDER, sz="4"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def prevent_row_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement('w:cantSplit'))

def repeat_header_row(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement('w:tblHeader'))

def add_p_bottom_border(paragraph, color_hex=HEX_BRAND, sz="12"):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="4" w:color="{color_hex}"/>'
        f'</w:pBdr>'
    )
    pPr.append(pBdr)

def add_page_number_to_run(run):
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls('w'))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls('w'))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls('w'))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls('w'))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)

def add_numpages_to_run(run):
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls('w'))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> NUMPAGES </w:instrText>' % nsdecls('w'))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls('w'))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls('w'))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)

doc = Document()

# Page setup (A4)
for section in doc.sections:
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.75)
    section.left_margin = Inches(0.72)
    section.right_margin = Inches(0.72)
    section.different_first_page_header_footer = True

    # Running Header (pages 2+)
    header = section.header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hrun = hp.add_run("FeriaFlow  |  Relatório Geral Consolidado de Engenharia, Testes e Governança  |  03/12/2026")
    hrun.font.name = "Calibri"
    hrun.font.size = Pt(8.5)
    hrun.font.color.rgb = COLOR_MUTED

    # Running Footer (pages 2+)
    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fr1 = fp.add_run("Documento Técnico Consolidado  •  Página ")
    fr1.font.name = "Calibri"
    fr1.font.size = Pt(8.5)
    fr1.font.color.rgb = COLOR_MUTED
    fr_pg = fp.add_run()
    fr_pg.font.name = "Calibri"
    fr_pg.font.size = Pt(8.5)
    fr_pg.font.color.rgb = COLOR_MUTED
    add_page_number_to_run(fr_pg)
    fr2 = fp.add_run(" de ")
    fr2.font.name = "Calibri"
    fr2.font.size = Pt(8.5)
    fr2.font.color.rgb = COLOR_MUTED
    fr_num = fp.add_run()
    fr_num.font.name = "Calibri"
    fr_num.font.size = Pt(8.5)
    fr_num.font.color.rgb = COLOR_MUTED
    add_numpages_to_run(fr_num)

normal_style = doc.styles['Normal']
normal_style.font.name = 'Calibri'
normal_style.font.size = Pt(10.2)
normal_style.font.color.rgb = COLOR_SLATE
normal_style.paragraph_format.space_after = Pt(5.5)
normal_style.paragraph_format.line_spacing = 1.15

def add_section_heading(num_str, title_str):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(15)
    p.paragraph_format.space_after = Pt(7)
    p.paragraph_format.keep_with_next = True
    add_p_bottom_border(p, HEX_BRAND, "10")
    r_num = p.add_run(f"{num_str}  ")
    r_num.font.name = "Calibri"
    r_num.font.size = Pt(13.5)
    r_num.font.bold = True
    r_num.font.color.rgb = COLOR_BRAND
    r_tit = p.add_run(title_str)
    r_tit.font.name = "Calibri"
    r_tit.font.size = Pt(13.5)
    r_tit.font.bold = True
    r_tit.font.color.rgb = COLOR_BRAND_DARK
    return p

def add_sub_heading(title_str):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(title_str)
    r.font.name = "Calibri"
    r.font.size = Pt(11.2)
    r.font.bold = True
    r.font.color.rgb = COLOR_BRAND
    return p

def add_body(text, bold_prefix=None, space_after=5.5):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if bold_prefix:
        rb = p.add_run(bold_prefix)
        rb.bold = True
        rb.font.color.rgb = COLOR_SLATE
    r = p.add_run(text)
    r.font.color.rgb = COLOR_SLATE
    return p

def add_bullet(text, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_after = Pt(3.5)
    p.paragraph_format.line_spacing = 1.12
    if bold_prefix:
        rb = p.add_run(bold_prefix)
        rb.bold = True
        rb.font.color.rgb = COLOR_SLATE
    r = p.add_run(text)
    r.font.color.rgb = COLOR_SLATE
    return p

def add_callout(title, body_lines, bg_hex=HEX_BRAND_SOFT, border_hex=HEX_BRAND, title_color=COLOR_BRAND_DARK):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(6.83)
    cell = tbl.cell(0, 0)
    set_cell_shading(cell, bg_hex)
    set_cell_margins(cell, top=110, bottom=110, left=170, right=150)
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="none"/>'
        f'<w:bottom w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border_hex}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    prevent_row_split(tbl.rows[0])

    p0 = cell.paragraphs[0]
    p0.paragraph_format.space_after = Pt(3.5)
    rt = p0.add_run(title)
    rt.bold = True
    rt.font.size = Pt(10.2)
    rt.font.color.rgb = title_color

    for idx, line in enumerate(body_lines):
        pl = cell.add_paragraph()
        pl.paragraph_format.space_after = Pt(0 if idx == len(body_lines) - 1 else 3)
        pl.paragraph_format.line_spacing = 1.12
        rl = pl.add_run(line)
        rl.font.size = Pt(9.5)
        rl.font.color.rgb = COLOR_SLATE

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)

def add_code_block(title, code_text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(6.83)
    cell = tbl.cell(0, 0)
    set_cell_shading(cell, HEX_CODE_BG)
    set_cell_margins(cell, top=95, bottom=95, left=145, right=145)
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>'
        f'<w:left w:val="single" w:sz="16" w:space="0" w:color="{HEX_BRAND}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    prevent_row_split(tbl.rows[0])

    p0 = cell.paragraphs[0]
    p0.paragraph_format.space_after = Pt(3.5)
    rt = p0.add_run(title)
    rt.bold = True
    rt.font.size = Pt(9)
    rt.font.color.rgb = COLOR_BRAND_DARK

    pc = cell.add_paragraph()
    pc.paragraph_format.space_after = Pt(0)
    pc.paragraph_format.line_spacing = 1.08
    rc = pc.add_run(code_text)
    rc.font.name = "Consolas"
    rc.font.size = Pt(8.5)
    rc.font.color.rgb = COLOR_SLATE

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)

def add_styled_table(headers, rows_data, col_widths):
    tbl = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_table_borders(tbl, HEX_BORDER, "4")

    hdr_row = tbl.rows[0]
    repeat_header_row(hdr_row)
    prevent_row_split(hdr_row)
    for c_idx, h_text in enumerate(headers):
        cell = hdr_row.cells[c_idx]
        cell.width = Inches(col_widths[c_idx])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(cell, HEX_BRAND_DARK)
        set_cell_margins(cell, top=95, bottom=95, left=100, right=100)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h_text)
        r.bold = True
        r.font.size = Pt(9.2)
        r.font.color.rgb = COLOR_WHITE

    for r_idx, row_vals in enumerate(rows_data):
        row = tbl.rows[r_idx + 1]
        prevent_row_split(row)
        bg = HEX_ZEBRA if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_vals):
            cell = row.cells[c_idx]
            cell.width = Inches(col_widths[c_idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            set_cell_shading(cell, bg)
            set_cell_margins(cell, top=80, bottom=80, left=100, right=100)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.12
            if isinstance(val, tuple):
                rb = p.add_run(val[0])
                rb.bold = True
                rb.font.size = Pt(9.0)
                rb.font.color.rgb = COLOR_SLATE
                rt = p.add_run(val[1])
                rt.font.size = Pt(9.0)
                rt.font.color.rgb = COLOR_SLATE
            else:
                r = p.add_run(str(val))
                r.font.size = Pt(9.0)
                if c_idx == 0:
                    r.bold = True
                r.font.color.rgb = COLOR_SLATE

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)
    return tbl

# ==================== BANNER ====================
banner = doc.add_table(rows=1, cols=1)
banner.alignment = WD_TABLE_ALIGNMENT.CENTER
banner.autofit = False
banner.columns[0].width = Inches(6.83)
bcell = banner.cell(0, 0)
set_cell_shading(bcell, HEX_BRAND_DARK)
set_cell_margins(bcell, top=210, bottom=210, left=230, right=230)

bp1 = bcell.paragraphs[0]
bp1.paragraph_format.space_after = Pt(4)
br_kicker = bp1.add_run("SISTEMA FERIAFLOW  •  RELATÓRIO EXECUTIVO E TÉCNICO CONSOLIDADO")
br_kicker.font.size = Pt(9.2)
br_kicker.font.bold = True
br_kicker.font.color.rgb = RGBColor(0x99, 0xD5, 0xE2)

bp2 = bcell.add_paragraph()
bp2.paragraph_format.space_after = Pt(6)
br_title = bp2.add_run("Relatório Geral: Back-End (B1–B8), Front-End (01–20), Testes, Governança e Implantação")
br_title.font.size = Pt(18.0)
br_title.font.bold = True
br_title.font.color.rgb = COLOR_WHITE

bp3 = bcell.add_paragraph()
bp3.paragraph_format.space_after = Pt(0)
br_sub = bp3.add_run("Consolidação integral do Back-End (Java 25 / Spring Boot / Seed / Actuator / Testcontainers) e Front-End (React 19 / TypeScript / Tailwind CSS v4 / 74 testes Vitest), auditorias de checkout, correções saneadas, estratégia Git, Rulesets e CI/CD.")
br_sub.font.size = Pt(9.6)
br_sub.font.color.rgb = RGBColor(0xE2, 0xE8, 0xF0)

sp0 = doc.add_paragraph()
sp0.paragraph_format.space_after = Pt(5)

# Metadata Summary Grid
meta_rows = [
    [("Data de Consolidação: ", "03/12/2026"), ("Status Global: ", "Back-End (B1–B8) e Front-End (01–20) 100% Concluídos e Validados")],
    [("Stack Back-End: ", "Java 25 (Temurin LTS), Spring Boot, PostgreSQL 16, Actuator"), ("Stack Front-End: ", "React 19.3.1, TypeScript 7.0.2, Vite 8.4.0, Tailwind v4.3.5")],
    [("Cobertura Front-End: ", "72 arquivos | 8 suítes Vitest (74/74 testes passando)"), ("Cobertura Back-End: ", "Testes unitários + IT (Testcontainers Postgres 16 + Actuator)")],
    [("Qualidade Build: ", "0 erros TypeScript | 0 warnings CSS/Vite | Maven BUILD SUCCESS"), ("Seed de Desenvolvimento: ", "4 setores + 9 usuários (3 ADMIN, 3 GESTOR, 3 COLABORADOR)")],
    [("Estratégia Git: ", "main (Produção)  •  homolog (Homologação)  •  dev (Desenvolvimento)"), ("Governança & CI/CD: ", ".github/CODEOWNERS, PR Template, ci.yml e Branch Rulesets")],
]
meta_tbl = doc.add_table(rows=len(meta_rows), cols=2)
meta_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
meta_tbl.autofit = False
set_table_borders(meta_tbl, HEX_BORDER, "4")
for r_i, r_data in enumerate(meta_rows):
    row = meta_tbl.rows[r_i]
    prevent_row_split(row)
    for c_i, tup in enumerate(r_data):
        c = row.cells[c_i]
        c.width = Inches(3.415)
        set_cell_shading(c, HEX_ZEBRA if r_i % 2 == 0 else "FFFFFF")
        set_cell_margins(c, top=70, bottom=70, left=105, right=105)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        rb = p.add_run(tup[0])
        rb.bold = True
        rb.font.size = Pt(8.8)
        rb.font.color.rgb = COLOR_BRAND_DARK
        rv = p.add_run(tup[1])
        rv.font.size = Pt(8.8)
        rv.font.color.rgb = COLOR_SLATE

# ==================== SECTION 1: VISAO GERAL DOS BLOCOS BACK-END ====================
add_section_heading("1.", "Back-End (feriaflow-backend) — Consolidação dos Blocos B1 a B8")

add_body(
    "O back-end em Java 25 e Spring Boot recebeu 8 blocos sequenciais de evolução e estabilização, cobrindo desde "
    "transações e fuso horário até conteinerização Docker, seed idempotente de desenvolvimento, endpoint de saúde "
    "(/actuator/health) e testes unitários e de integração com PostgreSQL 16 real via Testcontainers:"
)

back_headers = ["Bloco", "Arquivos Criados / Alterados", "Entregas Técnicas e Resultados Validados"]
back_rows = [
    [
        "Bloco B1\nTransações e Clock",
        "FeriasService.java\nFeriadoController.java",
        "Remoção de @Transactional(readOnly = true) externo em FeriasService.verificarDisponibilidade, eliminando UnexpectedRollbackException (HTTP 500) nas rejeições de regras da CLT. Injeção de Clock em America/Sao_Paulo no FeriadoController."
    ],
    [
        "Bloco B2\nMembros do Setor",
        "SetorController.java, SetorService.java, UsuarioRepository.java, MembroResponseDTO.java, SetorServiceTest.java",
        "Implementação do endpoint GET /api/setores/{id}/membros retornando colaboradores ativos ordenados por nome, com validação de permissão de gestão e cobertura unitária."
    ],
    [
        "Bloco B3\nSaneamento UTF-8",
        "FeriasService, RegrasCltService, FeriadoService, UsuarioMapper, Flyway V3, application.properties, scripts",
        "Correção integral de mojibake UTF-8 em mensagens de erro, validações da CLT, migrations SQL e scripts de configuração."
    ],
    [
        "Bloco B4\nDocker Multi-Stage",
        "Dockerfile\ndocker-compose.yml",
        "Imagem Java 25 com fontconfig, ttf-dejavu (geração de PDF/XLSX), tzdata e HEALTHCHECK. Docker Compose com PostgreSQL 16 UTF-8, rede dedicada feriaflow_net e healthchecks."
    ],
    [
        "Bloco B5\nContrato & Testes IT",
        "FluxoCompletoIT, AprovacaoConcorrenteIT, SetorResponseDTO.java",
        "Validação da suíte de integração completa e conferência do contrato SetorResponseDTO (id, nome, limiteSimultaneo, gestorId, gestorNome, criadoEm)."
    ],
    [
        "Bloco B6\nSeed de Dados & Actuator",
        "DataInitializer.java, SetorRepository.java, AdminBootstrapRunner.java, SecurityConfig.java, pom.xml, application*.properties, docker-compose.yml, .env.example",
        "Criação do DataInitializer (@Order(100), após AdminBootstrapRunner @Order(1)) com 4 setores (Tecnologia, Financeiro, Operações e Recursos Humanos sem gestor titular) e 9 usuários idempotentes (3 ADMIN, 3 GESTOR, 3 COLABORADOR, senha padrão Ferias@2026). Bloqueado em perfil prod; habilitado em local. Adição do spring-boot-starter-actuator expondo apenas GET /actuator/health sem detalhes internos."
    ],
    [
        "Bloco B7\nTestes Unitários e IT do Seed & Actuator",
        "DataInitializerTest.java\nDataInitializerIT.java\nFluxoCompletoIT.java",
        "10 testes unitários em DataInitializerTest (perfis, domínios @feriaflow.local, cenários CLT de Ana/Bruno/Camila, idempotência e bloqueios de produção/senha fraca), 4 testes de integração com Postgres 16 via Testcontainers em DataInitializerIT e asserções de GET /actuator/health (200 UP) e bloqueio de /actuator/env em FluxoCompletoIT."
    ],
    [
        "Bloco B8\nAjuste CLT no IT",
        "DataInitializerIT.java",
        "Ajuste do segundo pedido de férias de Ana para outro.plusDays(13) (14 dias corridos), cumprindo a regra legal de fracionamento da CLT (10 + 14 dias com ao menos um período >= 14 dias), limpeza de variável redundante e BUILD SUCCESS no Maven."
    ]
]
add_styled_table(back_headers, back_rows, [1.35, 2.05, 3.43])

# ==================== SECTION 2: VISAO GERAL DOS BLOCOS FRONT-END ====================
add_section_heading("2.", "Front-End (feriaflow-frontend) — Consolidação dos Blocos 01 a 20")

add_body(
    "O front-end em React 19, TypeScript 7 (modo estrito), Vite 8 e Tailwind CSS v4 foi concluído até o Bloco 20, "
    "alcançando 74 testes automatizados distribuídos em 8 arquivos de teste (libs, interceptores Axios, componentes "
    "interativos e guardas de roteamento):"
)

front_headers = ["Bloco(s)", "Arquivos Criados / Atualizados", "Entregas Técnicas e Resultados Validados"]
front_rows = [
    [
        "Blocos 01 – 04\nBase, Tipos & Serviços",
        "package.json, tsconfig.json, vite.config.ts, src/index.css, src/types/index.ts, 7 libs em src/lib/, 9 serviços em src/services/",
        "Setup Vite + React 19 + TypeScript estrito, Tailwind CSS v4 em duas paletas, espelhamento completo dos DTOs REST (RFC 7807), interceptores JWT/401, utilitários de data UTC, senha forte, imagem WebP/JPEG e download Blob (.pdf, .xlsx, .ics)."
    ],
    [
        "Blocos 05 – 09\nContextos, UI & Auth",
        "AuthContext, ThemeContext, ToastContext, useAsync.ts, 11 componentes UI, PageHeader, PasswordField, DateRangePicker, Timeline, NavBar, guards.tsx, LoginPage, CadastroPage",
        "Sessão JWT com expiração automática, design system acessível, seletor de intervalo de datas, grade Gantt mensal da equipe (Timeline), guardas por perfil e autenticação integrada a /api/auth/config."
    ],
    [
        "Blocos 10 – 15\nPáginas & Roteamento",
        "InicioPage, MeusPedidosPage, SolicitarFeriasPage, GestorCalendarioPage, GestorAprovacoesPage, GestorSetorPage, PerfilPage, AdminSetores/Usuarios/Feriados/Relatorios/AuditoriaPage, App.tsx",
        "Todas as telas de Colaborador (pré-validação CLT em tempo real), Gestor/Substituto (calendário, aprovações com justificativa, delegação) e RH/Admin (setores, usuários/saldos, feriados BrasilAPI, relatórios PDF/XLSX e auditoria)."
    ],
    [
        "Blocos 16 – 19\nTestes de Libs & API",
        "src/test/setup.ts, src/test/utils.tsx, password.test.ts, dates.test.ts, api.test.ts, errors.test.ts",
        "36 testes unitários validando política de senha em bytes UTF-8, aritmética de datas, interceptores Axios (Bearer, 401, 403, 409) e parser de erros RFC 7807."
    ],
    [
        "Bloco 20\nTestes de Componentes & Guardas de Rota",
        "src/components/Timeline.tsx (export colunasDaBarra), src/test/utils.tsx (renderizarRotas), PasswordField.test.tsx, DateRangePicker.test.tsx, Timeline.test.tsx, guards.test.tsx",
        "Extração e exportação da função pura colunasDaBarra no Timeline.tsx, helper renderizarRotas no utils.tsx e criação de 38 novos testes de interface e roteamento: PasswordField (6 testes), DateRangePicker (11 testes), Timeline + colunasDaBarra (12 testes) e guards.tsx (9 testes), elevando a suíte para 74/74 testes passando."
    ]
]
add_styled_table(front_headers, front_rows, [1.35, 2.05, 3.43])

# ==================== SECTION 3: AUDITORIA E CORRECOES ====================
add_section_heading("3.", "Checkouts de Auditoria, Correções Saneadas e Governança Git")

add_bullet(
    "Executados 3 scripts automatizados (checkout-geral.ps1, checkout-especifico.ps1 e checkout-problemas.ps1) validando inventário de arquivos, 17 rotas, 9 serviços REST e higiene de código.",
    "Auditoria dos 3 Checkouts: "
)
add_bullet(
    "Corrigido seletor inválido '- {' para '* {' em src/index.css (0 warnings CSS), revertida dupla codificação CP1252 -> UTF-8 em 40 linhas de 7 arquivos, removido erro TS6133 em GestorAprovacoesPage.tsx, ajustada data local hojeISO() em AdminUsuariosPage.tsx e removidos artefatos temporários.",
    "Correções Aplicadas e Validadas: "
)
add_bullet(
    "Estrutura padronizada com 3 branches (main, homolog e dev) em ambos os repositórios, acrescida de .github/CODEOWNERS, .github/pull_request_template.md, esteira .github/workflows/ci.yml e Branch Rulesets configurados para fluxo individual (PR obrigatório com 0 aprovações humanas + CI verde obrigatório + bloqueio de push direto/force-push na main).",
    "Governança e Esteira CI/CD: "
)

add_callout(
    "Indicadores Finais de Qualidade dos Dois Repositórios",
    [
        "• Back-End (feriaflow-backend): Build Maven limpo (mvnw -B test-compile / verify), seed idempotente com 4 setores e 9 usuários, endpoint /actuator/health protegido e testes unitários + Testcontainers PostgreSQL 16.",
        "• Front-End (feriaflow-frontend): 0 erros TypeScript (npx tsc -b --noEmit), 0 warnings no build Vite e 8 arquivos de teste Vitest com 74/74 testes aprovados."
    ],
    bg_hex=HEX_OK_BG,
    border_hex=HEX_OK_BD,
    title_color=COLOR_OK
)

# ==================== SECTION 4: COMANDOS GIT (COMMITS BACK E FRONT) ====================
add_section_heading("4.", "Comandos Git de Commit e Push (Back-End e Front-End)")

add_code_block(
    "1. Repositório Back-End (C:\\Users\\15558\\Downloads\\feriaflow-backend\\feriaflow)",
    "cd C:\\Users\\15558\\Downloads\\feriaflow-backend\\feriaflow\n"
    "git status\n"
    "git add .\n"
    "git commit -m \"feat(seed): adiciona DataInitializer, Actuator /health e testes unitarios/IT (B6-B8)\"\n"
    "git push origin dev"
)

add_code_block(
    "2. Repositório Front-End (C:\\Users\\15558\\Downloads\\feriaflow_frontend\\feriaflow-frontend)",
    "cd C:\\Users\\15558\\Downloads\\feriaflow_frontend\\feriaflow-frontend\n"
    "git status\n"
    "git add .\n"
    "git commit -m \"test(ui): adiciona testes de PasswordField, DateRangePicker, Timeline e guards (Bloco 20)\"\n"
    "git push origin dev"
)

# ==================== SECTION 5: GUIA DE EXECUCAO DO SISTEMA ====================
add_section_heading("5.", "Guia Rápido para Subir e Testar o Sistema Completo")

add_code_block(
    "Terminal 1 — Back-End + PostgreSQL 16 com Seed de Teste (feriaflow-backend\\feriaflow)",
    "# Subir banco e API com seed habilitado (4 setores + 9 usuarios, senha Ferias@2026)\n"
    "$env:SEED_HABILITADO=\"true\"; docker compose up -d --build\n\n"
    "# Verificar saude da API\n"
    "curl http://localhost:8080/actuator/health"
)

add_code_block(
    "Terminal 2 — Front-End (feriaflow-frontend)",
    "Copy-Item .env.example .env -Force\n"
    "npm run dev\n"
    "# Acesse http://localhost:5173 e entre com:\n"
    "#   ADMIN:       helena.admin@feriaflow.local       | Senha: Ferias@2026\n"
    "#   GESTOR:      gustavo.gestor@feriaflow.local     | Senha: Ferias@2026\n"
    "#   COLABORADOR: ana.colaboradora@feriaflow.local   | Senha: Ferias@2026"
)

docx_filename = "Relatorio_Geral_FeriaFlow - 03-12-2026.docx"
doc.save(docx_filename)
print(f"Relatorio DOCX gerado com sucesso: {docx_filename}")