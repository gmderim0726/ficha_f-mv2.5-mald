// ============================================================
//  FICHA DE INIMIGO — F&M  |  script.js
// ============================================================

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', () => {
  inicializarAtributos();
  inicializarBotoes();
  inicializarPericias();
  inicializarGatilhosCalculo();
  inicializarDeslocamento();
  
  recalcularTodasPericias();
  recalcularCombate();
  recalcularVitais();
});

// ===== ATRIBUTOS — CÁLCULO DE MODIFICADOR =====
const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'pre'];

function calcularModEi(attr) {
  const input = document.getElementById('ei-' + attr + '-val');
  const display = document.getElementById('ei-' + attr + '-mod');
  if (!input || !display) return;
  const val = parseInt(input.value);
  const base = isNaN(val) ? 10 : val;
  const mod = Math.floor((base - 10) / 2);
  display.innerText = (mod >= 0 ? '+' : '') + mod;
}

function getModAtributo(attr) {
  const raw = document.getElementById('ei-' + attr + '-val')?.value;
  const val = parseInt(raw);
  const base = isNaN(val) ? 10 : val;
  return Math.floor((base - 10) / 2);
}

function getValAtributo(attr) {
  const raw = document.getElementById('ei-' + attr + '-val')?.value;
  const val = parseInt(raw);
  return isNaN(val) ? 10 : val;
}

function inicializarAtributos() {
  ATRIBUTOS.forEach(attr => {
    const input = document.getElementById('ei-' + attr + '-val');
    if (input) {
      calcularModEi(attr);
      input.addEventListener('input', () => {
        calcularModEi(attr);
        recalcularTodasPericias();
        recalcularCombate();
        if (attr === 'con') recalcularVitais();
      });
    }
  });
}

// ===== GATILHOS DE RECÁLCULO =====
function inicializarGatilhosCalculo() {
  document.getElementById('inimigo-nd')?.addEventListener('input', () => {
    recalcularTodasPericias();
    recalcularCombate();
    recalcularVitais();
  });

  const dif = document.getElementById('inimigo-dificuldade');
  if (dif) {
    ['change', 'input'].forEach(evt => {
      dif.addEventListener(evt, () => {
        recalcularTodasPericias();
        recalcularCombate();
        recalcularVitais();
      });
    });
  }

  document.getElementById('iniciativa-outros')?.addEventListener('input', recalcularCombate);
  document.getElementById('atencao-outros')?.addEventListener('input', recalcularCombate);

  // Bônus de PV e PE disparam recálculo
  document.getElementById('pv-bonus')?.addEventListener('input', recalcularVitais);
  document.getElementById('pe-bonus')?.addEventListener('input', recalcularVitais);
}

// ===== VITAIS — PV E PE AUTOMÁTICOS =====
function recalcularVitais() {
  const nd      = parseInt(document.getElementById('inimigo-nd')?.value) || 1;
  const patamar = document.getElementById('inimigo-dificuldade')?.value || '';
  const con     = getValAtributo('con');
  const bt      = bonusTreino(nd);
  const pvBonus = parseInt(document.getElementById('pv-bonus')?.value) || 0;
  const peBonus = parseInt(document.getElementById('pe-bonus')?.value) || 0;

  let pvBase = null;
  let peBase = null;

  switch (patamar) {
    case 'Lacaio — Muito Fácil':
      pvBase = 10 + (con * 2);
      peBase = 0;
      break;
    case 'Capanga — Fácil':
      pvBase = (40 * nd) + (con * (bt + 2));
      peBase = nd;
      break;
    case 'Comum — Moderado':
      pvBase = (60 * nd) + (con * (bt + 2));
      peBase = 2 * nd;
      break;
    case 'Desafio — Difícil':
      pvBase = (90 * nd) + (con * (bt + 2)) + (nd >= 20 ? 100 : 0);
      peBase = 3 * nd;
      break;
    case 'Calamidade — Extremo':
      pvBase = (180 * nd) + (con * 3);
      peBase = 3 * nd;
      break;
    default:
      return;
  }

  const pv = pvBase + pvBonus;
  const pe = peBase + peBonus;

  const pvMaxEl   = document.getElementById('pv-max');
  const pvAtualEl = document.getElementById('pv-atual');
  const peMaxEl   = document.getElementById('pe-max');
  const peAtualEl = document.getElementById('pe-atual');

  if (pvMaxEl) pvMaxEl.value = pv;
  if (pvAtualEl && pvAtualEl.value === '0') pvAtualEl.value = pv;
  if (peMaxEl)  peMaxEl.value  = pe;
  if (peAtualEl && peAtualEl.value === '0') peAtualEl.value = pe;
}

