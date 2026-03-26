// Configuração global
let world;
let currentFilter = 'todos';
let currentSearchTerm = '';
let activeCountry = null;
let allCountries = [...memorandos];

// Posição original da câmera (como estava no código original)
const CAMERA_ORIGINAL = {
    lat: 15,
    lng: 15,
    altitude: 2.8
};

// Elementos DOM
const globeContainer = document.getElementById('globe-container');
const searchPanel = document.getElementById('searchPanel');
const statsPanel = document.getElementById('statsPanel');
const detailDrawer = document.getElementById('detailDrawer');
const drawerTitle = document.getElementById('drawerTitle');
const drawerContent = document.getElementById('drawerContent');
const globalSearch = document.getElementById('globalSearch');
const filterChips = document.getElementById('filterChips');
const resultBadge = document.getElementById('resultBadge');
const resultCount = document.getElementById('resultCount');

// Atualizar estatísticas
document.getElementById('statPaises').textContent = totalPaises;
document.getElementById('statMemorandos').textContent = totalMemorandos;
document.getElementById('statInstituicoes').textContent = totalInstituicoes;

// Função para resetar câmera para posição original
function resetCamera() {
    if (world) {
        world.pointOfView(CAMERA_ORIGINAL, 1000); // 1000ms = 1 segundo de animação
    }
}

// Função para aplicar filtros e atualizar tudo
function aplicarFiltros() {
    // Atualizar globo
    updateGlobeAndCount();
    
    // Se tiver um país ativo, recarregar os detalhes dele com os novos filtros
    if (activeCountry) {
        const paisAtualizado = allCountries.find(p => p.pais === activeCountry.pais);
        if (paisAtualizado) {
            loadCountryDetails(paisAtualizado);
        }
    }
}

// Renderizar chips de filtro (painel superior)
function renderFilterChips() {
    let html = `
        <span class="chip ${currentFilter === 'todos' ? 'active' : ''}" data-tipo="todos">
            <i class="fas fa-globe"></i> Todos (${totalMemorandos})
        </span>
    `;
    
    Object.entries(tiposInstituicao).forEach(([key, value]) => {
        if (value.count > 0) {
            html += `
                <span class="chip ${currentFilter === key ? 'active' : ''}" data-tipo="${key}">
                    <i class="fas ${value.icon}"></i> ${value.nome} (${value.count})
                </span>
            `;
        }
    });
    
    filterChips.innerHTML = html;
    
    // Adicionar event listeners aos chips
    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', function(e) {
            e.stopPropagation();
            
            // Remover active de todos
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            
            // Adicionar active ao clicado
            this.classList.add('active');
            
            // Atualizar filtro atual
            currentFilter = this.dataset.tipo;
            
            // Aplicar filtros
            aplicarFiltros();
        });
    });
}

// Mini estatísticas por tipo
function renderTipoMiniStats() {
    const container = document.getElementById('tipoMiniStats');
    let html = '';
    Object.entries(tiposInstituicao).forEach(([key, value]) => {
        if (value.count > 0) {
            html += `<div class="mini-tipo" style="border-left-color: ${value.cor}">${value.nome}: ${value.count}</div>`;
        }
    });
    container.innerHTML = html;
}

