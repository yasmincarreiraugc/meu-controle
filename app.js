// =====================================================================
// app.js: Meu controle (finanças, clientes que pagam e treino).
// Dados no Supabase (tabelas ctl_*, cada linha só da dona). Aberto como
// arquivo (file:), roda em modo de teste com os dados no navegador.
// =====================================================================
"use strict";

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");
const isoDe = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const hojeIso = () => isoDe(new Date());
const partes = (iso) => iso.split("-").map(Number);
const somaDias = (iso, n) => { const [a, m, d] = partes(iso); return isoDe(new Date(a, m - 1, d + n)); };
function somaMes(iso, n) {
  const [a, m, d] = partes(iso);
  const alvo = new Date(a, m - 1 + n, 1);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  return isoDe(new Date(alvo.getFullYear(), alvo.getMonth(), Math.min(d, ultimo)));
}
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_C = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const diaMes = (iso) => { const [a, m, d] = partes(iso); return `${d} de ${MESES_C[m - 1]}${a !== new Date().getFullYear() ? ` ${a}` : ""}`; };
const ddmm = (iso) => { const [, m, d] = partes(iso); return `${pad(d)}/${pad(m)}`; };
const nomeMes = (ym) => { const [a, m] = partes(ym + "-01"); return `${MESES[m - 1]}${a !== new Date().getFullYear() ? ` ${a}` : ""}`; };
const reais = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const $v = (v) => `<span class="v">${reais(v)}</span>`;
const soma = (l, f = (x) => x.valor) => l.reduce((t, x) => t + Number(f(x) || 0), 0);
function lerValor(txt) {
  const s = String(txt || "").trim().replace(/[^\d.,]/g, "");
  if (!s) return 0;
  return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s) || 0;
}
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

function toast(msg, tipo = "") {
  const t = document.createElement("div");
  t.className = `toast ${tipo}`;
  t.textContent = msg;
  $("#toast").appendChild(t);
  setTimeout(() => t.remove(), tipo === "erro" ? 6000 : 3200);
}

// ---------- ícones ----------
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.6 5.2"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  spark: '<path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevl: '<path d="M15 5l-7 7 7 7"/>',
  chevr: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  chat: '<path d="M4 19.5 5.3 16A8 8 0 1 1 8 18.7z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  run: '<circle cx="14" cy="4.5" r="2"/><path d="M5 21l4-6 3 2 2-5 4 3M9 11l2-4h4l3 4"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;
const pintarIcones = (r = document) => $$("[data-icon]", r).forEach((el) => { el.innerHTML = icon(el.dataset.icon); });

// ---------- categorias ----------
const CAT_SAIDA = [
  { id: "casa", nome: "Casa", cor: "#78b4f4" },
  { id: "mercado", nome: "Mercado", cor: "#f2db33" },
  { id: "contas", nome: "Contas fixas", cor: "#b9a3f0" },
  { id: "bernardo", nome: "Bernardo", cor: "#ff99d9" },
  { id: "transporte", nome: "Transporte", cor: "#7fcfa9" },
  { id: "saude", nome: "Saúde", cor: "#f7a072" },
  { id: "beleza", nome: "Beleza", cor: "#f5b8dc" },
  { id: "lazer", nome: "Lazer", cor: "#8ec3f0" },
  { id: "trabalho", nome: "Trabalho", cor: "#c9b48a" },
  { id: "outros", nome: "Outros", cor: "#c9c2b8" },
];
const CAT_ENTRADA = [
  { id: "clientes", nome: "Clientes", cor: "#ff99d9" },
  { id: "campanhas", nome: "Campanhas", cor: "#78b4f4" },
  { id: "tiktok", nome: "TikTok Shop", cor: "#f2db33" },
  { id: "outros", nome: "Outros", cor: "#c9c2b8" },
];
const cat = (l) => (l.tipo === "entrada" ? CAT_ENTRADA : CAT_SAIDA).find((c) => c.id === l.categoria) || { id: "outros", nome: "Outros", cor: "#c9c2b8" };
const CORES_TREINO = ["#ff99d9", "#78b4f4", "#f2db33", "#7fcfa9", "#b9a3f0"];

// ---------- banco ----------
const MODO_LOCAL = location.protocol === "file:" || !window.APP_CONFIG?.SUPABASE_URL;
const sb = !MODO_LOCAL && window.supabase ? window.supabase.createClient(window.APP_CONFIG.SUPABASE_URL, window.APP_CONFIG.SUPABASE_ANON_KEY) : null;