// ===== DESLOCAMENTO — MODO "UNIDADE DE MEDIDA" =====
function inicializarDeslocamento() {
  const input = document.getElementById('deslocamento');
  if (!input) return;

  input.setAttribute('type', 'text');
  input.setAttribute('placeholder', 'Ex: 9');

  input.addEventListener('focus', () => {
    const metros = parseInt(input.dataset.metros);
    input.value = isNaN(metros) ? '' : metros;
    input.select();
  });

  input.addEventListener('blur', () => aplicarDeslocamento(input));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
}

function aplicarDeslocamento(input) {
  if (!input) input = document.getElementById('deslocamento');
  if (!input) return;
  const metros = parseInt(input.value);
  if (isNaN(metros) || metros <= 0) {
    input.dataset.metros = '';
    input.value = '';
    return;
  }
  const quadrados = Math.floor(metros * 2 / 3);
  input.dataset.metros = metros;
  input.value = `${metros}m | ${quadrados}□`;
}

// ===== PERÍCIAS — INICIALIZAÇÃO =====
function inicializarPericias() {
  document.querySelectorAll('.per-dom').forEach(cb => {
    cb.addEventListener('change', () => {
      recalcularTodasPericias();
      recalcularCombate();
    });
  });
  recalcularTodasPericias();
}

// ===== PERÍCIAS — LÓGICA CENTRAL =====

function bonusTreino(nd) {
  return Math.floor((nd - 1) / 4);
}

// ── TABELAS CALAMIDADE ──────────────────────────────────────
// Não dominada (nd >= 20):
// 20→24, 21→26, 22→28, 23→30, 24→34, 25→36, 26→38, 27+→40
const CALAMIDADE_NAO_DOM = {
  20: 24, 21: 26, 22: 28, 23: 30,
  24: 34, 25: 36, 26: 38
};
const CALAMIDADE_NAO_DOM_MAX = 40;  // nd >= 27

// Dominada (nd >= 20):
// 20–26 → 30,  27+ → 45
const CALAMIDADE_DOM_TRAVA = 30;
const CALAMIDADE_DOM_MAX   = 45;
// ────────────────────────────────────────────────────────────

const TABELAS_PERICIAS = {
  capanga: {
    naoDom: { 1:1, 2:2, 3:3, 4:4, 5:5, 6:6, 7:7, 8:8, 9:9, 10:10, 11:11, 12:12, 13:13, 14:14, 15:15, 16:16, 17:17, 18:18, 19:19, 20:20 },
    dom:    { 1:3, 2:4, 3:5, 4:6, 5:8, 6:9, 7:10, 8:11, 9:13, 10:14, 11:15, 12:16, 13:18, 14:19, 15:20, 16:21, 17:23, 18:24, 19:25, 20:26 }
  },
  comum: {
    naoDom: { 1:3, 2:4, 3:5, 4:6, 5:8, 6:9, 7:10, 8:11, 9:13, 10:14, 11:15, 12:16, 13:18, 14:19, 15:20, 16:21, 17:23, 18:24, 19:25, 20:26 },
    dom:    { 1:4, 2:5, 3:6, 4:7, 5:9, 6:10, 7:11, 8:12, 9:15, 10:16, 11:17, 12:18, 13:20, 14:21, 15:22, 16:23, 17:26, 18:27, 19:28, 20:29 }
  },
  desafio: {
    naoDom: { 3:5, 4:6, 5:8, 6:9, 7:10, 8:11, 9:13, 10:14, 11:15, 12:16, 13:18, 14:19, 15:20, 16:21, 17:23, 18:24, 19:25, 20:26 },
    dom:    { 3:7, 4:8, 5:11, 6:12, 7:13, 8:14, 9:17, 10:18, 11:19, 12:20, 13:23, 14:24, 15:25, 16:26, 17:29, 18:30, 19:31, 20:32 }
  },
  calamidade: {
    naoDom: { 5:5, 6:6, 7:8, 8:9, 9:10, 10:11, 11:13, 12:14, 13:15, 14:16, 15:18, 16:19, 17:20, 18:21, 19:23, 20:24, 21:26, 22:28, 23:30, 24:34, 25:36, 26:38, 27:40, 28:40, 29:40, 30:40 },
    dom:    { 5:7, 6:8, 7:11, 8:12, 9:13, 10:14, 11:17, 12:18, 13:19, 14:20, 15:23, 16:24, 17:25, 18:26, 19:29, 20:30, 21:30, 22:30, 23:30, 24:30, 25:30, 26:30, 27:45, 28:45, 29:45, 30:45 }
  }
};