// Formatar data
function formatarData(dataStr) {
    if (!dataStr || dataStr === 'NS') return 'Não especificada';
    try {
        const data = new Date(dataStr);
        return data.toLocaleDateString('pt-PT', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch {
        return dataStr;
    }
}

// Função para filtrar acordos de um país
function filtrarAcordosDoPais(pais) {
    if (!pais) return [];
    
    let acordosFiltrados = [...pais.acordos];
    
    // Aplicar filtro por tipo
    if (currentFilter !== 'todos') {
        acordosFiltrados = acordosFiltrados.filter(a => a.tipo_instituicao === currentFilter);
    }
    
    // Aplicar filtro de busca
    if (currentSearchTerm && currentSearchTerm.trim() !== '') {
        const term = currentSearchTerm.toLowerCase().trim();
        acordosFiltrados = acordosFiltrados.filter(a => 
            a.entidade.toLowerCase().includes(term) ||
            a.descricao.toLowerCase().includes(term) ||
            a.assinante_unitiva.toLowerCase().includes(term) ||
            a.assinante_parceiro.toLowerCase().includes(term)
        );
    }
    
    return acordosFiltrados;
}

// Renderizar filtros dentro do drawer
function renderDrawerFilters(pais, acordosFiltrados) {
    // Contar quantos de cada tipo no país atual
    const contagemTipos = {
        todos: pais.acordos.length
    };
    
    Object.keys(tiposInstituicao).forEach(key => {
        contagemTipos[key] = pais.acordos.filter(a => a.tipo_instituicao === key).length;
    });
    
    let filtrosHtml = `
        <div style="margin-bottom: 20px;">
            <h5 style="color: var(--primary); margin-bottom: 12px; font-size: 14px;">
                <i class="fas fa-filter"></i> Filtrar por tipo:
            </h5>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
    `;
    
    // Botão "Todos"
    filtrosHtml += `
        <button class="drawer-filter-btn ${currentFilter === 'todos' ? 'active' : ''}" data-tipo="todos" style="
            padding: 8px 16px;
            border: 2px solid ${currentFilter === 'todos' ? '#C41E3A' : '#e2e8f0'};
            background: ${currentFilter === 'todos' ? '#C41E3A' : 'white'};
            color: ${currentFilter === 'todos' ? 'white' : '#475569'};
            border-radius: 30px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
        ">
            <i class="fas fa-globe"></i> Todos (${contagemTipos.todos})
        </button>
    `;
    
    // Botões para cada tipo que tem acordos no país
    Object.entries(tiposInstituicao).forEach(([key, value]) => {
        if (contagemTipos[key] > 0) {
            filtrosHtml += `
                <button class="drawer-filter-btn ${currentFilter === key ? 'active' : ''}" data-tipo="${key}" style="
                    padding: 8px 16px;
                    border: 2px solid ${currentFilter === key ? value.cor : '#e2e8f0'};
                    background: ${currentFilter === key ? value.cor : 'white'};
                    color: ${currentFilter === key ? 'white' : '#475569'};
                    border-radius: 30px;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                ">
                    <i class="fas ${value.icon}"></i> ${value.nome} (${contagemTipos[key]})
                </button>
            `;
        }
    });
    
    filtrosHtml += `
            </div>
        </div>
    `;
    
    return filtrosHtml;
}

// Função para carregar detalhes do país
function loadCountryDetails(pais) {
    if (!pais) return;
    
    activeCountry = pais;
    
    // Filtrar acordos com os filtros atuais
    const acordosFiltrados = filtrarAcordosDoPais(pais);
    
    // Atualizar título com contagem
    const totalFiltrado = acordosFiltrados.length;
    const totalOriginal = pais.acordos.length;
    drawerTitle.innerHTML = `
        ${pais.pais} · ${pais.continente}
        <span style="font-size: 0.8rem; background: rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 30px; margin-left: 10px;">
            ${totalFiltrado}/${totalOriginal}
        </span>
    `;

    // Gerar HTML dos filtros do drawer
    const filtrosDrawerHtml = renderDrawerFilters(pais, acordosFiltrados);

    if (acordosFiltrados.length === 0) {
        drawerContent.innerHTML = `
            ${filtrosDrawerHtml}
            <div class="empty-state">
                <i class="fas fa-filter" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <h3 style="color: var(--primary); margin-bottom: 10px;">Nenhum memorando encontrado</h3>
                <p style="color: #64748b;">Tente remover alguns filtros para ver mais resultados</p>
                <button onclick="resetFilters()" style="
                    background: var(--accent);
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 30px;
                    margin-top: 20px;
                    cursor: pointer;
                    font-weight: 600;
                    font-size: 14px;
                    box-shadow: 0 4px 10px rgba(196,30,58,0.3);
                    transition: all 0.3s;
                ">
                    <i class="fas fa-times"></i> Limpar filtros
                </button>
            </div>
        `;
        detailDrawer.classList.add('open');
        
        // Adicionar event listeners aos novos filtros
        adicionarEventListenersFiltrosDrawer();
        return;
    }

    // Construir HTML completo
    let html = filtrosDrawerHtml;
    
    // Informações adicionais
    html += `
        <div style="
            background: linear-gradient(135deg, var(--primary) 0%, #1a365d 100%);
            color: white;
            padding: 15px;
            border-radius: 16px;
            margin-bottom: 20px;
        ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <span><i class="fas fa-file-signature"></i> <strong>${acordosFiltrados.length}</strong> memorandos</span>
                <span style="background: rgba(255,255,255,0.2); padding: 5px 12px; border-radius: 30px; font-size: 0.8rem;">
                    <i class="fas fa-filter"></i> ${currentFilter === 'todos' ? 'Todos' : tiposInstituicao[currentFilter]?.nome}
                </span>
            </div>
            ${currentSearchTerm ? `
                <div style="font-size: 0.8rem; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                    <i class="fas fa-search"></i> Busca: "${currentSearchTerm}"
                </div>
            ` : ''}
        </div>
    `;
    
    // Ordenar por número (mais recentes primeiro)
    acordosFiltrados.sort((a, b) => b.numero - a.numero).forEach(a => {
        const tipoInfo = tiposInstituicao[a.tipo_instituicao] || tiposInstituicao.outro;
        const dataFormatada = a.data !== 'NS' ? a.data : 'Não especificada';
        const duracao = a.duracao !== 'NS' ? a.duracao : 'Não especificada';
        const renovacao = a.tipo_renovacao !== 'NS' ? a.tipo_renovacao : 'Não especificada';
        
        html += `
            <div class="agreement-card" id="acordo-${a.numero}">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <span class="agreement-number">Memorando nº ${a.numero}</span>
                    <span class="tipo-badge-card" style="background: ${tipoInfo.cor}">${tipoInfo.nome}</span>
                </div>
                
                <h4>${a.entidade}</h4>
                
                <div class="agreement-detail">
                    <i class="fas fa-calendar"></i>
                    <span><strong>Data:</strong> ${dataFormatada}</span>
                </div>
                
                <div class="agreement-detail">
                    <i class="fas fa-hourglass-half"></i>
                    <span><strong>Duração:</strong> ${duracao}</span>
                </div>
                
                <div class="agreement-detail">
                    <i class="fas fa-sync-alt"></i>
                    <span><strong>Renovação:</strong> ${renovacao}</span>
                </div>
                
                <div class="agreement-desc">
                    <i class="fas fa-quote-left" style="opacity: 0.5; font-size: 0.8rem;"></i>
                    ${a.descricao}
                </div>
                
                <button class="ver-mais-btn" onclick="toggleDetalhes(${a.numero})">
                    <i class="fas fa-chevron-down"></i> Ver detalhes da assinatura
                </button>
                
                <div id="detalhes-${a.numero}" style="display: none; margin-top: 15px; padding-top: 15px; border-top: 2px dashed #e2e8f0;">
                    <h5 style="color: var(--primary); margin-bottom: 15px; font-size: 0.9rem;">
                        <i class="fas fa-pen-fancy"></i> Detalhes da assinatura
                    </h5>
                    
                    <div class="agreement-detail">
                        <i class="fas fa-user-graduate" style="color: var(--primary);"></i>
                        <div>
                            <strong>UNITIVA:</strong><br>
                            ${a.assinante_unitiva}
                        </div>
                    </div>
                    
                    <div class="agreement-detail">
                        <i class="fas fa-user-tie" style="color: var(--primary);"></i>
                        <div>
                            <strong>Parceiro:</strong><br>
                            ${a.assinante_parceiro}
                        </div>
                    </div>
                    
                    <div class="agreement-detail">
                        <i class="fas fa-calendar-check" style="color: var(--primary);"></i>
                        <div>
                            <strong>Assinatura:</strong><br>
                            ${formatarData(a.data_assinatura)}
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    drawerContent.innerHTML = html;
    detailDrawer.classList.add('open');
    
    // Adicionar event listeners aos novos filtros
    adicionarEventListenersFiltrosDrawer();
}

// Função para adicionar event listeners aos filtros do drawer
function adicionarEventListenersFiltrosDrawer() {
    document.querySelectorAll('.drawer-filter-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            
            const novoTipo = this.dataset.tipo;
            
            // Atualizar filtro atual
            currentFilter = novoTipo;
            
            // Atualizar também o chip correspondente no painel superior
            document.querySelectorAll('.chip').forEach(chip => {
                if (chip.dataset.tipo === novoTipo) {
                    chip.classList.add('active');
                } else {
                    chip.classList.remove('active');
                }
            });
            
            // Recarregar detalhes do país com novo filtro
            if (activeCountry) {
                loadCountryDetails(activeCountry);
            }
            
            // Atualizar globo
            updateGlobeAndCount();
        });
    });
}

// Função global para toggle dos detalhes
window.toggleDetalhes = function(numero) {
    const detalhesDiv = document.getElementById(`detalhes-${numero}`);
    const botao = document.querySelector(`#acordo-${numero} .ver-mais-btn`);
    
    if (detalhesDiv.style.display === 'none') {
        detalhesDiv.style.display = 'block';
        botao.innerHTML = '<i class="fas fa-chevron-up"></i> Ver menos detalhes';
    } else {
        detalhesDiv.style.display = 'none';
        botao.innerHTML = '<i class="fas fa-chevron-down"></i> Ver detalhes da assinatura';
    }
};

// Função para resetar filtros
window.resetFilters = function() {
    currentFilter = 'todos';
    currentSearchTerm = '';
    globalSearch.value = '';
    
    // Atualizar chips
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    document.querySelector('[data-tipo="todos"]').classList.add('active');
    
    // Aplicar filtros
    aplicarFiltros();
};

// Função para fechar o drawer e resetar a câmera
function closeDrawer() {
    detailDrawer.classList.remove('open');
    activeCountry = null;
    resetCamera(); // Volta para posição original
}

// Inicializar globo
function initGlobe() {
    const pointsData = allCountries.map(p => ({
        lat: p.lat,
        lng: p.lng,
        pais: p.pais,
        totalAcordos: p.acordos.length,
        acordos: p.acordos,
        continente: p.continente
    }));

    world = Globe()
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .htmlElementsData(pointsData)
        .htmlLat(d => d.lat)
        .htmlLng(d => d.lng)
        .htmlElement(d => {
            const container = document.createElement('div');
            container.style.cursor = 'pointer';
            container.style.pointerEvents = 'auto';
            
            // Criar marcador - TODOS VERMELHOS
            const marker = document.createElement('div');
            marker.style.cssText = `
                background: white;
                width: 52px;
                height: 52px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 8px 25px rgba(0,0,0,0.5);
                border: 4px solid #C41E3A;
                transition: all 0.3s ease;
                position: relative;
                animation: pulse 2s infinite;
            `;
            
            marker.innerHTML = `
                <i class="fas fa-handshake" style="font-size: 24px; color: #C41E3A;"></i>
                <span style="
                    position: absolute;
                    top: -45px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: #002147;
                    color: white;
                    padding: 8px 16px;
                    border-radius: 40px;
                    font-size: 13px;
                    font-weight: bold;
                    white-space: nowrap;
                    border: 2px solid #FFB81C;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.4);
                    pointer-events: none;
                    z-index: 1000;
                ">${d.pais} (${d.totalAcordos})</span>
            `;
            
            container.appendChild(marker);
            
            // Evento de clique
            container.onclick = (e) => {
                e.stopPropagation();
                const pais = allCountries.find(p => p.pais === d.pais);
                if (pais) {
                    loadCountryDetails(pais);
                    world.pointOfView({
                        lat: d.lat,
                        lng: d.lng,
                        altitude: 1.8
                    }, 1000);
                }
            };
            
            // Hover effect
            container.onmouseenter = () => {
                marker.style.transform = 'scale(1.2)';
                marker.style.boxShadow = '0 12px 30px rgba(196,30,58,0.6)';
            };
            
            container.onmouseleave = () => {
                marker.style.transform = 'scale(1)';
                marker.style.boxShadow = '0 8px 25px rgba(196,30,58,0.5)';
            };
            
            return container;
        })
        .onGlobeReady(() => {
            // CÂMERA NORMAL - como estava no código original
            world.pointOfView(CAMERA_ORIGINAL);
            
            // Adicionar estilo de animação
            const style = document.createElement('style');
            style.textContent = `
                @keyframes pulse {
                    0% { box-shadow: 0 8px 25px rgba(196, 30, 58, 0.4); }
                    50% { box-shadow: 0 8px 35px rgba(196, 30, 58, 0.8); }
                    100% { box-shadow: 0 8px 25px rgba(196, 30, 58, 0.4); }
                }
            `;
            document.head.appendChild(style);
        })
        (globeContainer);

    world.renderer().setClearColor(0x0a0f1c, 1);
}

// Atualizar globo baseado em filtros
function updateGlobeAndCount() {
    // Filtrar países baseado nos acordos que passam nos filtros
    let filteredCountries = allCountries.map(pais => ({
        ...pais,
        acordosFiltrados: pais.acordos.filter(a => {
            if (currentFilter !== 'todos' && a.tipo_instituicao !== currentFilter) return false;
            if (currentSearchTerm && currentSearchTerm.trim() !== '') {
                const term = currentSearchTerm.toLowerCase().trim();
                return a.entidade.toLowerCase().includes(term) ||
                       a.descricao.toLowerCase().includes(term);
            }
            return true;
        })
    })).filter(pais => pais.acordosFiltrados.length > 0);

    // Atualizar pontos no globo
    const pointsData = filteredCountries.map(p => ({
        lat: p.lat,
        lng: p.lng,
        pais: p.pais,
        totalAcordos: p.acordosFiltrados.length
    }));

    world.htmlElementsData(pointsData);

    // Atualizar contador
    const totalResultados = filteredCountries.reduce((acc, p) => acc + p.acordosFiltrados.length, 0);
    resultCount.textContent = totalResultados;
    
    if (currentSearchTerm || currentFilter !== 'todos') {
        resultBadge.classList.remove('hidden');
    } else {
        resultBadge.classList.add('hidden');
    }
}

// Event listeners
document.getElementById('searchToggle').addEventListener('click', () => {
    searchPanel.classList.toggle('visible');
    statsPanel.classList.remove('visible');
});

document.getElementById('statsToggle').addEventListener('click', () => {
    statsPanel.classList.toggle('visible');
    searchPanel.classList.remove('visible');
});

// Atualizar o event listener do closeDrawer
document.getElementById('closeDrawer').addEventListener('click', closeDrawer);

globalSearch.addEventListener('input', (e) => {
    currentSearchTerm = e.target.value;
    aplicarFiltros();
});

// Fechar painéis ao clicar fora
document.addEventListener('click', (e) => {
    if (!searchPanel.contains(e.target) && !document.getElementById('searchToggle').contains(e.target)) {
        searchPanel.classList.remove('visible');
    }
    if (!statsPanel.contains(e.target) && !document.getElementById('statsToggle').contains(e.target)) {
        statsPanel.classList.remove('visible');
    }
});

// Tecla ESC para fechar drawer e resetar câmera
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeDrawer();
    }
});

// Inicializar tudo
renderFilterChips();
renderTipoMiniStats();
initGlobe();
updateGlobeAndCount();

// Mostrar badge inicial
resultBadge.classList.remove('hidden');
resultCount.textContent = totalMemorandos;