function tabela(nome, ordem, crescente = false) {
  const chave = `ctl_local_${nome}`;
  const ler = () => { try { return JSON.parse(store.get(chave) || "[]"); } catch { return []; } };
  const gravar = (l) => store.set(chave, JSON.stringify(l));
  return {
    async listar() {
      if (!sb) return ler();
      const { data, error } = await sb.from(nome).select("*").order(ordem, { ascending: crescente }).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async salvar(row) {
      if (!sb) {
        const l = ler();
        const i = row.id ? l.findIndex((x) => x.id === row.id) : -1;
        const n = i >= 0 ? { ...l[i], ...row } : { id: novoId(), created_at: new Date().toISOString(), ...row };
        if (i >= 0) l[i] = n; else l.unshift(n);
        gravar(l);
        return n;
      }
      const q = row.id ? sb.from(nome).update(row).eq("id", row.id) : sb.from(nome).insert(row);
      const { data, error } = await q.select().single();
      if (error) throw error;
      return data;
    },
    async apagar(id) {
      if (!sb) { gravar(ler().filter((x) => x.id !== id)); return; }
      const { error } = await sb.from(nome).delete().eq("id", id);
      if (error) throw error;
    },
  };
}

const T = {
  lanc: tabela("ctl_lancamentos", "data"),
  cob: tabela("ctl_cobrancas", "vencimento", true),
  treinos: tabela("ctl_treinos", "ordem", true),
  feitos: tabela("ctl_treino_feitos", "data"),
};
const D = { lanc: [], cob: [], treinos: [], feitos: [] };

async function carregarTudo() {
  const ks = Object.keys(T);
  const r = await Promise.allSettled(ks.map((k) => T[k].listar()));
  let falhou = false;
  ks.forEach((k, i) => {
    if (r[i].status === "fulfilled") D[k] = r[i].value;
    else { falhou = true; console.warn(k, r[i].reason); }
  });
  if (falhou) toast("Não consegui carregar tudo. Confira se as tabelas foram criadas no Supabase.", "erro");
}
async function salvar(k, row) {
  const n = await T[k].salvar(row);
  const i = D[k].findIndex((x) => x.id === n.id);
  if (i >= 0) D[k][i] = n; else D[k].unshift(n);
  return n;
}
async function apagar(k, id) {
  await T[k].apagar(id);
  D[k] = D[k].filter((x) => x.id !== id);
}
// Salva e avisa; se der erro, mostra e devolve null.
async function tentar(fn, ok) {
  try { const r = await fn(); if (ok) toast(ok); render(); return r ?? true; }
  catch (e) { console.warn(e); toast("Não consegui salvar. Tente de novo.", "erro"); return null; }
}

// ---------- janelas ----------
function janela(html, classe = "") {
  const d = document.createElement("dialog");
  if (classe) d.className = classe;
  d.innerHTML = html;
  document.body.appendChild(d);
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  pintarIcones(d);
  d.showModal();
  return d;
}

// ---------- navegação ----------
const TITULOS = { inicio: "Início", financas: "Finanças", clientes: "Clientes", treino: "Treino" };
let pagina = "inicio";
function ir(p) {
  if (!TITULOS[p]) p = "inicio";
  pagina = p;
  $$("[data-pg]").forEach((s) => { s.hidden = s.dataset.pg !== p; });
  $$(".abas button").forEach((b) => {
    b.classList.toggle("on", b.dataset.ir === p);
    if (b.dataset.ir === p) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  $("#topo-titulo").textContent = TITULOS[p];
  if (location.hash !== `#${p}`) history.replaceState(null, "", `#${p}`);
  render();
  window.scrollTo(0, 0);
}
function render() {
  ({ inicio: rInicio, financas: rFinancas, clientes: rClientes, treino: rTreino })[pagina]();
}

// ---------- regras de dinheiro ----------
function vence(iso) {
  const h = hojeIso();
  if (iso < h) return { t: `venceu ${diaMes(iso)}`, cls: "atraso" };
  if (iso === h) return { t: "vence hoje", cls: "hoje" };
  if (iso === somaDias(h, 1)) return { t: "vence amanhã", cls: "" };
  return { t: `vence ${diaMes(iso)}`, cls: "" };
}
function resumoMes(ym) {
  const doMes = D.lanc.filter((l) => l.data.startsWith(ym));
  const entrou = soma(doMes.filter((l) => l.tipo === "entrada"));
  const saiu = soma(doMes.filter((l) => l.tipo === "saida" && l.pago));
  const aPagar = soma(doMes.filter((l) => l.tipo === "saida" && !l.pago));
  return { doMes, entrou, saiu, aPagar, saldo: entrou - saiu };
}

function itemConta(l) {
  const v = vence(l.data);
  return `<li class="item clicavel" data-abrir-lanc="${l.id}">
    <label class="check" title="Marcar como paga"><input type="checkbox" data-pagar-conta="${l.id}" aria-label="Paguei ${esc(l.descricao)}"><span>${icon("check")}</span></label>
    <div class="item-txt"><b>${esc(l.descricao || cat(l).nome)}</b><small class="${v.cls === "atraso" ? "atraso" : ""}">${cat(l).nome} · ${v.t}</small></div>
    <span class="item-val">${$v(l.valor)}</span></li>`;
}
function itemLanc(l) {
  const c = cat(l);
  const entra = l.tipo === "entrada";
  return `<li class="item clicavel" data-abrir-lanc="${l.id}">
    <span class="item-ico" style="background:${c.cor}40">${icon(entra ? "up" : "down")}</span>
    <div class="item-txt"><b>${esc(l.descricao || c.nome)}</b><small>${c.nome}${l.recorrente ? " · todo mês" : ""}${!entra && !l.pago ? ` · <span class="etiqueta ${vence(l.data).cls}">a pagar</span>` : ""}</small></div>
    <span class="item-val ${entra ? "entra" : ""}">${entra ? "+ " : "- "}${$v(l.valor)}</span></li>`;
}
function itemCob(c, comCheck = true) {
  const v = c.pago ? { t: `recebido ${c.data_pagamento ? diaMes(c.data_pagamento) : ""}`, cls: "ok" } : vence(c.vencimento);
  return `<li class="item clicavel" data-abrir-cob="${c.id}">
    ${comCheck ? `<label class="check" title="Marcar como recebido"><input type="checkbox" data-receber="${c.id}" ${c.pago ? "checked" : ""} aria-label="Recebi de ${esc(c.cliente)}"><span>${icon("check")}</span></label>` : ""}
    <div class="item-txt"><b>${esc(c.cliente)}</b>
      <small>${c.descricao ? esc(c.descricao) + " · " : ""}<span class="etiqueta ${v.cls}">${v.t}</span>${c.recorrente ? " · todo mês" : ""}</small>
      ${!c.pago && c.telefone ? `<div style="margin-top:8px"><button class="btn mini" data-cobrar="${c.id}">${icon("chat")} Cobrar no WhatsApp</button></div>` : ""}
    </div>
    <span class="item-val">${$v(c.valor)}</span></li>`;
}

// Paguei / desfiz uma conta. Conta que repete todo mês cria a do mês seguinte.
async function pagarConta(id, pago) {
  const l = D.lanc.find((x) => x.id === id);
  if (!l) return;
  await tentar(async () => {
    await salvar("lanc", { id, pago });
    if (pago && l.recorrente) {
      const prox = somaMes(l.data, 1);
      const existe = D.lanc.some((x) => x.tipo === "saida" && x.descricao === l.descricao && x.data === prox);
      if (!existe) await salvar("lanc", { tipo: "saida", descricao: l.descricao, categoria: l.categoria, valor: l.valor, data: prox, pago: false, recorrente: true });
    }
  }, pago ? (l.recorrente ? `Paga. A de ${nomeMes(somaMes(l.data, 1).slice(0, 7))} já ficou agendada.` : "Conta paga.") : "Voltou pra contas a pagar.");
}

// Recebi / desfiz de um cliente. Entra (ou sai) das finanças sozinho.
async function receber(id, pago) {
  const c = D.cob.find((x) => x.id === id);
  if (!c) return;
  await tentar(async () => {
    await salvar("cob", { id, pago, data_pagamento: pago ? hojeIso() : null });
    const ligados = D.lanc.filter((l) => l.cobranca_id === id);
    if (pago && !ligados.length) {
      await salvar("lanc", { tipo: "entrada", categoria: "clientes", descricao: `${c.cliente}${c.descricao ? ": " + c.descricao : ""}`, valor: c.valor, data: hojeIso(), pago: true, cobranca_id: id });
    }
    if (!pago) for (const l of ligados) await apagar("lanc", l.id);
    if (pago && c.recorrente) {
      const prox = somaMes(c.vencimento, 1);
      const existe = D.cob.some((x) => x.cliente === c.cliente && x.descricao === c.descricao && x.vencimento === prox);
      if (!existe) await salvar("cob", { cliente: c.cliente, telefone: c.telefone, descricao: c.descricao, valor: c.valor, vencimento: prox, pago: false, recorrente: true, notas: c.notas });
    }
  }, pago ? "Recebido! Já entrou nas finanças." : "Voltou pra a receber.");
}

function cobrarWhats(id) {
  const c = D.cob.find((x) => x.id === id);
  if (!c?.telefone) return;
  let num = c.telefone.replace(/\D/g, "");
  if (num.length === 10 || num.length === 11) num = "55" + num;
  const nome = c.cliente.trim().split(/\s+/)[0];
  const venceu = c.vencimento < hojeIso();
  const msg = `Oi, ${nome}! Tudo bem? Passando pra lembrar do pagamento${c.descricao ? ` de ${c.descricao}` : ""}, no valor de ${reais(c.valor)}, ${venceu ? `que venceu em ${ddmm(c.vencimento)}` : `com vencimento em ${ddmm(c.vencimento)}`}. Qualquer dúvida é só me chamar.`;
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
}

// ---------- regras de treino ----------
function inicioSemana() { const h = hojeIso(); return somaDias(h, -((new Date().getDay() + 6) % 7)); }
function treinoSugerido() {
  if (!D.treinos.length) return null;
  const ult = [...D.feitos].filter((f) => D.treinos.some((t) => t.id === f.treino_id))
    .sort((a, b) => (b.data + b.created_at).localeCompare(a.data + a.created_at))[0];
  if (!ult) return D.treinos[0];
  const i = D.treinos.findIndex((t) => t.id === ult.treino_id);
  return D.treinos[(i + 1) % D.treinos.length];
}
function semanaHtml() {
  const ini = inicioSemana(), h = hojeIso();
  const letras = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  return `<div class="semana">${letras.map((l, i) => {
    const dia = somaDias(ini, i);
    const f = D.feitos.find((x) => x.data === dia);
    return `<div class="${f ? "feito" : ""} ${dia === h ? "hoje" : ""}" ${f ? `style="--c:${esc(f.cor)}"` : ""} title="${f ? esc(f.treino_nome) : ""}">${l}<b>${partes(dia)[2]}</b><i></i></div>`;
  }).join("")}</div>`;
}

// =====================================================================
// INÍCIO
// =====================================================================
function rInicio() {
  const h = hojeIso();
  const r = resumoMes(h.slice(0, 7));
  const contas = D.lanc.filter((l) => l.tipo === "saida" && !l.pago);
  const cobs = D.cob.filter((c) => !c.pago);
  const ate = somaDias(h, 7);
  const ordena = (a, b) => a.d.localeCompare(b.d);
  const agora = [...contas.filter((c) => c.data <= h).map((o) => ({ d: o.data, html: itemConta(o) })),
    ...cobs.filter((c) => c.vencimento <= h).map((o) => ({ d: o.vencimento, html: itemCob(o) }))].sort(ordena);
  const prox = [...contas.filter((c) => c.data > h && c.data <= ate).map((o) => ({ d: o.data, html: itemConta(o) })),
    ...cobs.filter((c) => c.vencimento > h && c.vencimento <= ate).map((o) => ({ d: o.vencimento, html: itemCob(o) }))].sort(ordena);
  const sug = treinoSugerido();
  const fezHoje = D.feitos.filter((f) => f.data === h);
  const naSemana = D.feitos.filter((f) => f.data >= inicioSemana()).length;
  const aReceber = soma(cobs);

  $("#pg-inicio").innerHTML = `
    <div class="card escuro">
      <span class="rot">Saldo de ${nomeMes(h.slice(0, 7))}</span>
      <div class="saldo-num">${$v(r.saldo)}</div>
      <div class="trio">
        <div><span class="rot">Entrou</span><b>${$v(r.entrou)}</b></div>
        <div><span class="rot">Saiu</span><b>${$v(r.saiu)}</b></div>
        <div><span class="rot">A receber</span><b>${$v(aReceber)}</b></div>
      </div>
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("spark")} Pra hoje</h2></div>
      <ul class="lista">
        ${fezHoje.length ? `<li class="item"><span class="item-ico" style="background:${esc(fezHoje[0].cor)}40">${icon("check")}</span><div class="item-txt"><b>Treino feito: ${esc(fezHoje.map((f) => f.treino_nome).join(", "))}</b><small>Boa, Yasmin!</small></div></li>`
          : sug ? `<li class="item"><span class="item-ico" style="background:${esc(sug.cor)}40">${icon("dumbbell")}</span><div class="item-txt"><b>${esc(sug.nome)}</b><small>${(sug.exercicios || []).length} exercícios · o próximo da sua sequência</small></div><button class="btn amarelo mini" data-comecar="${sug.id}">${icon("play")} Começar</button></li>` : ""}
        ${agora.map((x) => x.html).join("")}
      </ul>
      ${!agora.length && !sug && !fezHoje.length ? `<p class="vazio">Nada vencendo hoje. Dia tranquilo.</p>` : ""}
      ${!agora.length && (sug || fezHoje.length) ? `<p class="hint">Nenhuma conta nem cobrança vencendo hoje.</p>` : ""}
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("clock")} Próximos 7 dias</h2></div>
      ${prox.length ? `<ul class="lista">${prox.map((x) => x.html).join("")}</ul>` : `<p class="vazio">Nenhuma conta nem cobrança nos próximos 7 dias.</p>`}
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("dumbbell")} Treino da semana</h2><span class="etiqueta">${naSemana} ${naSemana === 1 ? "treino" : "treinos"}</span></div>
      ${semanaHtml()}
    </div>
    <p style="text-align:center;margin:18px 0 0">${sb ? `<button class="btn link" id="sair">Sair da conta</button>` : ""}</p>`;
  $("#sair")?.addEventListener("click", async () => { await sb.auth.signOut(); mostrarLogin(); });
}

// =====================================================================
// FINANÇAS
// =====================================================================
let mesFin = hojeIso().slice(0, 7);
function rFinancas() {
  const r = resumoMes(mesFin);
  const h = hojeIso();
  const ehAtual = mesFin === h.slice(0, 7);
  const contas = D.lanc.filter((l) => l.tipo === "saida" && !l.pago && (l.data.startsWith(mesFin) || (ehAtual && l.data < mesFin)))
    .sort((a, b) => a.data.localeCompare(b.data));
  const gastos = r.doMes.filter((l) => l.tipo === "saida");
  const totalG = soma(gastos);
  const porCat = CAT_SAIDA.map((c) => ({ ...c, v: soma(gastos.filter((l) => (l.categoria || "outros") === c.id)) })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v);
  const lancs = r.doMes.filter((l) => l.tipo === "entrada" || l.pago).sort((a, b) => (b.data + b.created_at).localeCompare(a.data + a.created_at));
  const dias = [...new Set(lancs.map((l) => l.data))];

  $("#pg-financas").innerHTML = `
    <div class="mes-nav">
      <button data-mes="-1" aria-label="Mês anterior">${icon("chevl")}</button>
      <b>${nomeMes(mesFin)}</b>
      <button data-mes="1" aria-label="Próximo mês">${icon("chevr")}</button>
    </div>
    <div class="tons">
      <div class="tom amarelo largo"><span>Saldo do mês</span><b>${$v(r.saldo)}</b><small>${r.aPagar ? `se pagar o que falta, fica ${$v(r.saldo - r.aPagar)}` : "o que entrou menos o que saiu"}</small></div>
      <div class="tom azul"><span>Entrou</span><b>${$v(r.entrou)}</b></div>
      <div class="tom rosa"><span>Saiu</span><b>${$v(r.saiu)}</b></div>
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("receipt")} Contas a pagar</h2><span class="etiqueta">${$v(soma(contas))}</span></div>
      ${contas.length ? `<ul class="lista">${contas.map(itemConta).join("")}</ul>` : `<p class="vazio">Nenhuma conta pendente${ehAtual ? "" : " nesse mês"}.</p>`}
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("wallet")} Pra onde foi o dinheiro</h2></div>
      ${porCat.length ? `<ul class="barras">${porCat.map((c) => `<li><span>${c.nome}</span><span class="trilho"><i style="width:${Math.max(4, (c.v / porCat[0].v) * 100)}%;background:${c.cor}"></i></span><b>${$v(c.v)}</b></li>`).join("")}</ul>
        <p class="hint">${porCat.slice(0, 3).map((c) => `${c.nome}: ${Math.round((c.v / totalG) * 100)}%`).join(" · ")}</p>` : `<p class="vazio">Os gastos aparecem aqui por categoria.</p>`}
    </div>
    <div class="card">
      <div class="card-topo"><h2>${icon("money")} Lançamentos</h2></div>
      ${dias.length ? dias.map((d) => `<p class="dia-rot">${d === h ? "Hoje" : d === somaDias(h, -1) ? "Ontem" : diaMes(d)}</p>
        <ul class="lista">${lancs.filter((l) => l.data === d).map(itemLanc).join("")}</ul>`).join("")
        : `<p class="vazio">Nada lançado em ${nomeMes(mesFin)}. Toque no + pra lançar um gasto ou uma entrada.</p>`}
    </div>`;
}

function editarLanc(l, tipoInicial = "saida") {
  const tipo0 = l?.tipo || tipoInicial;
  const d = janela(`
    <form id="f-lanc">
      <h2>${l ? "Editar lançamento" : tipo0 === "entrada" ? "Nova entrada" : "Novo gasto"}</h2>
      <div class="seg-grupo" role="radiogroup" aria-label="Tipo" style="margin-top:12px">
        <label><input type="radio" name="tipo" value="saida" ${tipo0 === "saida" ? "checked" : ""}> Saiu</label>
        <label><input type="radio" name="tipo" value="entrada" ${tipo0 === "entrada" ? "checked" : ""}> Entrou</label>
      </div>
      <label class="label" for="l-valor">Valor</label>
      <input class="input valor-grande" id="l-valor" inputmode="decimal" placeholder="R$ 0,00" required value="${l ? String(l.valor).replace(".", ",") : ""}">
      <label class="label" for="l-desc">Descrição</label>
      <input class="input" id="l-desc" maxlength="80" placeholder="Ex: conta de luz, mercado, cliente..." value="${esc(l?.descricao || "")}">
      <span class="label">Categoria</span>
      <div class="chips" id="l-cats" role="radiogroup" aria-label="Categoria"></div>
      <label class="label" for="l-data" id="l-data-rot">Data</label>
      <input class="input" id="l-data" type="date" required value="${l?.data || hojeIso()}">
      <div data-so-saida>
        <label class="switch"><input type="checkbox" id="l-pago" ${!l || l.pago ? "checked" : ""}><span class="track"></span> Já paguei</label>
        <label class="switch"><input type="checkbox" id="l-rec" ${l?.recorrente ? "checked" : ""}><span class="track"></span> Repete todo mês</label>
        <p class="hint" id="l-dica"></p>
      </div>
      ${l?.cobranca_id ? `<p class="hint">Veio de um cliente que pagou. Se desmarcar o pagamento lá em Clientes, ele sai daqui.</p>` : ""}
      <div class="dlg-acoes">
        ${l ? `<button class="btn perigo" type="button" id="l-apagar">Apagar</button>` : ""}
        <button class="btn" type="button" id="l-cancelar">Cancelar</button>
        <button class="btn primary" type="submit">Salvar</button>
      </div>
    </form>`);
  let catAtual = l?.categoria || (tipo0 === "entrada" ? "clientes" : "casa");
  const tipoAtual = () => $("input[name=tipo]:checked", d).value;
  const atualizar = () => {
    const t = tipoAtual();
    const lista = t === "entrada" ? CAT_ENTRADA : CAT_SAIDA;
    if (!lista.some((c) => c.id === catAtual)) catAtual = lista[0].id;
    $("#l-cats", d).innerHTML = lista.map((c) => `<label><input type="radio" name="cat" value="${c.id}" ${c.id === catAtual ? "checked" : ""}><i style="background:${c.cor}"></i>${c.nome}</label>`).join("");
    $$("input[name=cat]", d).forEach((i) => i.addEventListener("change", () => { catAtual = i.value; }));
    $("[data-so-saida]", d).hidden = t === "entrada";
    const pago = t === "entrada" || $("#l-pago", d).checked;
    $("#l-data-rot", d).textContent = pago ? "Data" : "Vencimento";
    $("#l-dica", d).textContent = pago ? ($("#l-rec", d).checked ? "Repete: ao pagar, a do mês seguinte já fica agendada." : "")
      : "Fica em Contas a pagar e aparece no Início quando estiver perto de vencer.";
  };
  $$("input[name=tipo]", d).forEach((i) => i.addEventListener("change", atualizar));
  $("#l-pago", d).addEventListener("change", atualizar);
  $("#l-rec", d).addEventListener("change", atualizar);
  atualizar();
  if (!l) setTimeout(() => $("#l-valor", d).focus(), 50);
  $("#l-cancelar", d).addEventListener("click", () => d.close());
  $("#l-apagar", d)?.addEventListener("click", async () => {
    if (!confirm("Apagar esse lançamento?")) return;
    if (await tentar(() => apagar("lanc", l.id), "Apagado.")) d.close();
  });
  $("#f-lanc", d).addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const valor = lerValor($("#l-valor", d).value);
    if (!valor) { toast("Coloque o valor.", "erro"); $("#l-valor", d).focus(); return; }
    const t = tipoAtual();
    const row = {
      ...(l ? { id: l.id } : {}),
      tipo: t, valor, categoria: catAtual,
      descricao: $("#l-desc", d).value.trim(),
      data: $("#l-data", d).value || hojeIso(),
      pago: t === "entrada" ? true : $("#l-pago", d).checked,
      recorrente: t === "entrada" ? false : $("#l-rec", d).checked,
    };
    if (await tentar(() => salvar("lanc", row), l ? "Atualizado." : t === "entrada" ? "Entrada lançada." : row.pago ? "Gasto lançado." : "Conta agendada.")) {
      d.close();
      if (pagina === "financas" && !row.data.startsWith(mesFin) && row.pago) { mesFin = row.data.slice(0, 7); render(); }
    }
  });
}

// =====================================================================
// CLIENTES
// =====================================================================
let filtroCli = "aberto";
function rClientes() {
  const h = hojeIso(), ym = h.slice(0, 7);
  const abertos = D.cob.filter((c) => !c.pago).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const pagos = D.cob.filter((c) => c.pago).sort((a, b) => String(b.data_pagamento).localeCompare(String(a.data_pagamento)));
  const vencidos = abertos.filter((c) => c.vencimento < h);
  const recMes = pagos.filter((c) => String(c.data_pagamento || "").startsWith(ym));
  const lista = filtroCli === "aberto" ? abertos : filtroCli === "pagos" ? pagos : [...abertos, ...pagos];
  const nomes = new Set(D.cob.map((c) => c.cliente.trim().toLowerCase()));

  $("#pg-clientes").innerHTML = `
    <div class="tons">
      <div class="tom rosa largo"><span>A receber</span><b>${$v(soma(abertos))}</b><small>${abertos.length} cobrança(s) em aberto${nomes.size ? ` · ${nomes.size} cliente(s) no total` : ""}</small></div>
      <div class="tom ${vencidos.length ? "creme" : "azul"}"><span>Vencido</span><b>${$v(soma(vencidos))}</b><small>${vencidos.length ? `${vencidos.length} pra cobrar` : "ninguém atrasado"}</small></div>
      <div class="tom amarelo"><span>Recebido em ${MESES[partes(h)[1] - 1]}</span><b>${$v(soma(recMes))}</b><small>${recMes.length} pagamento(s)</small></div>
    </div>
    <div class="filtros" role="group" aria-label="Filtrar">
      ${[["aberto", `A receber ${abertos.length}`], ["pagos", `Recebidos ${pagos.length}`], ["todos", "Todos"]].map(([v, t]) =>
        `<button data-filtro-cli="${v}" class="${v === filtroCli ? "on" : ""}">${t}</button>`).join("")}
    </div>
    <div class="card">
      ${lista.length ? `<ul class="lista">${lista.map((c) => itemCob(c)).join("")}</ul>`
        : D.cob.length ? `<p class="vazio">Nada nesse filtro.</p>`
        : `<h2>Nenhum cliente ainda</h2><p class="vazio">Cadastre quem te deve, o valor e quando vence. No dia, aparece no Início e você cobra pelo WhatsApp com um toque.</p>
           <button class="btn primary" style="margin-top:14px" data-nova-cob>${icon("plus")} Nova cobrança</button>`}
    </div>`;
}

function editarCob(c) {
  const clientes = [...new Map(D.cob.map((x) => [x.cliente.trim().toLowerCase(), x])).values()];
  const d = janela(`
    <form id="f-cob">
      <h2>${c ? "Editar cobrança" : "Nova cobrança"}</h2>
      <label class="label" for="c-cliente">Cliente</label>
      <input class="input" id="c-cliente" list="c-lista" maxlength="80" required placeholder="Nome do cliente" value="${esc(c?.cliente || "")}">
      <datalist id="c-lista">${clientes.map((x) => `<option value="${esc(x.cliente)}">`).join("")}</datalist>
      <label class="label" for="c-tel">WhatsApp (com DDD)</label>
      <input class="input" id="c-tel" type="tel" inputmode="tel" maxlength="20" placeholder="(13) 99999-9999" value="${esc(c?.telefone || "")}">
      <label class="label" for="c-desc">O que é</label>
      <input class="input" id="c-desc" maxlength="80" placeholder="Ex: mensalidade, site, parcela 2 de 3" value="${esc(c?.descricao || "")}">
      <div class="linha2">
        <div><label class="label" for="c-valor">Valor</label><input class="input" id="c-valor" inputmode="decimal" required placeholder="R$ 0,00" value="${c ? String(c.valor).replace(".", ",") : ""}"></div>
        <div><label class="label" for="c-venc">Vencimento</label><input class="input" id="c-venc" type="date" required value="${c?.vencimento || hojeIso()}"></div>
      </div>
      <label class="switch"><input type="checkbox" id="c-rec" ${c?.recorrente ? "checked" : ""}><span class="track"></span> Cobrar todo mês</label>
      <label class="switch"><input type="checkbox" id="c-pago" ${c?.pago ? "checked" : ""}><span class="track"></span> Já recebi</label>
      <label class="label" for="c-notas">Anotações</label>
      <textarea class="input" id="c-notas" rows="2" maxlength="1000" placeholder="Pix, combinados...">${esc(c?.notas || "")}</textarea>
      <div class="dlg-acoes">
        ${c ? `<button class="btn perigo" type="button" id="c-apagar">Apagar</button>` : ""}
        <button class="btn" type="button" id="c-cancelar">Cancelar</button>
        <button class="btn primary" type="submit">Salvar</button>
      </div>
    </form>`);
  // Escolheu um cliente que já existe: puxa o WhatsApp dele.
  $("#c-cliente", d).addEventListener("change", (ev) => {
    const x = clientes.find((y) => y.cliente.trim().toLowerCase() === ev.target.value.trim().toLowerCase());
    if (x && !$("#c-tel", d).value) $("#c-tel", d).value = x.telefone || "";
  });
  if (!c) setTimeout(() => $("#c-cliente", d).focus(), 50);
  $("#c-cancelar", d).addEventListener("click", () => d.close());
  $("#c-apagar", d)?.addEventListener("click", async () => {
    if (!confirm(`Apagar a cobrança de ${c.cliente}?`)) return;
    if (await tentar(() => apagar("cob", c.id), "Apagada.")) d.close();
  });
  $("#f-cob", d).addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const valor = lerValor($("#c-valor", d).value);
    if (!valor) { toast("Coloque o valor.", "erro"); return; }
    const pago = $("#c-pago", d).checked;
    const row = {
      ...(c ? { id: c.id } : {}),
      cliente: $("#c-cliente", d).value.trim(),
      telefone: $("#c-tel", d).value.trim(),
      descricao: $("#c-desc", d).value.trim(),
      valor,
      vencimento: $("#c-venc", d).value || hojeIso(),
      recorrente: $("#c-rec", d).checked,
      notas: $("#c-notas", d).value.trim(),
    };
    if (!row.cliente) return;
    const salva = await tentar(() => salvar("cob", row), c ? "Cobrança atualizada." : "Cobrança criada.");
    if (!salva) return;
    d.close();
    if (pago !== !!c?.pago) await receber(salva.id, pago);
  });
}