function calcularTotalPericia(nd, patamar, dominada, modAttr) {
  const p = patamar.replace(/[—–]/g, '-').toLowerCase();
  let chavePatamar = '';

  // Identifica qual tabela usar
  if (p.includes('lacaio') || p.includes('capanga')) chavePatamar = 'capanga';
  else if (p.includes('comum')) chavePatamar = 'comum';
  else if (p.includes('desafio')) chavePatamar = 'desafio';
  else if (p.includes('calamidade')) chavePatamar = 'calamidade';

  if (!chavePatamar) return modAttr;

  const tabela = TABELAS_PERICIAS[chavePatamar];
  const subTabela = dominada ? tabela.dom : tabela.naoDom;

  // Busca o valor base no ND correspondente
  let valorBase = subTabela[nd];

  // Tratamento de limites (se o ND for maior que o mapeado, pega o último valor disponível)
  if (valorBase === undefined) {
    const chaves = Object.keys(subTabela).map(Number);
    const maxND = Math.max(...chaves);
    const minND = Math.min(...chaves);
    
    if (nd > maxND) valorBase = subTabela[maxND];
    else if (nd < minND) valorBase = subTabela[minND];
    else valorBase = 0;
  }

  return valorBase + modAttr;
}

function calcularCalamidade(nd, dominada, modAttr, bt) {
  if (dominada) {
    if (nd < 20)  return nd + 3 + 3 * bt + modAttr;
    if (nd <= 26) return CALAMIDADE_DOM_TRAVA + modAttr;
    return CALAMIDADE_DOM_MAX + modAttr;
  } else {
    if (nd < 20)  return nd + 2 + bt + modAttr;
    const base = (CALAMIDADE_NAO_DOM[nd] !== undefined)
      ? CALAMIDADE_NAO_DOM[nd]
      : CALAMIDADE_NAO_DOM_MAX;
    return base + modAttr;
  }
}

function recalcularTodasPericias() {
  const ndInput = document.getElementById('inimigo-nd');
  const difInput = document.getElementById('inimigo-dificuldade');
  if (!ndInput || !difInput) return;

  const nd = parseInt(ndInput.value) || 1;
  const patamar = difInput.value;

  document.querySelectorAll('.per-dom').forEach(cb => {
    const perId = cb.dataset.per;
    const attr = cb.dataset.attr;
    const modAttr = getModAtributo(attr);
    const dominada = cb.checked;
    
    const total = calcularTotalPericia(nd, patamar, dominada, modAttr);

    const display = document.getElementById('per-' + perId);
    if (display) {
      display.innerText = (total >= 0 ? '+' : '') + total;
    }
  });
}

// ===== COMBATE — INICIATIVA E ATENÇÃO =====
function recalcularCombate() {
  const nd      = parseInt(document.getElementById('inimigo-nd')?.value) || 1;
  const patamar = document.getElementById('inimigo-dificuldade')?.value || '';
  const modDes  = getModAtributo('des');
  const outros_inic = parseInt(document.getElementById('iniciativa-outros')?.value) || 0;
  const outros_aten = parseInt(document.getElementById('atencao-outros')?.value) || 0;

  const percDisplay = document.getElementById('per-pcp');
  const percValRaw  = percDisplay ? percDisplay.innerText : '0';
  const percVal     = parseInt(percValRaw) || 0;

  let inic, aten;
  const meioMod = Math.floor(modDes / 2);

  switch (patamar) {
    case 'Lacaio — Muito Fácil':
      inic = modDes + outros_inic;
      aten = percVal + outros_aten;
      break;
    case 'Capanga — Fácil':
      inic = nd + meioMod + outros_inic;
      aten = 5 + percVal + outros_aten;
      break;
    case 'Comum — Moderado':
      inic = nd + meioMod + outros_inic;
      aten = 10 + percVal + outros_aten;
      break;
    case 'Desafio — Difícil':
      inic = nd + meioMod + outros_inic;
      aten = 15 + percVal;
      break;
    case 'Calamidade — Extremo':
      inic = Math.min(nd, 20) + meioMod + outros_inic;
      aten = (nd >= 20 ? 20 : 15) + percVal;
      break;
    default:
      inic = modDes + outros_inic;
      aten = percVal + outros_aten;
  }

  const inicDisplay = document.getElementById('iniciativa');
  const atenDisplay = document.getElementById('atencao');
  if (inicDisplay) inicDisplay.innerText = (inic >= 0 ? '+' : '') + inic;
  if (atenDisplay) atenDisplay.innerText = aten;
}

// ===== BOTÕES — EXPORTAR / IMPORTAR =====
function inicializarBotoes() {
  document.getElementById('btn-exportar')?.addEventListener('click', exportarFicha);
  document.getElementById('btn-importar')?.addEventListener('click', () => {
    document.getElementById('input-importar').click();
  });
  document.getElementById('input-importar')?.addEventListener('change', importarFicha);

  document.getElementById('btn-add-acao')?.addEventListener('click', adicionarAcao);
  document.getElementById('btn-add-caracteristica')?.addEventListener('click', adicionarCaracteristica);
  document.getElementById('btn-add-aptidao')?.addEventListener('click', adicionarAptidao);
}

// ===== TOGGLE DO CORPO DO CARD =====
function toggleCard(btn) {
  const card  = btn.closest('.card-item');
  const corpo = card.querySelector('.card-item-corpo');
  const isOpen = corpo.style.display === 'block';
  corpo.style.display = isOpen ? 'none' : 'block';
  btn.classList.toggle('rotated', !isOpen);
}

// ===== REMOVER CARD =====
function removerCard(btn) {
  const card = btn.closest('.card-item');
  if (confirm('Deseja realmente remover este item?')) card.remove();
}

// ===== CRIAR CARD BASE =====
function criarCardBase(nomePlaceholder, extraHeader = '', extraCorpo = '') {
  const div = document.createElement('div');
  div.className = 'card-item';
  div.innerHTML = `
    <div class="card-item-header">
      <input type="text" class="card-item-nome" placeholder="${nomePlaceholder}">
      ${extraHeader}
      <button class="btn-toggle" type="button">▼</button>
      <button class="btn-remover-card" type="button">🗑️</button>
    </div>
    <div class="card-item-corpo">
      ${extraCorpo}
      <textarea placeholder="Descrição..."></textarea>
    </div>
  `;

  div.querySelector('.btn-toggle').addEventListener('click', function (e) {
    e.stopPropagation();
    toggleCard(this);
  });
  div.querySelector('.btn-remover-card').addEventListener('click', function (e) {
    e.stopPropagation();
    removerCard(this);
  });
  div.querySelector('.card-item-nome').addEventListener('click', e => e.stopPropagation());

  return div;
}