// =====================================================================
// TREINO
// =====================================================================
function rTreino() {
  const h = hojeIso();
  const sug = treinoSugerido();
  const semana = D.feitos.filter((f) => f.data >= inicioSemana()).length;
  const mes = D.feitos.filter((f) => f.data.startsWith(h.slice(0, 7))).length;
  const hist = [...D.feitos].sort((a, b) => (b.data + b.created_at).localeCompare(a.data + a.created_at)).slice(0, 12);
  const ultimoDe = (id) => D.feitos.filter((f) => f.treino_id === id).map((f) => f.data).sort().pop();

  $("#pg-treino").innerHTML = `
    <a class="card escuro" href="central-de-treino.html" style="display:flex;align-items:center;gap:14px;text-decoration:none">
      <span style="font-size:30px" aria-hidden="true">🏋️‍♀️</span>
      <span style="flex:1"><b style="font-family:var(--titulo);font-size:24px;display:block">Central de treino</b>
        <span class="rot">Treino do dia, medalhas, níveis, medidas e fotos</span></span>
      <span aria-hidden="true" style="font-size:24px">›</span></a>
    <div class="card">
      <div class="card-topo"><h2>${icon("dumbbell")} Esta semana</h2><span class="etiqueta">${mes} no mês</span></div>
      ${semanaHtml()}
      <p class="hint">${semana ? `${semana} ${semana === 1 ? "treino" : "treinos"} esta semana.` : "Nenhum treino ainda esta semana."}</p>
    </div>
    <div class="card-topo" style="margin:18px 2px 10px"><h2 style="font-size:22px">Seus treinos</h2>
      <button class="btn mini" data-novo-treino>${icon("plus")} Novo treino</button></div>
    ${D.treinos.length ? `<div class="treinos">${D.treinos.map((t) => {
      const u = ultimoDe(t.id);
      return `<div class="treino-card clicavel" style="--c:${esc(t.cor)}" data-editar-treino="${t.id}">
        <div class="item-txt"><b>${esc(t.nome)}${sug?.id === t.id ? `<span class="sugerido">próximo</span>` : ""}</b>
          <small>${(t.exercicios || []).length} exercícios${u ? ` · último em ${diaMes(u)}` : ""}</small></div>
        <button class="btn amarelo mini" data-comecar="${t.id}">${icon("play")} Começar</button></div>`;
    }).join("")}</div>` : `<div class="card"><h2>Monte seu primeiro treino</h2>
      <p class="vazio">Crie o Treino A, B, C com os exercícios, séries e carga. Depois é só tocar em Começar, ir marcando e concluir. A semana vai se preenchendo.</p>
      <button class="btn primary" style="margin-top:14px" data-novo-treino>${icon("plus")} Montar treino</button></div>`}
    <button class="btn" style="width:100%;margin:12px 0" data-treino-livre>${icon("run")} Registrar outra atividade</button>
    <div class="card">
      <div class="card-topo"><h2>${icon("clock")} Histórico</h2></div>
      ${hist.length ? `<ul class="lista">${hist.map((f) => `<li class="item">
        <span class="item-ico" style="background:${esc(f.cor)}40">${icon("check")}</span>
        <div class="item-txt"><b>${esc(f.treino_nome)}</b><small>${f.data === h ? "hoje" : diaMes(f.data)}${f.duracao_min ? ` · ${f.duracao_min} min` : ""}${f.exercicios_feitos ? ` · ${f.exercicios_feitos} exercícios` : ""}${f.notas ? ` · ${esc(f.notas)}` : ""}</small></div>
        <button class="x-btn" data-apagar-feito="${f.id}" aria-label="Apagar registro">${icon("x")}</button></li>`).join("")}</ul>`
        : `<p class="vazio">Os treinos concluídos aparecem aqui.</p>`}
    </div>`;
}