// ===== ADICIONAR AÇÃO =====
function adicionarAcao() {
  const lista = document.getElementById('lista-acoes');
  const selectHtml = `
    <select class="card-tipo-select">
      <option value="acao">Ação</option>
      <option value="reacao">Reação</option>
      <option value="livre">Ação Livre</option>
      <option value="passiva">Passiva</option>
    </select>
  `;
  const extrasHtml = `
    <div class="card-extras">
      <div class="card-extra-item"><label>BÔNUS DE ATAQUE</label><input type="text" placeholder="Ex: +7"></div>
      <div class="card-extra-item"><label>DANO</label><input type="text" placeholder="Ex: 2d6+4"></div>
      <div class="card-extra-item"><label>TIPO DE DANO</label><input type="text" placeholder="Ex: Cortante"></div>
      <div class="card-extra-item"><label>ALCANCE</label><input type="text" placeholder="Ex: 1,5m"></div>
      <div class="card-extra-item"><label>CD</label><input type="text" placeholder="Ex: CD 15"></div>
      <div class="card-extra-item"><label>CUSTO (PE)</label><input type="text" placeholder="Ex: 3 PE"></div>
    </div>
  `;
  const card = criarCardBase('Nome da Ação', selectHtml, extrasHtml);
  card.querySelector('.card-tipo-select')?.addEventListener('click', e => e.stopPropagation());
  lista.appendChild(card);
  card.querySelector('.card-item-nome').focus();
}

// ===== ADICIONAR CARACTERÍSTICA =====
function adicionarCaracteristica() {
  const lista = document.getElementById('lista-caracteristicas');
  const card = criarCardBase('Nome da Característica');
  lista.appendChild(card);
  card.querySelector('.card-item-nome').focus();
}

// ===== ADICIONAR APTIDÃO / DOTE =====
function adicionarAptidao() {
  const lista = document.getElementById('lista-aptidoes');
  const card = criarCardBase('Nome da Aptidão / Dote');
  lista.appendChild(card);
  card.querySelector('.card-item-nome').focus();
}

// ===== EXPORTAR FICHA =====
function exportarFicha() {
  const dados = coletarDados();
  const json  = JSON.stringify(dados, null, 2);
  const blob  = new Blob([json], { type: 'application/json' });
  const url   = URL.createObjectURL(blob);

  const nome        = document.getElementById('inimigo-nome')?.value.trim() || 'inimigo';
  const nomeArquivo = nome.replace(/\s+/g, '_').toLowerCase() + '_ficha.json';

  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  link.click();
  URL.revokeObjectURL(url);
}

// ===== IMPORTAR FICHA =====
function importarFicha(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const dados = JSON.parse(e.target.result);
      preencherDados(dados);
    } catch (err) {
      alert('Erro ao importar: arquivo inválido ou corrompido.');
      console.error(err);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ===== COLETAR DADOS (EXPORTAÇÃO) =====
function coletarDados() {
  const pericias = {};
  document.querySelectorAll('.per-dom').forEach(cb => {
    pericias[cb.dataset.per] = cb.checked;
  });

  const dados = {
    cabecalho: {
      nome:        document.getElementById('inimigo-nome')?.value        || '',
      tipo:        document.getElementById('inimigo-tipo')?.value        || '',
      grau:        document.getElementById('inimigo-grau')?.value        || '',
      dificuldade: document.getElementById('inimigo-dificuldade')?.value || '',
      nd:          document.getElementById('inimigo-nd')?.value          || '',
    },
    vitais: {
      pvAtual:  document.getElementById('pv-atual')?.value     || '0',
      pvMax:    document.getElementById('pv-max')?.value       || '0',
      pvBonus:  document.getElementById('pv-bonus')?.value     || '0',
      peAtual:  document.getElementById('pe-atual')?.value     || '0',
      peMax:    document.getElementById('pe-max')?.value       || '0',
      peBonus:  document.getElementById('pe-bonus')?.value     || '0',
      defesa:   document.getElementById('defesa-valor')?.value || '10',
    },
    movimento: {
      tamanho:              document.getElementById('tamanho')?.value               || '',
      deslocamento:         document.getElementById('deslocamento')?.dataset.metros || '',
      deslocamentoEspecial: document.getElementById('deslocamento-especial')?.value || '',
    },
    atributos: {},
    aptidaoNiveis: {
      aura:     document.getElementById('apt-aura')?.value     || '0',
      leitura:  document.getElementById('apt-leitura')?.value  || '0',
      barreira: document.getElementById('apt-barreira')?.value || '0',
      dominio:  document.getElementById('apt-dominio')?.value  || '0',
      reversa:  document.getElementById('apt-reversa')?.value  || '0',
    },
    resistencias: {
      astucia:     document.getElementById('res-astucia')?.value     || '+0',
      fortitude:   document.getElementById('res-fortitude')?.value   || '+0',
      reflexos:    document.getElementById('res-reflexos')?.value    || '+0',
      vontade:     document.getElementById('res-vontade')?.value     || '+0',
      integridade: document.getElementById('res-integridade')?.value || '+0',
    },
    combate: {
      iniciatvaOutros: document.getElementById('iniciativa-outros')?.value || '0',
      atencaoOutros:   document.getElementById('atencao-outros')?.value    || '0',
    },
    pericias,
    resImun: {
      resistencias: document.getElementById('resistencias-texto')?.value || '',
      imunidades:   document.getElementById('imunidades-texto')?.value   || '',
    },
    acoes:           coletarCards('lista-acoes', true),
    caracteristicas: coletarCards('lista-caracteristicas', false),
    aptidoes:        coletarCards('lista-aptidoes', false),
  };

  ATRIBUTOS.forEach(attr => {
    dados.atributos[attr] = document.getElementById('ei-' + attr + '-val')?.value || '10';
  });

  return dados;
}

function coletarCards(listaId, temExtras) {
  const lista = document.getElementById(listaId);
  if (!lista) return [];
  return Array.from(lista.querySelectorAll('.card-item')).map(card => {
    const obj = {
      nome:      card.querySelector('.card-item-nome')?.value || '',
      descricao: card.querySelector('textarea')?.value        || '',
    };
    if (temExtras) {
      obj.tipo   = card.querySelector('.card-tipo-select')?.value || 'acao';
      obj.extras = Array.from(card.querySelectorAll('.card-extra-item input')).map(i => i.value);
    }
    return obj;
  });
  aberto: card.querySelector('.card-item-corpo').style.display !== 'none'
}

// ===== PREENCHER DADOS (IMPORTAÇÃO) =====
function preencherDados(dados) {
  const c = dados.cabecalho || {};
  setVal('inimigo-nome',        c.nome);
  setVal('inimigo-tipo',        c.tipo);
  setVal('inimigo-grau',        c.grau);
  setVal('inimigo-dificuldade', c.dificuldade);
  setVal('inimigo-nd',          c.nd);

  const v = dados.vitais || {};
  setVal('pv-atual',     v.pvAtual);
  setVal('pv-max',       v.pvMax);
  setVal('pv-bonus',     v.pvBonus);
  setVal('pe-atual',     v.peAtual);
  setVal('pe-max',       v.peMax);
  setVal('pe-bonus',     v.peBonus);
  setVal('defesa-valor', v.defesa);

  const m = dados.movimento || {};
  setVal('tamanho', m.tamanho);
  const deslocInput = document.getElementById('deslocamento');
  if (deslocInput && m.deslocamento) {
    deslocInput.dataset.metros = m.deslocamento;
    deslocInput.value = m.deslocamento;
    aplicarDeslocamento(deslocInput);
  }
  setVal('deslocamento-especial', m.deslocamentoEspecial);

  const a = dados.atributos || {};
  ATRIBUTOS.forEach(attr => {
    setVal('ei-' + attr + '-val', a[attr]);
    calcularModEi(attr);
  });

  const an = dados.aptidaoNiveis || {};
  setVal('apt-aura',     an.aura);
  setVal('apt-leitura',  an.leitura);
  setVal('apt-barreira', an.barreira);
  setVal('apt-dominio',  an.dominio);
  setVal('apt-reversa',  an.reversa);

  const r = dados.resistencias || {};
  setVal('res-astucia',     r.astucia);
  setVal('res-fortitude',   r.fortitude);
  setVal('res-reflexos',    r.reflexos);
  setVal('res-vontade',     r.vontade);
  setVal('res-integridade', r.integridade);

  const cb = dados.combate || {};
  setVal('iniciativa-outros', cb.iniciatvaOutros);
  setVal('atencao-outros',    cb.atencaoOutros);

  if (dados.pericias) {
    document.querySelectorAll('.per-dom').forEach(checkbox => {
      const perId = checkbox.dataset.per;
      if (dados.pericias[perId] !== undefined) {
        checkbox.checked = dados.pericias[perId];
      }
    });
  }

  const ri = dados.resImun || {};
  setVal('resistencias-texto', ri.resistencias);
  setVal('imunidades-texto',   ri.imunidades);

  restaurarCards('lista-acoes',           dados.acoes           || [], true);
  restaurarCards('lista-caracteristicas', dados.caracteristicas || [], false);
  restaurarCards('lista-aptidoes',        dados.aptidoes        || [], false);

  recalcularTodasPericias();
  recalcularCombate();
  recalcularVitais();
}

// ===== FUNÇÃO AUXILIAR DE PREENCHIMENTO =====
function setVal(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined) el.value = value;
}