function exLinha(e = {}) {
  return `<div class="ex-linha">
    <input class="input" data-ex="nome" placeholder="Exercício" maxlength="60" value="${esc(e.nome || "")}" aria-label="Exercício">
    <input class="input" data-ex="series" inputmode="numeric" placeholder="3" value="${esc(e.series ?? "")}" aria-label="Séries">
    <input class="input" data-ex="reps" placeholder="12" maxlength="10" value="${esc(e.reps ?? "")}" aria-label="Repetições">
    <input class="input" data-ex="carga" placeholder="kg" maxlength="10" value="${esc(e.carga ?? "")}" aria-label="Carga">
    <button class="x-btn" type="button" data-tirar-ex aria-label="Tirar exercício">${icon("x")}</button></div>`;
}
function editarTreino(t) {
  const n = D.treinos.length;
  const cor0 = t?.cor || CORES_TREINO[n % CORES_TREINO.length];
  const d = janela(`
    <form id="f-treino">
      <h2>${t ? "Editar treino" : "Novo treino"}</h2>
      <label class="label" for="t-nome">Nome</label>
      <input class="input" id="t-nome" maxlength="40" required placeholder="Ex: Treino A, Inferiores" value="${esc(t?.nome || `Treino ${"ABCDEFGH"[n] || n + 1}`)}">
      <span class="label">Cor</span>
      <div class="cores" role="radiogroup" aria-label="Cor">${CORES_TREINO.map((c) => `<label style="--c:${c}"><input type="radio" name="cor" value="${c}" ${c === cor0 ? "checked" : ""} aria-label="Cor"></label>`).join("")}</div>
      <div class="ex-cab"><span>Exercício</span><span>Séries</span><span>Reps</span><span>Carga</span><span></span></div>
      <div id="t-exs">${(t?.exercicios?.length ? t.exercicios : [{}, {}, {}]).map(exLinha).join("")}</div>
      <button class="btn mini" type="button" id="t-mais" style="margin-top:10px">${icon("plus")} Exercício</button>
      <div class="dlg-acoes">
        ${t ? `<button class="btn perigo" type="button" id="t-apagar">Apagar</button>` : ""}
        <button class="btn" type="button" id="t-cancelar">Cancelar</button>
        <button class="btn primary" type="submit">Salvar</button>
      </div>
    </form>`);
  const ligarX = () => $$("[data-tirar-ex]", d).forEach((b) => { b.onclick = () => b.closest(".ex-linha").remove(); });
  ligarX();
  $("#t-mais", d).addEventListener("click", () => {
    $("#t-exs", d).insertAdjacentHTML("beforeend", exLinha());
    ligarX();
    $("#t-exs .ex-linha:last-child [data-ex=nome]", d).focus();
  });
  $("#t-cancelar", d).addEventListener("click", () => d.close());
  $("#t-apagar", d)?.addEventListener("click", async () => {
    if (!confirm(`Apagar o ${t.nome}? O histórico continua.`)) return;
    if (await tentar(() => apagar("treinos", t.id), "Treino apagado.")) d.close();
  });
  $("#f-treino", d).addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const exercicios = $$(".ex-linha", d).map((l) => {
      const v = (k) => $(`[data-ex=${k}]`, l).value.trim();
      return { nome: v("nome"), series: v("series"), reps: v("reps"), carga: v("carga") };
    }).filter((e) => e.nome);
    const row = {
      ...(t ? { id: t.id } : { ordem: n }),
      nome: $("#t-nome", d).value.trim() || "Treino",
      cor: $("input[name=cor]:checked", d)?.value || cor0,
      exercicios,
    };
    if (await tentar(() => salvar("treinos", row), t ? "Treino atualizado." : "Treino criado.")) {
      D.treinos.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
      d.close();
      render();
    }
  });
}