// ===== RESTAURAR CARDS =====
function restaurarCards(listaId, itens, temExtras) {
  const lista = document.getElementById(listaId);
  if (!lista) return;
  lista.innerHTML = '';

  itens.forEach(item => {
    let card;
    if (temExtras) {
      const selectHtml = `
        <select class="card-tipo-select">
          <option value="acao">Ação</option>
          <option value="reacao">Reação</option>
          <option value="livre">Ação Livre</option>
          <option value="passiva">Passiva</option>
        </select>
      `;
      const extrasHtml = `
        <div class="card-extras">
          <div class="card-extra-item"><label>BÔNUS DE ATAQUE</label><input type="text" placeholder="Ex: +7"></div>
          <div class="card-extra-item"><label>DANO</label><input type="text" placeholder="Ex: 2d6+4"></div>
          <div class="card-extra-item"><label>TIPO DE DANO</label><input type="text" placeholder="Ex: Cortante"></div>
          <div class="card-extra-item"><label>ALCANCE</label><input type="text" placeholder="Ex: 1,5m"></div>
          <div class="card-extra-item"><label>CD</label><input type="text" placeholder="Ex: CD 15"></div>
          <div class="card-extra-item"><label>CUSTO (PE)</label><input type="text" placeholder="Ex: 3 PE"></div>
        </div>
      `;
      card = criarCardBase('Nome da Ação', selectHtml, extrasHtml);
      if (item.tipo) card.querySelector('.card-tipo-select').value = item.tipo;
      if (item.extras) {
        const inputs = card.querySelectorAll('.card-extra-item input');
        inputs.forEach((input, i) => {
          if (item.extras[i] !== undefined) input.value = item.extras[i];
        });
      }
    } else {
      const placeholder = listaId.includes('caracteristica')
        ? 'Nome da Característica'
        : 'Nome da Aptidão / Dote';
      card = criarCardBase(placeholder);
    }

    card.querySelector('.card-item-nome').value = item.nome      || '';
    card.querySelector('textarea').value         = item.descricao || '';
    lista.appendChild(card);
  });
}

// ===== RESETAR FICHA =====
document.getElementById('btn-resetar')
  .addEventListener('click', resetarFicha);

function resetarFicha() {

  const confirmar = confirm(
    "Tem certeza que deseja RESETAR a ficha?\n\nTodos os dados serão apagados."
  );

  if (!confirmar) return;

  // limpa inputs, selects e textareas
  document.querySelectorAll('input, select, textarea').forEach(el => {

    if (el.type === 'checkbox') {
      el.checked = false;
    }
    else if (el.type === 'number') {
      el.value = el.defaultValue || 0;
    }
    else if (el.type === 'file') {
      el.value = '';
    }
    else {
      el.value = '';
    }

  });

  // limpa listas dinâmicas
  [
    'lista-acoes',
    'lista-caracteristicas',
    'lista-aptidoes'
  ].forEach(id => {
    const lista = document.getElementById(id);
    if (lista) lista.innerHTML = '';
  });

  // valores padrão importantes
  document.getElementById('inimigo-nd').value = 1;

  // recalcula sistema
  recalcularTodasPericias();
  recalcularCombate();
  recalcularVitais();
  recalcularAtributos();

document
  .querySelectorAll('.atributo input')
  .forEach(el => el.dispatchEvent(new Event('input')));
}