function comecarTreino(id) {
  const t = D.treinos.find((x) => x.id === id);
  if (!t) return;
  const inicio = Date.now();
  const exs = t.exercicios || [];
  const d = janela(`
    <div class="dlg fazendo">
      <h2 style="text-align:center">${esc(t.nome)}</h2>
      <p class="cronometro" id="tr-tempo" aria-live="off">0:00</p>
      ${exs.length ? `<ul class="lista">${exs.map((e, i) => `<li class="item" data-i="${i}">
        <label class="check"><input type="checkbox" data-fiz="${i}" aria-label="Fiz ${esc(e.nome)}"><span>${icon("check")}</span></label>
        <div class="item-txt"><b>${esc(e.nome)}</b><small>${[e.series && `${esc(e.series)} séries`, e.reps && `${esc(e.reps)} reps`].filter(Boolean).join(" de ") || "&nbsp;"}</small></div>
        <input class="input carga" data-carga="${i}" value="${esc(e.carga || "")}" placeholder="carga" aria-label="Carga de ${esc(e.nome)}"></li>`).join("")}</ul>`
        : `<p class="vazio" style="text-align:center">Esse treino ainda não tem exercícios. Dá pra concluir assim mesmo.</p>`}
      <label class="label" for="tr-notas">Como foi?</label>
      <input class="input" id="tr-notas" maxlength="200" placeholder="Opcional">
      <div class="dlg-acoes">
        <button class="btn" type="button" id="tr-cancelar">Cancelar</button>
        <button class="btn primary" type="button" id="tr-ok">${icon("check")} Concluir treino</button>
      </div>
    </div>`);
  const relogio = setInterval(() => {
    const s = Math.floor((Date.now() - inicio) / 1000);
    $("#tr-tempo", d).textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
  }, 1000);
  d.addEventListener("close", () => clearInterval(relogio));
  $$("[data-fiz]", d).forEach((c) => c.addEventListener("change", () => c.closest(".item").classList.toggle("feito", c.checked)));
  $("#tr-cancelar", d).addEventListener("click", () => {
    if ($$("[data-fiz]:checked", d).length && !confirm("Sair sem salvar o treino?")) return;
    d.close();
  });
  $("#tr-ok", d).addEventListener("click", async () => {
    const feitos = $$("[data-fiz]:checked", d).length;
    const novas = exs.map((e, i) => ({ ...e, carga: $(`[data-carga="${i}"]`, d).value.trim() }));
    const mudou = novas.some((e, i) => e.carga !== (exs[i].carga || ""));
    const ok = await tentar(async () => {
      await salvar("feitos", { data: hojeIso(), treino_id: t.id, treino_nome: t.nome, cor: t.cor, duracao_min: Math.max(1, Math.round((Date.now() - inicio) / 60000)), exercicios_feitos: feitos, notas: $("#tr-notas", d).value.trim() });
      if (mudou) await salvar("treinos", { id: t.id, exercicios: novas });
    }, mudou ? "Treino concluído! Cargas novas salvas." : "Treino concluído!");
    if (ok) d.close();
  });
}

function treinoLivre() {
  const d = janela(`
    <form id="f-livre">
      <h2>Outra atividade</h2>
      <label class="label" for="lv-nome">O que você fez</label>
      <input class="input" id="lv-nome" list="lv-lista" maxlength="40" required placeholder="Ex: Caminhada">
      <datalist id="lv-lista">${["Caminhada", "Corrida", "Pilates", "Funcional", "Bike", "Dança", "Alongamento", "Natação"].map((x) => `<option value="${x}">`).join("")}</datalist>
      <div class="linha2">
        <div><label class="label" for="lv-data">Dia</label><input class="input" id="lv-data" type="date" value="${hojeIso()}"></div>
        <div><label class="label" for="lv-min">Minutos</label><input class="input" id="lv-min" inputmode="numeric" placeholder="30"></div>
      </div>
      <label class="label" for="lv-notas">Anotação</label>
      <input class="input" id="lv-notas" maxlength="200" placeholder="Opcional">
      <div class="dlg-acoes">
        <button class="btn" type="button" id="lv-cancelar">Cancelar</button>
        <button class="btn primary" type="submit">Salvar</button>
      </div>
    </form>`);
  setTimeout(() => $("#lv-nome", d).focus(), 50);
  $("#lv-cancelar", d).addEventListener("click", () => d.close());
  $("#f-livre", d).addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const row = { data: $("#lv-data", d).value || hojeIso(), treino_id: null, treino_nome: $("#lv-nome", d).value.trim(), cor: "#7fcfa9",
      duracao_min: parseInt($("#lv-min", d).value, 10) || 0, exercicios_feitos: 0, notas: $("#lv-notas", d).value.trim() };
    if (await tentar(() => salvar("feitos", row), "Atividade registrada!")) d.close();
  });
}

// ---------- botão + ----------
function menuMais(opcoes) {
  const d = janela(`<div class="dlg"><h2>Adicionar</h2><div class="menu-opcoes">${opcoes.map((o, i) =>
    `<button type="button" data-op="${i}"><span style="background:${o.cor}">${icon(o.ico)}</span>${o.txt}</button>`).join("")}</div></div>`);
  $$("[data-op]", d).forEach((b) => b.addEventListener("click", () => { d.close(); opcoes[b.dataset.op].fn(); }));
}
function fab() {
  const sug = treinoSugerido();
  const treino = sug ? { txt: `Começar ${sug.nome}`, ico: "play", cor: "#fff2c2", fn: () => comecarTreino(sug.id) }
    : { txt: "Montar treino", ico: "dumbbell", cor: "#fff2c2", fn: () => editarTreino(null) };
  if (pagina === "financas") return menuMais([
    { txt: "Gasto", ico: "down", cor: "#ffd9f0", fn: () => editarLanc(null, "saida") },
    { txt: "Entrada", ico: "up", cor: "#d9eafd", fn: () => editarLanc(null, "entrada") },
  ]);
  if (pagina === "clientes") return editarCob(null);
  if (pagina === "treino") return menuMais([
    treino,
    { txt: "Novo treino", ico: "plus", cor: "#ffd9f0", fn: () => editarTreino(null) },
    { txt: "Outra atividade", ico: "run", cor: "#def5e8", fn: treinoLivre },
  ]);
  menuMais([
    { txt: "Gasto", ico: "down", cor: "#ffd9f0", fn: () => editarLanc(null, "saida") },
    { txt: "Entrada", ico: "up", cor: "#d9eafd", fn: () => editarLanc(null, "entrada") },
    { txt: "Cobrança de cliente", ico: "users", cor: "#ebe5dc", fn: () => editarCob(null) },
    treino,
  ]);
}

// ---------- cliques (um só lugar pra tudo que é desenhado) ----------
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.matches("[data-pagar-conta]")) pagarConta(t.dataset.pagarConta, t.checked);
  else if (t.matches("[data-receber]")) receber(t.dataset.receber, t.checked);
});
document.addEventListener("click", (ev) => {
  const t = ev.target;
  if (t.closest("dialog")) return;
  if (t.closest(".check")) return;
  const el = (s) => t.closest(s);
  let x;
  if ((x = el("[data-ir]"))) return ir(x.dataset.ir);
  if ((x = el("[data-cobrar]"))) return cobrarWhats(x.dataset.cobrar);
  if ((x = el("[data-comecar]"))) return comecarTreino(x.dataset.comecar);
  if ((x = el("[data-apagar-feito]"))) {
    if (confirm("Apagar esse registro de treino?")) tentar(() => apagar("feitos", x.dataset.apagarFeito), "Registro apagado.");
    return;
  }
  if ((x = el("[data-mes]"))) { const [a, m] = partes(mesFin + "-01"); mesFin = isoDe(new Date(a, m - 1 + Number(x.dataset.mes), 1)).slice(0, 7); return render(); }
  if ((x = el("[data-filtro-cli]"))) { filtroCli = x.dataset.filtroCli; return render(); }
  if (el("[data-nova-cob]")) return editarCob(null);
  if (el("[data-novo-treino]")) return editarTreino(null);
  if (el("[data-treino-livre]")) return treinoLivre();
  if ((x = el("[data-editar-treino]"))) return editarTreino(D.treinos.find((y) => y.id === x.dataset.editarTreino));
  if ((x = el("[data-abrir-lanc]"))) return editarLanc(D.lanc.find((y) => y.id === x.dataset.abrirLanc));
  if ((x = el("[data-abrir-cob]"))) return editarCob(D.cob.find((y) => y.id === x.dataset.abrirCob));
});

// ---------- login e início ----------
function mostrarLogin() {
  $("#app").hidden = true;
  $("#login").hidden = false;
}
async function entrar() {
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#pg-inicio").innerHTML = `<p class="vazio">Carregando...</p>`;
  await carregarTudo();
  D.treinos.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  ir(location.hash.slice(1) || "inicio");
}

function olho() {
  const oculto = store.get("ctl_oculto") === "1";
  document.body.classList.toggle("oculto", oculto);
  const b = $("#olho");
  b.innerHTML = icon(oculto ? "eyeoff" : "eye");
  b.setAttribute("aria-label", oculto ? "Mostrar valores" : "Esconder valores");
  b.title = b.getAttribute("aria-label");
}

async function iniciar() {
  pintarIcones();
  const agora = new Date();
  $("#topo-data").textContent = `${SEMANA[agora.getDay()]}, ${agora.getDate()} de ${MESES[agora.getMonth()]}`;
  olho();
  $("#olho").addEventListener("click", () => { store.set("ctl_oculto", store.get("ctl_oculto") === "1" ? "0" : "1"); olho(); });
  $("#fab").addEventListener("click", fab);
  window.addEventListener("hashchange", () => { const p = location.hash.slice(1); if (p !== pagina && TITULOS[p]) ir(p); });

  $("#login-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const erro = $("#lg-erro");
    erro.hidden = true;
    const { error } = await sb.auth.signInWithPassword({ email: $("#lg-email").value.trim(), password: $("#lg-senha").value });
    if (error) { erro.textContent = "E-mail ou senha incorretos."; erro.hidden = false; return; }
    entrar();
  });

  if (!sb) {
    if (MODO_LOCAL) $("#aviso-local").hidden = false;
    return entrar();
  }
  sb.auth.onAuthStateChange((evento) => { if (evento === "SIGNED_OUT") mostrarLogin(); });
  const { data } = await sb.auth.getSession();
  if (data.session) entrar(); else mostrarLogin();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch((e) => console.warn(e));
}
iniciar();
