// =========================================================
// ARYA - script.js (versão completa) - PARTE 1
// =========================================================

// ===== Navegação e avisos =====
const titulos = {
  dashboard: "Dashboard",
  clientes: "Clientes",
  produtos: "Produtos",
  vendas: "Vendas",
  intelligence: "ARYA Intelligence"
};

const tituloEl = document.getElementById("viewTitle");
const toastEl = document.getElementById("toast");
let toastTimer = null;

function mostrarTela(nome) {
  if (!titulos[nome]) return;

  document.querySelectorAll(".view").forEach(function (v) {
    v.classList.toggle("active", v.id === "view-" + nome);
  });

  document.querySelectorAll("[data-view]").forEach(function (b) {
    b.classList.toggle("active", b.dataset.view === nome);
  });

  tituloEl.textContent = titulos[nome];
  window.scrollTo(0, 0);
}

function avisar(mensagem) {
  toastEl.textContent = mensagem;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toastEl.classList.remove("show");
  }, 2600);
}

document.querySelectorAll("[data-view]").forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela(botao.dataset.view);
  });
});

const btnTesteVendas = document.getElementById("btnTeste3");
if (btnTesteVendas) {
  btnTesteVendas.addEventListener("click", function () {
    avisar("Este botão será ligado ao banco de dados na próxima etapa.");
  });
}

// ===== Tela de login (visual e validação) =====
const authEl = document.getElementById("auth");
const formAuth = document.getElementById("formAuth");
const tabEntrar = document.getElementById("tabEntrar");
const tabCriar = document.getElementById("tabCriar");
const fieldEmpresa = document.getElementById("fieldEmpresa");
const fieldConfirma = document.getElementById("fieldConfirma");
const btnAuth = document.getElementById("btnAuth");
const authErro = document.getElementById("authErro");
const inEmpresa = document.getElementById("empresa");
const inEmail = document.getElementById("email");
const inSenha = document.getElementById("senha");
const inConfirma = document.getElementById("confirma");

let modoCadastro = false;

function definirModo(cadastro) {
  modoCadastro = cadastro;
  tabEntrar.classList.toggle("active", !cadastro);
  tabCriar.classList.toggle("active", cadastro);
  fieldEmpresa.hidden = !cadastro;
  fieldConfirma.hidden = !cadastro;
  btnAuth.textContent = cadastro ? "Criar conta" : "Entrar";
  inSenha.autocomplete = cadastro ? "new-password" : "current-password";
  limparErros();
}

function limparErros() {
  authErro.textContent = "";
  [inEmpresa, inEmail, inSenha, inConfirma].forEach(function (i) {
    i.classList.remove("invalid");
  });
}

function falha(campo, mensagem) {
  campo.classList.add("invalid");
  authErro.textContent = mensagem;
  campo.focus();
}

function emailValido(valor) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
}

tabEntrar.addEventListener("click", function () { definirModo(false); });
tabCriar.addEventListener("click", function () { definirModo(true); });

formAuth.addEventListener("submit", function (evento) {
  evento.preventDefault();
  limparErros();

  if (modoCadastro && inEmpresa.value.trim().length < 2) {
    return falha(inEmpresa, "Informe o nome da empresa.");
  }
  if (!emailValido(inEmail.value.trim())) {
    return falha(inEmail, "Digite um e-mail válido.");
  }
  if (inSenha.value.length < 8) {
    return falha(inSenha, "A senha precisa ter pelo menos 8 caracteres.");
  }
  if (modoCadastro && inSenha.value !== inConfirma.value) {
    return falha(inConfirma, "As senhas não são iguais.");
  }

  processarAuth();
});

document.getElementById("btnPrevia").addEventListener("click", function () {
  authEl.classList.add("hidden");
});

// ===== Configuração central do Supabase =====
const SUPABASE_URL = "https://olmnpqlnyymwveskzbph.supabase.co";
const SUPABASE_KEY = "sb_publishable_yFOBf0FXYMO6-7hXa_B1pA_bneB7DzS";

let sb = null;

async function iniciarSupabase() {
  if (sb) return sb;
  const modulo = await import("https://esm.sh/@supabase/supabase-js@2");
  sb = modulo.createClient(SUPABASE_URL, SUPABASE_KEY);
  return sb;
}

// ===== Teste de conexão =====
const notaEl = document.querySelector(".auth-note");

function mostrarStatus(texto, estado) {
  const cores = { ok: "#16a34a", erro: "#dc2626", info: "#71717a" };
  notaEl.textContent = texto;
  notaEl.style.color = cores[estado];
}

async function testarConexao() {
  mostrarStatus("Testando conexão com o Supabase...", "info");

  try {
    const cliente = await iniciarSupabase();

    // Sem login, o banco deve RECUSAR esta leitura (código 42501).
    // Essa recusa prova que a conexão e a chave funcionam
    // e que a segurança está ativa.
    const resposta = await cliente.from("plans").select("id").limit(1);
    console.log("Resposta do teste:", resposta);

    const erro = resposta.error;
    if (erro && erro.code === "42501") {
      mostrarStatus("Conectado ao Supabase, segurança ativa.", "ok");
    } else if (!erro) {
      mostrarStatus("Conectado ao Supabase.", "ok");
    } else {
      mostrarStatus("Erro (" + (erro.code || "sem código") + "): " + erro.message, "erro");
    }
  } catch (e) {
    console.error(e);
    mostrarStatus("Falha na conexão: " + e.message, "erro");
  }
}

testarConexao();

// ===== Cadastro (criar conta + empresa) =====
function processarAuth() {
  if (modoCadastro) {
    cadastrar(inEmpresa.value.trim(), inEmail.value.trim(), inSenha.value);
  } else {
    entrar(inEmail.value.trim(), inSenha.value);
  }
}

function traduzirErro(e) {
  const msg = e && e.message ? e.message : String(e);
  if (/already registered/i.test(msg)) return "Este e-mail já está cadastrado.";
  if (/invalid login/i.test(msg)) return "E-mail já existe com outra senha. Use a senha original.";
  if (/invalid/i.test(msg) && /email/i.test(msg)) return "E-mail inválido. Use um e-mail real.";
  if (/password/i.test(msg)) return "Senha recusada: " + msg;
  if (/rate limit/i.test(msg)) return "Muitas tentativas. Aguarde alguns minutos.";
  if (/já possui uma empresa/i.test(msg)) return "Este usuário já tem uma empresa.";
  return "Erro: " + msg;
}

async function cadastrar(empresa, email, senha) {
  btnAuth.disabled = true;
  btnAuth.textContent = "Criando conta...";
  authErro.textContent = "";

  try {
    const cliente = await iniciarSupabase();

    // 1) Cria o usuário (ou entra, se ele já foi criado em uma tentativa anterior)
    let resposta = await cliente.auth.signUp({ email: email, password: senha });
    if (resposta.error && /already registered/i.test(resposta.error.message)) {
      resposta = await cliente.auth.signInWithPassword({ email: email, password: senha });
    }
    if (resposta.error) throw resposta.error;
    if (!resposta.data || !resposta.data.session) {
      throw new Error("Sem sessão. Confira se o Confirm email está desligado no Supabase.");
    }

    // 2) Cria a empresa e o perfil de dono (função segura do banco)
    const empresaResp = await cliente.rpc("create_company_with_profile", {
      p_company_name: empresa,
      p_full_name: null
    });
    if (empresaResp.error) throw empresaResp.error;

    console.log("Empresa criada. ID:", empresaResp.data);
    const nome = await abrirApp();
    avisar("Conta e empresa criadas: " + nome);
  } catch (e) {
    console.error(e);
    authErro.textContent = traduzirErro(e);
  } finally {
    btnAuth.disabled = false;
    btnAuth.textContent = modoCadastro ? "Criar conta" : "Entrar";
  }
}

// ===== Login, sessão e sair =====
async function abrirApp() {
  const cliente = await iniciarSupabase();
  const usuario = await cliente.auth.getUser();
  if (usuario.error || !usuario.data.user) {
    throw new Error("Sessão inválida. Entre novamente.");
  }

  // Leitura real protegida pelo RLS: só retorna dados da sua empresa
  const perfil = await cliente
    .from("profiles")
    .select("role, companies(name)")
    .eq("id", usuario.data.user.id)
    .maybeSingle();
  if (perfil.error) throw perfil.error;
  if (!perfil.data) {
    throw new Error("Este usuário ainda não tem empresa. Use Criar conta com a mesma senha para concluir.");
  }

  const nomeEmpresa = perfil.data.companies ? perfil.data.companies.name : "Minha empresa";
  document.querySelector(".sidebar-foot").textContent = nomeEmpresa;
  adicionarBotaoSair();
  authEl.classList.add("hidden");
  return nomeEmpresa;
}

async function entrar(email, senha) {
  btnAuth.disabled = true;
  btnAuth.textContent = "Entrando...";
  authErro.textContent = "";

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.auth.signInWithPassword({ email: email, password: senha });
    if (resposta.error) throw resposta.error;

    const nome = await abrirApp();
    avisar("Login realizado: " + nome);
  } catch (e) {
    console.error(e);
    const msg = e && e.message ? e.message : "";
    authErro.textContent = /invalid login/i.test(msg)
      ? "E-mail ou senha incorretos."
      : traduzirErro(e);
  } finally {
    btnAuth.disabled = false;
    btnAuth.textContent = modoCadastro ? "Criar conta" : "Entrar";
  }
}

function adicionarBotaoSair() {
  if (document.getElementById("btnSair")) return;
  const botao = document.createElement("button");
  botao.id = "btnSair";
  botao.type = "button";
  botao.className = "btn";
  botao.textContent = "Sair";
  botao.addEventListener("click", sair);
  document.querySelector(".topbar").appendChild(botao);
}

async function sair() {
  try {
    const cliente = await iniciarSupabase();
    await cliente.auth.signOut();
  } catch (e) {
    console.error(e);
  }
  const botao = document.getElementById("btnSair");
  if (botao) botao.remove();
  document.querySelector(".sidebar-foot").textContent = "ARYA Management";
  inSenha.value = "";
  inConfirma.value = "";
  definirModo(false);
  mostrarTela("dashboard");
  limparDadosClientes();
  limparDadosProdutos();
  mostrarStatus("Sessão encerrada.", "info");
  authEl.classList.remove("hidden");
}

async function verificarSessao() {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.auth.getSession();
    if (resposta.data && resposta.data.session) {
      await abrirApp();
    }
  } catch (e) {
    console.error(e);
  }
}

verificarSessao();
// FIM DA PARTE 1

// ===== PARTE 2 =====
// ===== Clientes (banco real): listar, cadastrar, editar e excluir =====
const formCliente = document.getElementById("formCliente");
const listaClientesEl = document.getElementById("listaClientes");
const clBuscaEl = document.getElementById("clBusca");
const btnNovoCliente = document.getElementById("btnNovoCliente");
const btnSalvarCliente = document.getElementById("btnSalvarCliente");
const tituloFormCliente = document.getElementById("tituloFormCliente");
const clErroEl = document.getElementById("clErro");
const inClNome = document.getElementById("clNome");
const inClTelefone = document.getElementById("clTelefone");
const inClEmail = document.getElementById("clEmail");
const inClNotas = document.getElementById("clNotas");

let clientesCache = [];
let empresaCache = { usuario: null, empresa: null };
let clienteEditandoId = null;
let confirmandoId = null;

function criarBotao(texto, classe, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = classe;
  botao.textContent = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

function mostrarMensagemLista(texto) {
  listaClientesEl.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  listaClientesEl.appendChild(aviso);
}

function abrirFormulario(c) {
  clErroEl.textContent = "";
  clienteEditandoId = c ? c.id : null;
  inClNome.value = c ? c.name : "";
  inClTelefone.value = c && c.phone ? c.phone : "";
  inClEmail.value = c && c.email ? c.email : "";
  inClNotas.value = c && c.notes ? c.notes : "";
  tituloFormCliente.textContent = c ? "Editar cliente" : "Novo cliente";
  btnSalvarCliente.textContent = c ? "Salvar alterações" : "Salvar";
  formCliente.hidden = false;
  formCliente.scrollIntoView({ behavior: "smooth", block: "start" });
  inClNome.focus();
}

function fecharFormulario() {
  clienteEditandoId = null;
  formCliente.reset();
  clErroEl.textContent = "";
  tituloFormCliente.textContent = "Novo cliente";
  btnSalvarCliente.textContent = "Salvar";
  formCliente.hidden = true;
}

function desenharClientes() {
  const termo = clBuscaEl.value.trim().toLowerCase();
  const filtrados = clientesCache.filter(function (c) {
    return c.name.toLowerCase().includes(termo);
  });

  if (filtrados.length === 0) {
    mostrarMensagemLista(
      clientesCache.length === 0
        ? "Nenhum cliente cadastrado ainda."
        : "Nenhum cliente encontrado para essa pesquisa."
    );
    return;
  }

  listaClientesEl.innerHTML = "";

  filtrados.forEach(function (c) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = c.name;

    const contato = document.createElement("p");
    contato.className = "item-sub";
    const partes = [c.phone, c.email].filter(Boolean);
    contato.textContent = partes.length ? partes.join(" · ") : "Sem contato";

    info.appendChild(nome);
    info.appendChild(contato);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoId === c.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirCliente(c.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        desenharClientes();
      }));
    } else {
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        abrirFormulario(c);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoId = c.id;
        desenharClientes();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaClientesEl.appendChild(linha);
  });
}

async function carregarClientes() {
  mostrarMensagemLista("Carregando clientes...");

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      mostrarMensagemLista("Entre na sua conta para ver os clientes.");
      return;
    }

    const resposta = await cliente
      .from("customers")
      .select("id, name, phone, email, notes, created_at")
      .order("created_at", { ascending: false });
    if (resposta.error) throw resposta.error;

    clientesCache = resposta.data || [];
    confirmandoId = null;
    desenharClientes();
  } catch (e) {
    console.error(e);
    mostrarMensagemLista("Não foi possível carregar os clientes: " + (e.message || e));
  }
}

async function obterEmpresaId() {
  const cliente = await iniciarSupabase();
  const usuario = await cliente.auth.getUser();
  if (usuario.error || !usuario.data.user) {
    throw new Error("Sessão inválida. Entre novamente.");
  }

  const idUsuario = usuario.data.user.id;
  if (empresaCache.usuario === idUsuario && empresaCache.empresa) {
    return empresaCache.empresa;
  }

  const resposta = await cliente.rpc("current_company_id");
  if (resposta.error) throw resposta.error;
  if (!resposta.data) throw new Error("Este usuário não tem empresa.");

  empresaCache = { usuario: idUsuario, empresa: resposta.data };
  return resposta.data;
}

async function excluirCliente(id) {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.from("customers").delete().eq("id", id).select("id");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) {
      throw new Error("Sem permissão para excluir (só dono ou admin) ou cliente não encontrado.");
    }

    confirmandoId = null;
    avisar("Cliente excluído.");
    await carregarClientes();
  } catch (e) {
    console.error(e);
    confirmandoId = null;
    avisar("Não foi possível excluir: " + (e.message || e));
    desenharClientes();
  }
}

function limparDadosClientes() {
  clientesCache = [];
  confirmandoId = null;
  fecharFormulario();
  clBuscaEl.value = "";
  mostrarMensagemLista("Os clientes aparecerão aqui.");
}

formCliente.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  clErroEl.textContent = "";

  const nome = inClNome.value.trim();
  const telefone = inClTelefone.value.trim();
  const email = inClEmail.value.trim();
  const notas = inClNotas.value.trim();

  if (nome.length < 2) {
    clErroEl.textContent = "Informe o nome do cliente (mínimo 2 letras).";
    return;
  }
  if (email && !emailValido(email)) {
    clErroEl.textContent = "E-mail do cliente inválido.";
    return;
  }

  btnSalvarCliente.disabled = true;
  btnSalvarCliente.textContent = "Salvando...";

  try {
    const cliente = await iniciarSupabase();
    const dados = {
      name: nome,
      phone: telefone || null,
      email: email || null,
      notes: notas || null
    };

    const editando = Boolean(clienteEditandoId);
    let resposta;

    if (editando) {
      resposta = await cliente
        .from("customers")
        .update(dados)
        .eq("id", clienteEditandoId)
        .select()
        .single();
    } else {
      dados.company_id = await obterEmpresaId();
      resposta = await cliente
        .from("customers")
        .insert(dados)
        .select()
        .single();
    }
    if (resposta.error) throw resposta.error;

    fecharFormulario();
    avisar((editando ? "Cliente atualizado: " : "Cliente salvo: ") + resposta.data.name);
    await carregarClientes();
  } catch (e) {
    console.error(e);
    clErroEl.textContent = "Não foi possível salvar: " + (e.message || e);
  } finally {
    btnSalvarCliente.disabled = false;
    btnSalvarCliente.textContent = clienteEditandoId ? "Salvar alterações" : "Salvar";
  }
});

btnNovoCliente.addEventListener("click", function () {
  abrirFormulario(null);
});

document.getElementById("btnCancelarCliente").addEventListener("click", fecharFormulario);

clBuscaEl.addEventListener("input", desenharClientes);

document.querySelectorAll('[data-view="clientes"]').forEach(function (botao) {
  botao.addEventListener("click", carregarClientes);
});

// ===== Produtos: estrutura da tela =====
document.getElementById("view-produtos").innerHTML = `
  <article class="card wide">
    <div class="card-head">
      <h2>Produtos</h2>
      <div class="item-actions">
        <button class="btn btn-ghost" id="btnCategorias" type="button">Categorias</button>
        <button class="btn" id="btnNovoProduto" type="button">+ Novo produto</button>
      </div>
    </div>

    <div class="form-panel" id="painelCategorias" hidden>
      <h3>Categorias</h3>
      <div class="field-row">
        <div class="field">
          <label for="catNome">Nova categoria</label>
          <input id="catNome" type="text" placeholder="Ex.: Camisetas" />
        </div>
      </div>
      <p class="form-error" id="catErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnAdicionarCategoria" type="button">Adicionar</button>
        <button class="btn btn-ghost" id="btnFecharCategorias" type="button">Fechar</button>
      </div>
      <div id="listaCategorias" class="list">
        <div class="empty">Nenhuma categoria ainda.</div>
      </div>
    </div>

    <form class="form-panel" id="formProduto" hidden novalidate>
      <h3 id="tituloFormProduto">Novo produto</h3>
      <div class="field">
        <label for="prNome">Nome</label>
        <input id="prNome" type="text" placeholder="Ex.: Camiseta preta" />
      </div>
      <div class="field">
        <label for="prDescricao">Descrição</label>
        <input id="prDescricao" type="text" placeholder="Opcional" />
      </div>
      <div class="field">
        <label for="prCategoria">Categoria</label>
        <select id="prCategoria">
          <option value="">Sem categoria</option>
        </select>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="prCusto">Preço de custo (R$)</label>
          <input id="prCusto" type="text" inputmode="decimal" placeholder="0,00" />
        </div>
        <div class="field">
          <label for="prVenda">Preço de venda (R$)</label>
          <input id="prVenda" type="text" inputmode="decimal" placeholder="0,00" />
        </div>
      </div>
      <div class="field">
        <label for="prMinimo">Estoque mínimo (alerta)</label>
        <input id="prMinimo" type="text" inputmode="numeric" placeholder="0" />
      </div>
      <div class="field">
        <label>Foto do produto</label>
        <div class="item-actions" style="align-items:center; flex-wrap:wrap;">
          <img id="prFotoPreview" alt="Foto do produto" hidden
               style="width:72px; height:72px; object-fit:cover; border-radius:12px;" />
          <button class="btn btn-ghost btn-small" id="btnEscolherFoto" type="button">Escolher foto</button>
          <button class="btn btn-ghost btn-small" id="btnRemoverFoto" type="button" hidden>Remover foto</button>
        </div>
        <input id="prFoto" type="file" accept="image/*" hidden />
      </div>
      <p class="form-error" id="prErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnSalvarProduto" type="submit">Salvar</button>
        <button class="btn btn-ghost" id="btnCancelarProduto" type="button">Cancelar</button>
      </div>
    </form>

    <div class="form-panel" id="painelEstoque" hidden>
      <h3 id="estTitulo">Movimentar estoque</h3>
      <p class="item-sub" id="estSaldo"></p>

      <div class="form-actions" id="estTipos">
        <button class="btn btn-small" type="button" data-tipo="in">Entrada</button>
        <button class="btn btn-ghost btn-small" type="button" data-tipo="out">Saída</button>
        <button class="btn btn-ghost btn-small" type="button" data-tipo="adjustment">Ajuste</button>
      </div>
      <p class="item-sub" id="estDica"></p>

      <div class="field-row">
        <div class="field">
          <label for="estQtd" id="estQtdLabel">Quantidade</label>
          <input id="estQtd" type="text" inputmode="numeric" placeholder="0" />
        </div>
        <div class="field">
          <label for="estMotivo">Motivo (opcional)</label>
          <input id="estMotivo" type="text" placeholder="Ex.: Chegou mercadoria" />
        </div>
      </div>
      <p class="form-error" id="estErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnConfirmarEstoque" type="button">Confirmar</button>
        <button class="btn btn-ghost" id="btnFecharEstoque" type="button">Fechar</button>
      </div>

      <h3>Últimas movimentações</h3>
      <div id="estHistorico" class="list">
        <div class="empty">Nenhuma movimentação ainda.</div>
      </div>
    </div>

    <div class="search-row">
      <input id="prBusca" type="search" placeholder="Pesquisar por nome..." />
    </div>

    <div id="listaProdutos" class="list">
      <div class="empty">Os produtos aparecerão aqui.</div>
    </div>
  </article>
`;
// FIM DA PARTE 2

// ===== PARTE 3 =====
// ===== Produtos (banco real): listar, cadastrar, editar e excluir =====
const formProduto = document.getElementById("formProduto");
const listaProdutosEl = document.getElementById("listaProdutos");
const prBuscaEl = document.getElementById("prBusca");
const btnNovoProduto = document.getElementById("btnNovoProduto");
const btnSalvarProduto = document.getElementById("btnSalvarProduto");
const tituloFormProduto = document.getElementById("tituloFormProduto");
const prErroEl = document.getElementById("prErro");
const inPrNome = document.getElementById("prNome");
const inPrDescricao = document.getElementById("prDescricao");
const inPrCusto = document.getElementById("prCusto");
const inPrVenda = document.getElementById("prVenda");
const inPrMinimo = document.getElementById("prMinimo");

let produtosCache = [];
let produtoEditandoId = null;
let confirmandoProdutoId = null;

// Aceita "59,90", "59.90" e "1.234,50". Retorna NaN se for inválido.
function lerNumero(texto) {
  let t = String(texto).trim().replace(/\s/g, "").replace(/^R\$/i, "");
  if (t === "") return 0;
  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  return Math.round(Number(t) * 100) / 100;
}

function moeda(valor) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function numeroParaCampo(valor) {
  return Number(valor).toFixed(2).replace(".", ",");
}

function mostrarMensagemProdutos(texto) {
  listaProdutosEl.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  listaProdutosEl.appendChild(aviso);
}

function abrirFormProduto(p) {
  prErroEl.textContent = "";
  produtoEditandoId = p ? p.id : null;
  inPrNome.value = p ? p.name : "";
  inPrDescricao.value = p && p.description ? p.description : "";
  preencherSelectCategorias(p && p.category_id ? p.category_id : "");
  inPrCusto.value = p ? numeroParaCampo(p.cost_price) : "";
  inPrVenda.value = p ? numeroParaCampo(p.sale_price) : "";
  inPrMinimo.value = p ? String(p.min_stock) : "";
  prepararFotoForm(p && p.image_url ? p.image_url : null);
  tituloFormProduto.textContent = p ? "Editar produto" : "Novo produto";
  btnSalvarProduto.textContent = p ? "Salvar alterações" : "Salvar";
  formProduto.hidden = false;
  formProduto.scrollIntoView({ behavior: "smooth", block: "start" });
  inPrNome.focus();
}

function fecharFormProduto() {
  produtoEditandoId = null;
  formProduto.reset();
  prepararFotoForm(null);
  prErroEl.textContent = "";
  tituloFormProduto.textContent = "Novo produto";
  btnSalvarProduto.textContent = "Salvar";
  formProduto.hidden = true;
}

function desenharProdutos() {
  const termo = prBuscaEl.value.trim().toLowerCase();
  const filtrados = produtosCache.filter(function (p) {
    return p.name.toLowerCase().includes(termo);
  });

  if (filtrados.length === 0) {
    mostrarMensagemProdutos(
      produtosCache.length === 0
        ? "Nenhum produto cadastrado ainda."
        : "Nenhum produto encontrado para essa pesquisa."
    );
    return;
  }

  listaProdutosEl.innerHTML = "";

  filtrados.forEach(function (p) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = p.name;

    const detalhes = document.createElement("p");
    detalhes.className = "item-sub";
    let texto =
      nomeCategoria(p.category_id) +
      " · Venda " + moeda(p.sale_price) +
      " · Custo " + moeda(p.cost_price) +
      " · Estoque " + p.stock_quantity;
    if (p.min_stock > 0 && p.stock_quantity <= p.min_stock) {
      texto += " · ⚠ Estoque baixo";
    }
    detalhes.textContent = texto;

    info.appendChild(nome);
    info.appendChild(detalhes);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoProdutoId === p.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirProduto(p.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        desenharProdutos();
      }));
    } else {
      acoes.appendChild(criarBotao("Estoque", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        abrirEstoque(p);
      }));
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        fecharEstoque();
        fecharCategorias();
        abrirFormProduto(p);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = p.id;
        desenharProdutos();
      }));
    }

    const bloco = document.createElement("div");
    bloco.style.display = "flex";
    bloco.style.alignItems = "center";
    bloco.style.gap = "12px";
    bloco.appendChild(criarMiniatura(p));
    bloco.appendChild(info);

    linha.appendChild(bloco);
    linha.appendChild(acoes);
    listaProdutosEl.appendChild(linha);
  });
}

async function carregarProdutos() {
  mostrarMensagemProdutos("Carregando produtos...");

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      mostrarMensagemProdutos("Entre na sua conta para ver os produtos.");
      return;
    }

    const resposta = await cliente
      .from("products")
      .select("id, name, description, category_id, image_url, cost_price, sale_price, stock_quantity, min_stock, created_at")
      .order("created_at", { ascending: false });
    if (resposta.error) throw resposta.error;

    produtosCache = resposta.data || [];
    confirmandoProdutoId = null;
    desenharProdutos();
  } catch (e) {
    console.error(e);
    mostrarMensagemProdutos("Não foi possível carregar os produtos: " + (e.message || e));
  }
}

async function excluirProduto(id) {
  const produto = produtosCache.find(function (x) { return x.id === id; });
  const fotoAntiga = produto ? produto.image_url : null;
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.from("products").delete().eq("id", id).select("id");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) {
      throw new Error("Sem permissão para excluir (só dono ou admin) ou produto não encontrado.");
    }

    confirmandoProdutoId = null;
    if (fotoAntiga) await apagarFotoPorUrl(fotoAntiga);
    avisar("Produto excluído.");
    await carregarProdutos();
  } catch (e) {
    console.error(e);
    confirmandoProdutoId = null;
    if (e && e.code === "23503") {
      avisar("Este produto tem histórico de estoque e não pode ser excluído.");
      desenharProdutos();
      return;
    }
    avisar("Não foi possível excluir: " + (e.message || e));
    desenharProdutos();
  }
}

formProduto.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  prErroEl.textContent = "";

  const nome = inPrNome.value.trim();
  const descricao = inPrDescricao.value.trim();
  const custo = lerNumero(inPrCusto.value);
  const venda = lerNumero(inPrVenda.value);
  const textoMinimo = inPrMinimo.value.trim();

  if (nome.length < 2) {
    prErroEl.textContent = "Informe o nome do produto (mínimo 2 letras).";
    return;
  }
  if (!inPrVenda.value.trim()) {
    prErroEl.textContent = "Informe o preço de venda.";
    return;
  }
  if (Number.isNaN(venda) || Number.isNaN(custo)) {
    prErroEl.textContent = "Preço inválido. Use números, como 59,90.";
    return;
  }
  if (textoMinimo && !/^\d+$/.test(textoMinimo)) {
    prErroEl.textContent = "Estoque mínimo deve ser um número inteiro.";
    return;
  }
  const minimo = textoMinimo ? Number(textoMinimo) : 0;

  btnSalvarProduto.disabled = true;
  btnSalvarProduto.textContent = "Salvando...";

  const produtoAtual = produtosCache.find(function (x) { return x.id === produtoEditandoId; });
  const fotoAntiga = produtoAtual ? produtoAtual.image_url : null;
  let caminhoEnviado = null;

  try {
    const cliente = await iniciarSupabase();
    const dados = {
      name: nome,
      description: descricao || null,
      category_id: document.getElementById("prCategoria").value || null,
      cost_price: custo,
      sale_price: venda,
      min_stock: minimo
    };

    if (fotoNova) {
      btnSalvarProduto.textContent = "Enviando foto...";
      const envio = await enviarFoto(fotoNova, await obterEmpresaId());
      caminhoEnviado = envio.caminho;
      dados.image_url = envio.url;
      btnSalvarProduto.textContent = "Salvando...";
    } else if (fotoRemover) {
      dados.image_url = null;
    }

    const editando = Boolean(produtoEditandoId);
    let resposta;

    if (editando) {
      resposta = await cliente
        .from("products")
        .update(dados)
        .eq("id", produtoEditandoId)
        .select()
        .single();
    } else {
      dados.company_id = await obterEmpresaId();
      resposta = await cliente
        .from("products")
        .insert(dados)
        .select()
        .single();
    }
    if (resposta.error) throw resposta.error;

    if (fotoAntiga && (fotoNova || fotoRemover)) {
      await apagarFotoPorUrl(fotoAntiga);
    }

    fecharFormProduto();
    avisar((editando ? "Produto atualizado: " : "Produto salvo: ") + resposta.data.name);
    await carregarProdutos();
  } catch (e) {
    console.error(e);
    if (caminhoEnviado) await apagarFotoPorCaminho(caminhoEnviado);
    prErroEl.textContent = "Não foi possível salvar: " + (e.message || e);
  } finally {
    btnSalvarProduto.disabled = false;
    btnSalvarProduto.textContent = produtoEditandoId ? "Salvar alterações" : "Salvar";
  }
});

btnNovoProduto.addEventListener("click", function () {
  abrirFormProduto(null);
});
document.getElementById("btnCancelarProduto").addEventListener("click", fecharFormProduto);
prBuscaEl.addEventListener("input", desenharProdutos);

document.querySelectorAll('[data-view="produtos"]').forEach(function (botao) {
  botao.addEventListener("click", async function () {
    await carregarCategorias();
    await carregarProdutos();
  });
});

// ===== Estoque (banco real): entrada, saída, ajuste e histórico =====
// O saldo só muda pela função segura do banco "adjust_stock".
const painelEstoque = document.getElementById("painelEstoque");
const estTituloEl = document.getElementById("estTitulo");
const estSaldoEl = document.getElementById("estSaldo");
const estDicaEl = document.getElementById("estDica");
const estQtdLabelEl = document.getElementById("estQtdLabel");
const inEstQtd = document.getElementById("estQtd");
const inEstMotivo = document.getElementById("estMotivo");
const estErroEl = document.getElementById("estErro");
const btnConfirmarEstoque = document.getElementById("btnConfirmarEstoque");
const estHistoricoEl = document.getElementById("estHistorico");

const nomesTipo = { in: "Entrada", out: "Saída", adjustment: "Ajuste" };
const dicasTipo = {
  in: "Entrada: soma ao estoque (ex.: chegou mercadoria).",
  out: "Saída: tira do estoque (ex.: perda, defeito, uso interno).",
  adjustment: "Ajuste: informe quantas unidades você contou. O sistema calcula a diferença."
};

let estoqueProdutoId = null;
let estoqueTipo = "in";

function definirTipoEstoque(tipo) {
  estoqueTipo = tipo;
  document.querySelectorAll("#estTipos [data-tipo]").forEach(function (b) {
    b.className = b.dataset.tipo === tipo ? "btn btn-small" : "btn btn-ghost btn-small";
  });
  estDicaEl.textContent = dicasTipo[tipo];
  estQtdLabelEl.textContent = tipo === "adjustment" ? "Quantidade contada" : "Quantidade";
  estErroEl.textContent = "";
}

function atualizarCabecalhoEstoque() {
  const p = produtosCache.find(function (x) { return x.id === estoqueProdutoId; });
  if (!p) return;
  estTituloEl.textContent = "Estoque: " + p.name;
  estSaldoEl.textContent = "Saldo atual: " + p.stock_quantity + " unidade(s)";
}

function abrirEstoque(p) {
  fecharFormProduto();
  fecharCategorias();
  estoqueProdutoId = p.id;
  inEstQtd.value = "";
  inEstMotivo.value = "";
  definirTipoEstoque("in");
  atualizarCabecalhoEstoque();
  painelEstoque.hidden = false;
  painelEstoque.scrollIntoView({ behavior: "smooth", block: "start" });
  carregarHistoricoEstoque();
}

function fecharEstoque() {
  estoqueProdutoId = null;
  inEstQtd.value = "";
  inEstMotivo.value = "";
  estErroEl.textContent = "";
  painelEstoque.hidden = true;
}

function mostrarMensagemHistorico(texto) {
  estHistoricoEl.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  estHistoricoEl.appendChild(aviso);
}

async function carregarHistoricoEstoque() {
  if (!estoqueProdutoId) return;
  mostrarMensagemHistorico("Carregando histórico...");

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente
      .from("stock_movements")
      .select("id, type, quantity, reason, created_at")
      .eq("product_id", estoqueProdutoId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (resposta.error) throw resposta.error;

    const lista = resposta.data || [];
    if (lista.length === 0) {
      mostrarMensagemHistorico("Nenhuma movimentação ainda.");
      return;
    }

    estHistoricoEl.innerHTML = "";
    lista.forEach(function (m) {
      const linha = document.createElement("div");
      linha.className = "list-item";

      const info = document.createElement("div");
      const titulo = document.createElement("p");
      titulo.className = "item-title";
      const sinal = m.quantity > 0 ? "+" : "";
      titulo.textContent = (nomesTipo[m.type] || m.type) + " · " + sinal + m.quantity;

      const sub = document.createElement("p");
      sub.className = "item-sub";
      const data = new Date(m.created_at).toLocaleString("pt-BR");
      sub.textContent = m.reason ? data + " · " + m.reason : data;

      info.appendChild(titulo);
      info.appendChild(sub);
      linha.appendChild(info);
      estHistoricoEl.appendChild(linha);
    });
  } catch (e) {
    console.error(e);
    mostrarMensagemHistorico("Não foi possível carregar o histórico: " + (e.message || e));
  }
}

async function confirmarEstoque() {
  estErroEl.textContent = "";
  const texto = inEstQtd.value.trim();

  if (!/^\d+$/.test(texto)) {
    estErroEl.textContent = "Digite a quantidade só com números inteiros (ex.: 5).";
    return;
  }
  const quantidade = Number(texto);
  if (estoqueTipo !== "adjustment" && quantidade === 0) {
    estErroEl.textContent = "A quantidade precisa ser maior que zero.";
    return;
  }

  btnConfirmarEstoque.disabled = true;
  btnConfirmarEstoque.textContent = "Salvando...";

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.rpc("adjust_stock", {
      p_product_id: estoqueProdutoId,
      p_type: estoqueTipo,
      p_quantity: quantidade,
      p_reason: inEstMotivo.value.trim() || null
    });
    if (resposta.error) throw resposta.error;

    avisar(nomesTipo[estoqueTipo] + " registrada. Novo saldo: " + resposta.data);
    inEstQtd.value = "";
    inEstMotivo.value = "";
    await carregarProdutos();
    atualizarCabecalhoEstoque();
    await carregarHistoricoEstoque();
  } catch (e) {
    console.error(e);
    estErroEl.textContent = e && e.message ? e.message : String(e);
  } finally {
    btnConfirmarEstoque.disabled = false;
    btnConfirmarEstoque.textContent = "Confirmar";
  }
}

function limparDadosProdutos() {
  produtosCache = [];
  confirmandoProdutoId = null;
  categoriasCache = [];
  confirmandoCategoriaId = null;
  fecharCategorias();
  fecharEstoque();
  fecharFormProduto();
  prBuscaEl.value = "";
  mostrarMensagemProdutos("Os produtos aparecerão aqui.");
}

document.querySelectorAll("#estTipos [data-tipo]").forEach(function (botao) {
  botao.addEventListener("click", function () {
    definirTipoEstoque(botao.dataset.tipo);
  });
});
btnConfirmarEstoque.addEventListener("click", confirmarEstoque);
document.getElementById("btnFecharEstoque").addEventListener("click", fecharEstoque);
btnNovoProduto.addEventListener("click", fecharEstoque);
// FIM DA PARTE 3

// ===== PARTE 4 =====
// ===== Categorias (banco real): listar, criar, excluir e usar no produto =====
const painelCategorias = document.getElementById("painelCategorias");
const inCatNome = document.getElementById("catNome");
const catErroEl = document.getElementById("catErro");
const listaCategoriasEl = document.getElementById("listaCategorias");
const btnAdicionarCategoria = document.getElementById("btnAdicionarCategoria");
const selPrCategoria = document.getElementById("prCategoria");

let categoriasCache = [];
let confirmandoCategoriaId = null;

function nomeCategoria(id) {
  if (!id) return "Sem categoria";
  const c = categoriasCache.find(function (x) { return x.id === id; });
  return c ? c.name : "Sem categoria";
}

function preencherSelectCategorias(selecionada) {
  selPrCategoria.innerHTML = "";
  const vazio = document.createElement("option");
  vazio.value = "";
  vazio.textContent = "Sem categoria";
  selPrCategoria.appendChild(vazio);

  categoriasCache.forEach(function (c) {
    const opcao = document.createElement("option");
    opcao.value = c.id;
    opcao.textContent = c.name;
    selPrCategoria.appendChild(opcao);
  });
  selPrCategoria.value = selecionada || "";
}

function mostrarMensagemCategorias(texto) {
  listaCategoriasEl.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  listaCategoriasEl.appendChild(aviso);
}

function desenharCategorias() {
  if (categoriasCache.length === 0) {
    mostrarMensagemCategorias("Nenhuma categoria ainda.");
    return;
  }

  listaCategoriasEl.innerHTML = "";
  categoriasCache.forEach(function (c) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = c.name;
    const qtd = produtosCache.filter(function (p) { return p.category_id === c.id; }).length;
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = qtd + " produto(s)";
    info.appendChild(nome);
    info.appendChild(sub);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    if (confirmandoCategoriaId === c.id) {
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirCategoria(c.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoCategoriaId = null;
        desenharCategorias();
      }));
    } else {
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoCategoriaId = c.id;
        desenharCategorias();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaCategoriasEl.appendChild(linha);
  });
}

async function carregarCategorias() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const resposta = await cliente
      .from("categories")
      .select("id, name")
      .order("name", { ascending: true });
    if (resposta.error) throw resposta.error;

    categoriasCache = resposta.data || [];
    confirmandoCategoriaId = null;
    preencherSelectCategorias(selPrCategoria.value);
    desenharCategorias();
  } catch (e) {
    console.error(e);
    mostrarMensagemCategorias("Não foi possível carregar as categorias: " + (e.message || e));
  }
}

async function adicionarCategoria() {
  catErroEl.textContent = "";
  const nome = inCatNome.value.trim();
  if (nome.length < 1) {
    catErroEl.textContent = "Digite o nome da categoria.";
    return;
  }
  const repetida = categoriasCache.some(function (c) {
    return c.name.toLowerCase() === nome.toLowerCase();
  });
  if (repetida) {
    catErroEl.textContent = "Já existe uma categoria com esse nome.";
    return;
  }

  btnAdicionarCategoria.disabled = true;
  btnAdicionarCategoria.textContent = "Salvando...";

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente
      .from("categories")
      .insert({ name: nome, company_id: await obterEmpresaId() })
      .select("id, name")
      .single();
    if (resposta.error) throw resposta.error;

    inCatNome.value = "";
    avisar("Categoria criada: " + resposta.data.name);
    await carregarCategorias();
  } catch (e) {
    console.error(e);
    catErroEl.textContent = e && e.code === "23505"
      ? "Já existe uma categoria com esse nome."
      : "Não foi possível salvar: " + (e.message || e);
  } finally {
    btnAdicionarCategoria.disabled = false;
    btnAdicionarCategoria.textContent = "Adicionar";
  }
}

async function excluirCategoria(id) {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.from("categories").delete().eq("id", id).select("id");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) {
      throw new Error("Sem permissão para excluir (só dono ou admin) ou categoria não encontrada.");
    }

    avisar("Categoria excluída.");
    await carregarCategorias();
    await carregarProdutos();
  } catch (e) {
    console.error(e);
    confirmandoCategoriaId = null;
    avisar(e && e.code === "23503"
      ? "Essa categoria está sendo usada por produtos. Troque a categoria deles antes."
      : "Não foi possível excluir: " + (e.message || e));
    desenharCategorias();
  }
}

function abrirCategorias() {
  fecharFormProduto();
  fecharEstoque();
  catErroEl.textContent = "";
  painelCategorias.hidden = false;
  desenharCategorias();
  painelCategorias.scrollIntoView({ behavior: "smooth", block: "start" });
  inCatNome.focus();
}

function fecharCategorias() {
  inCatNome.value = "";
  catErroEl.textContent = "";
  confirmandoCategoriaId = null;
  painelCategorias.hidden = true;
}

document.getElementById("btnCategorias").addEventListener("click", abrirCategorias);
document.getElementById("btnFecharCategorias").addEventListener("click", fecharCategorias);
btnAdicionarCategoria.addEventListener("click", adicionarCategoria);
inCatNome.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter") {
    evento.preventDefault();
    adicionarCategoria();
  }
});
btnNovoProduto.addEventListener("click", fecharCategorias);

// ===== Foto do produto (Supabase Storage, bucket "product-images") =====
// Cada empresa só pode salvar fotos dentro da própria pasta: <id da empresa>/arquivo.jpg
const BUCKET_FOTOS = "product-images";
const inPrFoto = document.getElementById("prFoto");
const prFotoPreview = document.getElementById("prFotoPreview");
const btnEscolherFoto = document.getElementById("btnEscolherFoto");
const btnRemoverFoto = document.getElementById("btnRemoverFoto");

let fotoNova = null;      // foto escolhida agora (ainda não enviada)
let fotoRemover = false;  // marcou "Remover foto"
let fotoPreviewUrl = null;

function prepararFotoForm(urlAtual) {
  fotoNova = null;
  fotoRemover = false;
  if (fotoPreviewUrl) {
    URL.revokeObjectURL(fotoPreviewUrl);
    fotoPreviewUrl = null;
  }
  inPrFoto.value = "";
  mostrarPreviewFoto(urlAtual);
}

function mostrarPreviewFoto(url) {
  if (url) {
    prFotoPreview.src = url;
    prFotoPreview.hidden = false;
    btnRemoverFoto.hidden = false;
    btnEscolherFoto.textContent = "Trocar foto";
  } else {
    prFotoPreview.removeAttribute("src");
    prFotoPreview.hidden = true;
    btnRemoverFoto.hidden = true;
    btnEscolherFoto.textContent = "Escolher foto";
  }
}

// Diminui a foto (máx. 1200px) e salva como JPG para carregar rápido no app
function reduzirImagem(arquivo) {
  return new Promise(function (resolve) {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = function () {
      const maximo = 1200;
      const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
      const largura = Math.round(img.naturalWidth * escala);
      const altura = Math.round(img.naturalHeight * escala);
      const canvas = document.createElement("canvas");
      canvas.width = largura;
      canvas.height = altura;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, largura, altura);
      ctx.drawImage(img, 0, 0, largura, altura);
      URL.revokeObjectURL(url);
      canvas.toBlob(function (blob) {
        resolve(blob || arquivo);
      }, "image/jpeg", 0.85);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      resolve(arquivo);
    };
    img.src = url;
  });
}

async function enviarFoto(blob, empresaId) {
  const cliente = await iniciarSupabase();
  const tipo = blob.type || "image/jpeg";
  const extensao = tipo === "image/png" ? "png" : tipo === "image/webp" ? "webp" : "jpg";
  const caminho = empresaId + "/" + Date.now() + "-" +
    Math.random().toString(36).slice(2, 8) + "." + extensao;

  const resposta = await cliente.storage
    .from(BUCKET_FOTOS)
    .upload(caminho, blob, { contentType: tipo, upsert: false });
  if (resposta.error) throw resposta.error;

  const publica = cliente.storage.from(BUCKET_FOTOS).getPublicUrl(caminho);
  return { caminho: caminho, url: publica.data.publicUrl };
}

async function apagarFotoPorCaminho(caminho) {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.storage.from(BUCKET_FOTOS).remove([caminho]);
    if (resposta.error) console.warn("Não apagou a foto antiga:", resposta.error);
  } catch (e) {
    console.warn("Não apagou a foto antiga:", e);
  }
}

async function apagarFotoPorUrl(url) {
  const marcador = "/" + BUCKET_FOTOS + "/";
  const posicao = url.indexOf(marcador);
  if (posicao === -1) return;
  const caminho = decodeURIComponent(url.slice(posicao + marcador.length).split("?")[0]);
  await apagarFotoPorCaminho(caminho);
}

function criarMiniatura(p) {
  const caixa = document.createElement("div");
  caixa.style.width = "48px";
  caixa.style.height = "48px";
  caixa.style.flex = "0 0 48px";
  caixa.style.borderRadius = "10px";
  caixa.style.overflow = "hidden";
  caixa.style.display = "flex";
  caixa.style.alignItems = "center";
  caixa.style.justifyContent = "center";
  caixa.style.background = "#f4f4f5";
  caixa.style.border = "1px solid #e4e4e7";
  caixa.style.fontWeight = "600";

  if (p.image_url) {
    const img = document.createElement("img");
    img.src = p.image_url;
    img.alt = p.name;
    img.loading = "lazy";
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    caixa.appendChild(img);
  } else {
    caixa.textContent = p.name.trim().charAt(0).toUpperCase();
  }
  return caixa;
}

btnEscolherFoto.addEventListener("click", function () {
  inPrFoto.click();
});

inPrFoto.addEventListener("change", async function () {
  prErroEl.textContent = "";
  const arquivo = inPrFoto.files && inPrFoto.files[0];
  if (!arquivo) return;

  if (!/^image\//.test(arquivo.type)) {
    prErroEl.textContent = "Escolha um arquivo de imagem (JPG, PNG ou WEBP).";
    inPrFoto.value = "";
    return;
  }

  btnEscolherFoto.disabled = true;
  btnEscolherFoto.textContent = "Preparando...";
  const reduzida = await reduzirImagem(arquivo);
  btnEscolherFoto.disabled = false;

  if (reduzida.size > 5 * 1024 * 1024) {
    prErroEl.textContent = "Foto muito grande. Use uma imagem de até 5 MB.";
    inPrFoto.value = "";
    mostrarPreviewFoto(prFotoPreview.hidden ? null : prFotoPreview.src);
    return;
  }

  fotoNova = reduzida;
  fotoRemover = false;
  if (fotoPreviewUrl) URL.revokeObjectURL(fotoPreviewUrl);
  fotoPreviewUrl = URL.createObjectURL(reduzida);
  mostrarPreviewFoto(fotoPreviewUrl);
});

btnRemoverFoto.addEventListener("click", function () {
  fotoNova = null;
  fotoRemover = true;
  inPrFoto.value = "";
  mostrarPreviewFoto(null);
});
// FIM DA PARTE 4

// ===== PARTE 5: Filtro por categoria e estoque baixo =====
// Esta versão de desenharProdutos substitui a anterior (o navegador usa a última).
const filtroBarra = document.createElement("div");
filtroBarra.style.cssText = "display:flex; align-items:flex-end; gap:16px; flex-wrap:wrap; margin-bottom:8px;";
filtroBarra.innerHTML = `
  <div class="field" style="min-width:200px; margin-bottom:0;">
    <label for="prFiltroCategoria">Categoria</label>
    <select id="prFiltroCategoria"><option value="">Todas</option></select>
  </div>
  <label for="prFiltroBaixo" style="display:flex; align-items:center; gap:8px; padding:11px 0; font-size:14px; font-weight:500; cursor:pointer;">
    <input id="prFiltroBaixo" type="checkbox" style="width:18px; height:18px; accent-color:#0a0a0a;" />
    Só estoque baixo
  </label>
`;
prBuscaEl.parentElement.after(filtroBarra);

const selFiltroCategoria = document.getElementById("prFiltroCategoria");
const chkFiltroBaixo = document.getElementById("prFiltroBaixo");

function atualizarOpcoesFiltro() {
  const atual = selFiltroCategoria.value;
  selFiltroCategoria.innerHTML = "";

  const todas = document.createElement("option");
  todas.value = "";
  todas.textContent = "Todas";
  selFiltroCategoria.appendChild(todas);

  const sem = document.createElement("option");
  sem.value = "__sem__";
  sem.textContent = "Sem categoria";
  selFiltroCategoria.appendChild(sem);

  categoriasCache.forEach(function (c) {
    const opcao = document.createElement("option");
    opcao.value = c.id;
    opcao.textContent = c.name;
    selFiltroCategoria.appendChild(opcao);
  });

  const existe = Array.from(selFiltroCategoria.options).some(function (o) {
    return o.value === atual;
  });
  selFiltroCategoria.value = existe ? atual : "";
}

function estaComEstoqueBaixo(p) {
  return p.min_stock > 0 && p.stock_quantity <= p.min_stock;
}

function desenharProdutos() {
  atualizarOpcoesFiltro();

  const termo = prBuscaEl.value.trim().toLowerCase();
  const categoria = selFiltroCategoria.value;
  const soBaixo = chkFiltroBaixo.checked;

  const filtrados = produtosCache.filter(function (p) {
    if (!p.name.toLowerCase().includes(termo)) return false;
    if (categoria === "__sem__" && p.category_id) return false;
    if (categoria && categoria !== "__sem__" && p.category_id !== categoria) return false;
    if (soBaixo && !estaComEstoqueBaixo(p)) return false;
    return true;
  });

  if (filtrados.length === 0) {
    mostrarMensagemProdutos(
      produtosCache.length === 0
        ? "Nenhum produto cadastrado ainda."
        : "Nenhum produto encontrado com esses filtros."
    );
    return;
  }

  listaProdutosEl.innerHTML = "";

  filtrados.forEach(function (p) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = p.name;

    const detalhes = document.createElement("p");
    detalhes.className = "item-sub";
    let texto =
      nomeCategoria(p.category_id) +
      " · Venda " + moeda(p.sale_price) +
      " · Custo " + moeda(p.cost_price) +
      " · Estoque " + p.stock_quantity;
    if (estaComEstoqueBaixo(p)) {
      texto += " · ⚠ Estoque baixo";
    }
    detalhes.textContent = texto;

    info.appendChild(nome);
    info.appendChild(detalhes);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoProdutoId === p.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirProduto(p.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        desenharProdutos();
      }));
    } else {
      acoes.appendChild(criarBotao("Estoque", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        abrirEstoque(p);
      }));
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        fecharEstoque();
        fecharCategorias();
        abrirFormProduto(p);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = p.id;
        desenharProdutos();
      }));
    }

    const bloco = document.createElement("div");
    bloco.style.display = "flex";
    bloco.style.alignItems = "center";
    bloco.style.gap = "12px";
    bloco.appendChild(criarMiniatura(p));
    bloco.appendChild(info);

    linha.appendChild(bloco);
    linha.appendChild(acoes);
    listaProdutosEl.appendChild(linha);
  });
}

selFiltroCategoria.addEventListener("change", desenharProdutos);
chkFiltroBaixo.addEventListener("change", desenharProdutos);
// FIM DA PARTE 5

// ===== PARTE 6: Vendas (banco real) =====
// Criar venda usa a função segura "create_sale" e cancelar usa "cancel_sale".
document.getElementById("view-vendas").innerHTML = `
  <article class="card wide">
    <div class="card-head">
      <h2>Vendas</h2>
      <button class="btn" id="btnNovaVenda" type="button">+ Nova venda</button>
    </div>

    <div class="form-panel" id="painelVenda" hidden>
      <h3>Nova venda</h3>
      <div class="field">
        <label for="vdCliente">Cliente (opcional)</label>
        <select id="vdCliente"><option value="">Sem cliente</option></select>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="vdProduto">Produto</label>
          <select id="vdProduto"><option value="">Escolha um produto</option></select>
        </div>
        <div class="field">
          <label for="vdQtd">Quantidade</label>
          <input id="vdQtd" type="text" inputmode="numeric" placeholder="1" />
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost btn-small" id="btnAdicionarItem" type="button">+ Adicionar ao carrinho</button>
      </div>
      <div id="vdCarrinho" class="list">
        <div class="empty">Nenhum produto adicionado.</div>
      </div>
      <div class="field-row" style="margin-top:14px;">
        <div class="field">
          <label for="vdPagamento">Forma de pagamento</label>
          <select id="vdPagamento">
            <option value="pix">Pix</option>
            <option value="dinheiro">Dinheiro</option>
            <option value="cartao_credito">Cartão de crédito</option>
            <option value="cartao_debito">Cartão de débito</option>
            <option value="outro">Outro</option>
          </select>
        </div>
        <div class="field">
          <label for="vdDesconto">Desconto (R$)</label>
          <input id="vdDesconto" type="text" inputmode="decimal" placeholder="0,00" />
        </div>
      </div>
      <div class="field">
        <label for="vdNotas">Observações</label>
        <input id="vdNotas" type="text" placeholder="Opcional" />
      </div>
      <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; padding:14px 0; margin:6px 0 10px; border-top:1px solid var(--border);">
        <p class="item-sub" id="vdResumoDetalhe">Subtotal R$ 0,00 · Desconto R$ 0,00</p>
        <div style="text-align:right;">
          <p class="label">Total</p>
          <p id="vdTotal" style="font-size:28px; font-weight:600; letter-spacing:-.03em;">R$ 0,00</p>
        </div>
      </div>
      <p class="form-error" id="vdErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnFinalizarVenda" type="button">Finalizar venda</button>
        <button class="btn btn-ghost" id="btnFecharVenda" type="button">Fechar</button>
      </div>
    </div>

    <h3>Últimas vendas</h3>
    <div id="listaVendas" class="list">
      <div class="empty">As vendas aparecerão aqui.</div>
    </div>
  </article>
`;

const painelVenda = document.getElementById("painelVenda");
const selVdCliente = document.getElementById("vdCliente");
const selVdProduto = document.getElementById("vdProduto");
const inVdQtd = document.getElementById("vdQtd");
const vdCarrinhoEl = document.getElementById("vdCarrinho");
const selVdPagamento = document.getElementById("vdPagamento");
const inVdDesconto = document.getElementById("vdDesconto");
const inVdNotas = document.getElementById("vdNotas");
const vdResumoDetalheEl = document.getElementById("vdResumoDetalhe");
const vdTotalEl = document.getElementById("vdTotal");
const vdErroEl = document.getElementById("vdErro");
const btnFinalizarVenda = document.getElementById("btnFinalizarVenda");
const listaVendasEl = document.getElementById("listaVendas");

const nomesPagamento = {
  dinheiro: "Dinheiro",
  pix: "Pix",
  cartao_credito: "Cartão de crédito",
  cartao_debito: "Cartão de débito",
  outro: "Outro"
};

let vdClientes = [];
let vdProdutos = [];
let vdVendas = [];
let vdItensPorVenda = {};
let vdCarrinho = [];
let vdConfirmandoCancelId = null;

function vdMensagem(el, texto) {
  el.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  el.appendChild(aviso);
}

function vdBuscarProduto(id) {
  return vdProdutos.find(function (p) { return p.id === id; });
}

function vdBuscarCliente(id) {
  return vdClientes.find(function (c) { return c.id === id; });
}

function vdPreencherSelects() {
  const clienteAtual = selVdCliente.value;
  selVdCliente.innerHTML = "";
  const semCliente = document.createElement("option");
  semCliente.value = "";
  semCliente.textContent = "Sem cliente";
  selVdCliente.appendChild(semCliente);
  vdClientes.forEach(function (c) {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    selVdCliente.appendChild(o);
  });
  selVdCliente.value = vdBuscarCliente(clienteAtual) ? clienteAtual : "";

  const produtoAtual = selVdProduto.value;
  selVdProduto.innerHTML = "";
  const escolha = document.createElement("option");
  escolha.value = "";
  escolha.textContent = "Escolha um produto";
  selVdProduto.appendChild(escolha);
  vdProdutos.forEach(function (p) {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = p.name + " · " + moeda(p.sale_price) + " · estoque " + p.stock_quantity;
    if (p.stock_quantity <= 0) o.disabled = true;
    selVdProduto.appendChild(o);
  });
  selVdProduto.value = vdBuscarProduto(produtoAtual) ? produtoAtual : "";
}

function vdSubtotal() {
  return vdCarrinho.reduce(function (soma, item) {
    const p = vdBuscarProduto(item.product_id);
    return p ? soma + Number(p.sale_price) * item.quantity : soma;
  }, 0);
}

function vdAtualizarResumo() {
  const subtotal = vdSubtotal();
  let desconto = lerNumero(inVdDesconto.value);
  if (Number.isNaN(desconto)) desconto = 0;
  const total = Math.max(0, subtotal - desconto);
  vdResumoDetalheEl.textContent = "Subtotal " + moeda(subtotal) + " · Desconto " + moeda(desconto);
  vdTotalEl.textContent = moeda(total);
}

function vdDesenharCarrinho() {
  if (vdCarrinho.length === 0) {
    vdMensagem(vdCarrinhoEl, "Nenhum produto adicionado.");
    vdAtualizarResumo();
    return;
  }

  vdCarrinhoEl.innerHTML = "";
  vdCarrinho.forEach(function (item) {
    const p = vdBuscarProduto(item.product_id);
    if (!p) return;

    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = p.name;
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = item.quantity + " × " + moeda(p.sale_price) + " = " +
      moeda(Number(p.sale_price) * item.quantity);
    info.appendChild(nome);
    info.appendChild(sub);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    acoes.appendChild(criarBotao("Remover", "btn btn-ghost btn-small", function () {
      vdCarrinho = vdCarrinho.filter(function (x) { return x.product_id !== item.product_id; });
      vdDesenharCarrinho();
    }));

    linha.appendChild(info);
    linha.appendChild(acoes);
    vdCarrinhoEl.appendChild(linha);
  });
  vdAtualizarResumo();
}

function vdAdicionarItem() {
  vdErroEl.textContent = "";
  const id = selVdProduto.value;
  if (!id) {
    vdErroEl.textContent = "Escolha um produto.";
    return;
  }
  const texto = inVdQtd.value.trim() || "1";
  if (!/^\d+$/.test(texto) || Number(texto) <= 0) {
    vdErroEl.textContent = "Quantidade inválida. Use números inteiros (ex.: 2).";
    return;
  }
  const qtd = Number(texto);
  const p = vdBuscarProduto(id);
  const existente = vdCarrinho.find(function (x) { return x.product_id === id; });
  const jaNoCarrinho = existente ? existente.quantity : 0;

  if (jaNoCarrinho + qtd > p.stock_quantity) {
    vdErroEl.textContent = "Estoque insuficiente para \"" + p.name + "\". Disponível: " + p.stock_quantity;
    return;
  }

  if (existente) {
    existente.quantity += qtd;
  } else {
    vdCarrinho.push({ product_id: id, quantity: qtd });
  }
  inVdQtd.value = "";
  selVdProduto.value = "";
  vdDesenharCarrinho();
}

function vdLimparFormulario() {
  vdCarrinho = [];
  selVdCliente.value = "";
  selVdProduto.value = "";
  inVdQtd.value = "";
  selVdPagamento.value = "pix";
  inVdDesconto.value = "";
  inVdNotas.value = "";
  vdErroEl.textContent = "";
  vdDesenharCarrinho();
}

function vdAbrirPainel() {
  vdErroEl.textContent = "";
  painelVenda.hidden = false;
  painelVenda.scrollIntoView({ behavior: "smooth", block: "start" });
}

function vdFecharPainel() {
  painelVenda.hidden = true;
  vdErroEl.textContent = "";
}

async function vdFinalizar() {
  vdErroEl.textContent = "";
  if (vdCarrinho.length === 0) {
    vdErroEl.textContent = "Adicione pelo menos um produto à venda.";
    return;
  }
  const desconto = lerNumero(inVdDesconto.value);
  if (Number.isNaN(desconto)) {
    vdErroEl.textContent = "Desconto inválido. Use números, como 10,00.";
    return;
  }
  const subtotal = vdSubtotal();
  if (desconto > subtotal) {
    vdErroEl.textContent = "O desconto não pode ser maior que o valor da venda.";
    return;
  }

  btnFinalizarVenda.disabled = true;
  btnFinalizarVenda.textContent = "Registrando...";

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.rpc("create_sale", {
      p_items: vdCarrinho.map(function (x) {
        return { product_id: x.product_id, quantity: x.quantity };
      }),
      p_payment_method: selVdPagamento.value,
      p_customer_id: selVdCliente.value || null,
      p_discount: desconto,
      p_notes: inVdNotas.value.trim() || null
    });
    if (resposta.error) throw resposta.error;

    avisar("Venda registrada: " + moeda(subtotal - desconto));
    vdLimparFormulario();
    vdFecharPainel();
    await carregarVendas();
  } catch (e) {
    console.error(e);
    vdErroEl.textContent = e && e.message ? e.message : String(e);
  } finally {
    btnFinalizarVenda.disabled = false;
    btnFinalizarVenda.textContent = "Finalizar venda";
  }
}

function desenharVendas() {
  if (vdVendas.length === 0) {
    vdMensagem(listaVendasEl, "Nenhuma venda registrada ainda.");
    return;
  }

  listaVendasEl.innerHTML = "";
  vdVendas.forEach(function (v) {
    const cancelada = v.status === "cancelled";

    const linha = document.createElement("div");
    linha.className = "list-item";
    if (cancelada) linha.style.opacity = "0.55";

    const info = document.createElement("div");
    const titulo = document.createElement("p");
    titulo.className = "item-title";
    titulo.textContent = moeda(v.total) + (cancelada ? " · Cancelada" : "");
    if (cancelada) titulo.style.textDecoration = "line-through";

    const sub = document.createElement("p");
    sub.className = "item-sub";
    const data = new Date(v.created_at).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    const c = v.customer_id ? vdBuscarCliente(v.customer_id) : null;
    sub.textContent = data + " · " + (c ? c.name : "Sem cliente") + " · " +
      (nomesPagamento[v.payment_method] || v.payment_method);

    const itens = document.createElement("p");
    itens.className = "item-sub";
    const lista = vdItensPorVenda[v.id] || [];
    itens.textContent = lista.length
      ? lista.map(function (i) { return i.quantity + "× " + i.product_name; }).join(", ")
      : "Sem itens";

    info.appendChild(titulo);
    info.appendChild(sub);
    info.appendChild(itens);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (!cancelada) {
      if (vdConfirmandoCancelId === v.id) {
        const pergunta = document.createElement("span");
        pergunta.className = "item-sub";
        pergunta.textContent = "Cancelar? O estoque volta.";
        acoes.appendChild(pergunta);
        acoes.appendChild(criarBotao("Sim, cancelar", "btn btn-danger btn-small", function () {
          vdCancelar(v.id);
        }));
        acoes.appendChild(criarBotao("Voltar", "btn btn-ghost btn-small", function () {
          vdConfirmandoCancelId = null;
          desenharVendas();
        }));
      } else {
        acoes.appendChild(criarBotao("Cancelar venda", "btn btn-ghost btn-small", function () {
          vdConfirmandoCancelId = v.id;
          desenharVendas();
        }));
      }
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaVendasEl.appendChild(linha);
  });
}

async function vdCancelar(id) {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.rpc("cancel_sale", { p_sale_id: id });
    if (resposta.error) throw resposta.error;

    vdConfirmandoCancelId = null;
    avisar("Venda cancelada. O estoque foi devolvido.");
    await carregarVendas();
  } catch (e) {
    console.error(e);
    vdConfirmandoCancelId = null;
    avisar("Não foi possível cancelar: " + (e.message || e));
    desenharVendas();
  }
}

async function carregarVendas() {
  vdMensagem(listaVendasEl, "Carregando vendas...");

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      vdMensagem(listaVendasEl, "Entre na sua conta para ver as vendas.");
      return;
    }

    const respostas = await Promise.all([
      cliente.from("customers").select("id, name").order("name", { ascending: true }),
      cliente.from("products").select("id, name, sale_price, stock_quantity").order("name", { ascending: true }),
      cliente.from("sales")
        .select("id, customer_id, subtotal, discount, total, payment_method, status, notes, created_at")
        .order("created_at", { ascending: false })
        .limit(30)
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    vdClientes = respostas[0].data || [];
    vdProdutos = respostas[1].data || [];
    vdVendas = respostas[2].data || [];

    vdItensPorVenda = {};
    if (vdVendas.length > 0) {
      const ids = vdVendas.map(function (v) { return v.id; });
      const itensResp = await cliente
        .from("sale_items")
        .select("sale_id, product_name, quantity, total")
        .in("sale_id", ids);
      if (itensResp.error) throw itensResp.error;
      (itensResp.data || []).forEach(function (i) {
        if (!vdItensPorVenda[i.sale_id]) vdItensPorVenda[i.sale_id] = [];
        vdItensPorVenda[i.sale_id].push(i);
      });
    }

    // Tira do carrinho produtos que não existem mais (ex.: trocou de conta)
    vdCarrinho = vdCarrinho.filter(function (x) { return vdBuscarProduto(x.product_id); });

    vdConfirmandoCancelId = null;
    vdPreencherSelects();
    vdDesenharCarrinho();
    desenharVendas();
  } catch (e) {
    console.error(e);
    vdMensagem(listaVendasEl, "Não foi possível carregar as vendas: " + (e.message || e));
  }
}

document.getElementById("btnNovaVenda").addEventListener("click", vdAbrirPainel);
document.getElementById("btnFecharVenda").addEventListener("click", vdFecharPainel);
document.getElementById("btnAdicionarItem").addEventListener("click", vdAdicionarItem);
btnFinalizarVenda.addEventListener("click", vdFinalizar);
inVdDesconto.addEventListener("input", vdAtualizarResumo);

document.querySelectorAll('[data-view="vendas"]').forEach(function (botao) {
  botao.addEventListener("click", carregarVendas);
});
// FIM DA PARTE 6

// ===== PARTE 7: Logo oficial da ARYA =====
const ARYA_SIMBOLO = `<svg viewBox="0 0 387 213" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M215 127 208 118 200 111 192 105 179 100 165 98 151 98 138 100 126 104 114 110 104 116 91 126 78 136 66 147 18 193 8 204 7 206 28 206 82 206 119 165 157 121 164 114 172 110 177 109 183 109 192 111 202 117 208 121 215 128ZM356 74 356 75 354 84 348 92 341 97 332 100 339 102 344 104 351 110 354 116 356 124 358 118 359 114 364 108 368 104 372 102 380 100 370 96 366 94 363 91 358 82ZM92 104 92 104 94 103 100 97 114 85 126 76 134 71 144 66 151 63 162 61 171 61 179 64 187 68 194 76 270 178 276 186 282 191 294 199 300 202 308 204 320 206 352 206 352 204 347 197 341 190 337 184 221 26 218 23 212 17 206 13 201 11 194 9 188 8 175 9 166 12 157 18 150 26 146 30 140 38 136 45Z"/></svg>`;

document.querySelectorAll(".brand-mark").forEach(function (el) {
  el.innerHTML = ARYA_SIMBOLO;
  el.setAttribute("aria-label", "ARYA");
});

const estiloLogo = document.createElement("style");
estiloLogo.textContent = `
  .brand-mark {
    width: auto; height: auto;
    background: none; border-radius: 0;
    color: var(--text);
  }
  .brand-mark svg { display: block; width: 40px; height: auto; }
  .auth-brand { flex-direction: column; align-items: center; gap: 16px; padding-bottom: 14px; }
  .auth-brand .brand-mark svg { width: 64px; }
  .auth-brand .brand-name { font-size: 20px; letter-spacing: .42em; margin-right: -.42em; }
`;
document.head.appendChild(estiloLogo);
// FIM DA PARTE 7

// ===== PARTE 8: Dashboard com dados reais =====
document.getElementById("view-dashboard").innerHTML = `
  <div class="grid-4">
    <article class="card">
      <p class="label">Faturamento · 30 dias</p>
      <p class="value" id="dbFat">—</p>
      <p class="hint">Vendas concluídas</p>
    </article>
    <article class="card">
      <p class="label">Vendas · 30 dias</p>
      <p class="value" id="dbVendas">—</p>
      <p class="hint" id="dbTicket">Ticket médio —</p>
    </article>
    <article class="card">
      <p class="label">Clientes</p>
      <p class="value" id="dbClientes">—</p>
      <p class="hint">Cadastrados</p>
    </article>
    <article class="card">
      <p class="label">Estoque baixo</p>
      <p class="value" id="dbBaixo">—</p>
      <p class="hint">Produtos no limite</p>
    </article>
  </div>

  <article class="card" style="margin-bottom:16px;">
    <div class="card-head">
      <h2>Faturamento · últimos 7 dias</h2>
      <p class="item-sub" id="dbSemanaTotal"></p>
    </div>
    <div id="dbGrafico" class="db-grafico"></div>
  </article>

  <div class="db-duas">
    <article class="card">
      <div class="card-head"><h2>Mais vendidos · 30 dias</h2></div>
      <div id="dbTop" class="list"></div>
    </article>
    <article class="card">
      <div class="card-head"><h2>Precisa repor</h2></div>
      <div id="dbRepor" class="list"></div>
    </article>
  </div>
`;

const estiloDashboard = document.createElement("style");
estiloDashboard.textContent = `
  .db-grafico { display: flex; align-items: flex-end; gap: 10px; height: 210px; padding-top: 8px; }
  .db-col {
    flex: 1; min-width: 0; height: 100%;
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 8px;
  }
  .db-barra {
    width: 100%; max-width: 56px; min-height: 3px;
    background: var(--text); border-radius: 8px 8px 4px 4px;
    transition: height .5s ease;
  }
  .db-barra.vazia { background: var(--border); }
  .db-valor { font-size: 11px; font-weight: 600; color: var(--muted); white-space: nowrap; }
  .db-dia { font-size: 12px; font-weight: 500; color: var(--muted); text-transform: capitalize; }
  .db-hoje .db-dia { color: var(--text); font-weight: 700; }
  .db-duas { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .db-trilho { height: 4px; border-radius: 999px; background: var(--surface-2); margin-top: 8px; overflow: hidden; }
  .db-trilho > div { height: 100%; background: var(--text); border-radius: 999px; }
  .badge.online::before { background: var(--success); }
  @media (max-width: 768px) {
    .db-duas { grid-template-columns: 1fr; }
    .db-valor { font-size: 10px; }
  }
`;
document.head.appendChild(estiloDashboard);

const dbBadge = document.querySelector(".badge");
let dbTimer = null;

function moedaCurta(v) {
  if (v >= 1000) return "R$ " + (v / 1000).toFixed(1).replace(".", ",") + "k";
  return "R$ " + Math.round(v);
}

function chaveDia(data) {
  return data.toLocaleDateString("sv-SE"); // formato AAAA-MM-DD no horário local
}

function dbTexto(id, texto) {
  document.getElementById(id).textContent = texto;
}

function dbDesenharGrafico(vendas) {
  const grafico = document.getElementById("dbGrafico");
  grafico.innerHTML = "";

  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    dias.push({ data: d, chave: chaveDia(d), total: 0 });
  }
  vendas.forEach(function (v) {
    const chave = chaveDia(new Date(v.created_at));
    const dia = dias.find(function (x) { return x.chave === chave; });
    if (dia) dia.total += Number(v.total);
  });

  const maximo = Math.max.apply(null, dias.map(function (d) { return d.total; }));
  const somaSemana = dias.reduce(function (s, d) { return s + d.total; }, 0);
  dbTexto("dbSemanaTotal", "Total da semana: " + moeda(somaSemana));

  dias.forEach(function (d, i) {
    const col = document.createElement("div");
    col.className = "db-col" + (i === 6 ? " db-hoje" : "");

    const valor = document.createElement("span");
    valor.className = "db-valor";
    valor.textContent = d.total > 0 ? moedaCurta(d.total) : "";

    const barra = document.createElement("div");
    barra.className = "db-barra" + (d.total > 0 ? "" : " vazia");
    barra.style.height = (maximo > 0 ? Math.max(3, Math.round(140 * d.total / maximo)) : 3) + "px";

    const dia = document.createElement("span");
    dia.className = "db-dia";
    dia.textContent = i === 6 ? "Hoje" : d.data.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

    col.appendChild(valor);
    col.appendChild(barra);
    col.appendChild(dia);
    grafico.appendChild(col);
  });
}

function dbLinha(lista, titulo, sub, porcentagem) {
  const linha = document.createElement("div");
  linha.className = "list-item";
  linha.style.display = "block";

  const t = document.createElement("p");
  t.className = "item-title";
  t.textContent = titulo;
  const s = document.createElement("p");
  s.className = "item-sub";
  s.textContent = sub;
  linha.appendChild(t);
  linha.appendChild(s);

  if (porcentagem !== undefined) {
    const trilho = document.createElement("div");
    trilho.className = "db-trilho";
    const preenchido = document.createElement("div");
    preenchido.style.width = Math.max(4, porcentagem) + "%";
    trilho.appendChild(preenchido);
    linha.appendChild(trilho);
  }
  lista.appendChild(linha);
}

function dbVazio(lista, texto) {
  lista.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  lista.appendChild(aviso);
}

function limparDashboard() {
  ["dbFat", "dbVendas", "dbClientes", "dbBaixo"].forEach(function (id) { dbTexto(id, "—"); });
  dbTexto("dbTicket", "Ticket médio —");
  dbTexto("dbSemanaTotal", "");
  document.getElementById("dbGrafico").innerHTML = "";
  dbVazio(document.getElementById("dbTop"), "Entre na sua conta para ver os dados.");
  dbVazio(document.getElementById("dbRepor"), "Entre na sua conta para ver os dados.");
  if (dbBadge) {
    dbBadge.textContent = "Desconectado";
    dbBadge.classList.remove("online");
  }
}

async function carregarDashboard() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      limparDashboard();
      return;
    }

    const desde = new Date();
    desde.setHours(0, 0, 0, 0);
    desde.setDate(desde.getDate() - 29);

    const respostas = await Promise.all([
      cliente.from("sales")
        .select("id, total, status, created_at")
        .gte("created_at", desde.toISOString())
        .neq("status", "cancelled"),
      cliente.from("customers").select("id", { count: "exact", head: true }),
      cliente.from("products").select("id, name, stock_quantity, min_stock")
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    const vendas = respostas[0].data || [];
    const totalClientes = respostas[1].count || 0;
    const produtos = respostas[2].data || [];

    // Cards
    const faturamento = vendas.reduce(function (s, v) { return s + Number(v.total); }, 0);
    const baixos = produtos
      .filter(function (p) { return p.min_stock > 0 && p.stock_quantity <= p.min_stock; })
      .sort(function (a, b) { return a.stock_quantity - b.stock_quantity; });

    dbTexto("dbFat", moeda(faturamento));
    dbTexto("dbVendas", String(vendas.length));
    dbTexto("dbTicket", "Ticket médio " + (vendas.length ? moeda(faturamento / vendas.length) : "—"));
    dbTexto("dbClientes", String(totalClientes));
    dbTexto("dbBaixo", String(baixos.length));

    // Gráfico
    dbDesenharGrafico(vendas);

    // Mais vendidos
    const listaTop = document.getElementById("dbTop");
    listaTop.innerHTML = "";
    if (vendas.length === 0) {
      dbVazio(listaTop, "Nenhuma venda nos últimos 30 dias.");
    } else {
      const ids = vendas.map(function (v) { return v.id; });
      const itensResp = await cliente
        .from("sale_items")
        .select("product_name, quantity, total")
        .in("sale_id", ids);
      if (itensResp.error) throw itensResp.error;

      const porProduto = {};
      (itensResp.data || []).forEach(function (i) {
        if (!porProduto[i.product_name]) porProduto[i.product_name] = { qtd: 0, total: 0 };
        porProduto[i.product_name].qtd += i.quantity;
        porProduto[i.product_name].total += Number(i.total);
      });
      const ranking = Object.keys(porProduto)
        .map(function (nome) { return { nome: nome, qtd: porProduto[nome].qtd, total: porProduto[nome].total }; })
        .sort(function (a, b) { return b.qtd - a.qtd; })
        .slice(0, 5);
      const maiorQtd = ranking.length ? ranking[0].qtd : 1;

      ranking.forEach(function (r, i) {
        dbLinha(listaTop, (i + 1) + ". " + r.nome,
          r.qtd + " un. vendidas · " + moeda(r.total),
          Math.round(100 * r.qtd / maiorQtd));
      });
    }

    // Precisa repor
    const listaRepor = document.getElementById("dbRepor");
    listaRepor.innerHTML = "";
    if (baixos.length === 0) {
      dbVazio(listaRepor, "✦ Tudo certo com o estoque.");
    } else {
      baixos.slice(0, 6).forEach(function (p) {
        dbLinha(listaRepor, "⚠ " + p.name,
          "Estoque " + p.stock_quantity + " · mínimo " + p.min_stock);
      });
    }

    if (dbBadge) {
      dbBadge.textContent = "Dados em tempo real";
      dbBadge.classList.add("online");
    }
  } catch (e) {
    console.error(e);
    avisar("Não foi possível carregar o Dashboard: " + (e.message || e));
  }
}

function agendarDashboard() {
  clearTimeout(dbTimer);
  dbTimer = setTimeout(carregarDashboard, 300);
}

// Atualiza ao entrar, ao sair e ao abrir a aba Dashboard
iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (sessao) {
      agendarDashboard();
    } else {
      clearTimeout(dbTimer);
      limparDashboard();
    }
  });
});

document.querySelectorAll('[data-view="dashboard"]').forEach(function (botao) {
  botao.addEventListener("click", agendarDashboard);
});

limparDashboard();
// FIM DA PARTE 8

// ===== PARTE 9: ARYA Pulso (inteligência com dados reais) =====
titulos.intelligence = "ARYA Pulso";

let puView = document.getElementById("view-intelligence");
if (!puView) {
  puView = document.createElement("section");
  puView.className = "view";
  puView.id = "view-intelligence";
  document.querySelector(".main").appendChild(puView);
}

puView.innerHTML = `
  <article class="card pulso-hero">
    <p class="pulso-marca">✦ ARYA Pulso</p>
    <p class="pulso-sub">Recomendações baseadas nos dados reais da sua empresa. Cada uma mostra de onde veio.</p>
    <div class="pulso-stats">
      <div><p class="pulso-stat-label">Últimos 7 dias</p><p class="pulso-stat-valor" id="puSemana">—</p><p class="pulso-stat-hint" id="puComparativo"></p></div>
      <div><p class="pulso-stat-label">Recomendações</p><p class="pulso-stat-valor" id="puQtd">—</p><p class="pulso-stat-hint" id="puAtualizado"></p></div>
    </div>
  </article>
  <div id="puLista"></div>
`;

const estiloPulso = document.createElement("style");
estiloPulso.textContent = `
  .pulso-hero { background: var(--text); border-color: var(--text); color: #fff; margin-bottom: 16px; padding: 26px; }
  .pulso-marca { font-family: var(--font-brand); font-size: 18px; letter-spacing: .12em; }
  .pulso-sub { color: #a1a1aa; font-size: 14px; margin-top: 6px; }
  .pulso-stats { display: flex; gap: 40px; flex-wrap: wrap; margin-top: 22px; padding-top: 18px; border-top: 1px solid #27272a; }
  .pulso-stat-label { color: #a1a1aa; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .09em; }
  .pulso-stat-valor { font-size: 28px; font-weight: 600; letter-spacing: -.03em; margin-top: 4px; }
  .pulso-stat-hint { color: #a1a1aa; font-size: 12px; }
  .pulso-card { margin-bottom: 14px; }
  .pulso-topo { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
  .pulso-tag { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: var(--muted);
    border: 1px solid var(--border); border-radius: 999px; padding: 2px 10px; }
  .pulso-prio { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
  .pulso-prio::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
  .pulso-prio.alta { color: var(--danger); }
  .pulso-prio.media { color: #d97706; }
  .pulso-prio.oportunidade { color: var(--success); }
  .pulso-titulo { font-size: 17px; font-weight: 600; letter-spacing: -.01em; }
  .pulso-bloco { margin-top: 12px; }
  .pulso-bloco-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: var(--subtle); margin-bottom: 2px; }
  .pulso-bloco p:last-child { color: var(--text); font-size: 14px; }
  .pulso-itens { margin-top: 12px; border-top: 1px solid var(--border); }
  .pulso-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
  a.btn { text-decoration: none; }
`;
document.head.appendChild(estiloPulso);

const PU_DIA_MS = 86400000;
const PU_ORDEM = { alta: 0, media: 1, oportunidade: 2 };
const PU_PRIO_NOME = { alta: "Prioridade alta", media: "Atenção", oportunidade: "Oportunidade" };

function puEl(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function puIr(view) {
  const botao = document.querySelector('[data-view="' + view + '"]');
  if (botao) botao.click();
}

function puWhats(telefone, nome) {
  let d = String(telefone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (d.length < 12) return null;
  const primeiro = String(nome || "").trim().split(" ")[0];
  const msg = "Oi, " + primeiro + "! Tudo bem? Sentimos sua falta por aqui. Chegaram novidades que têm a sua cara!";
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(msg);
}

async function puBuscarItens(cliente, ids) {
  let todos = [];
  for (let i = 0; i < ids.length; i += 150) {
    const r = await cliente
      .from("sale_items")
      .select("sale_id, product_id, quantity")
      .in("sale_id", ids.slice(i, i + 150));
    if (r.error) throw r.error;
    todos = todos.concat(r.data || []);
  }
  return todos;
}

function puMensagem(texto) {
  const lista = document.getElementById("puLista");
  lista.innerHTML = "";
  const aviso = puEl("div", "empty", texto);
  lista.appendChild(aviso);
}

function limparPulso() {
  document.getElementById("puSemana").textContent = "—";
  document.getElementById("puComparativo").textContent = "";
  document.getElementById("puQtd").textContent = "—";
  document.getElementById("puAtualizado").textContent = "";
  puMensagem("Entre na sua conta para ver as recomendações.");
}

function puDesenhar(insights) {
  const lista = document.getElementById("puLista");
  lista.innerHTML = "";

  if (insights.length === 0) {
    puMensagem("✦ Nenhum alerta agora. Continue registrando vendas: quanto mais dados, mais o Pulso enxerga.");
    return;
  }

  insights.sort(function (a, b) { return PU_ORDEM[a.prio] - PU_ORDEM[b.prio]; });

  insights.forEach(function (ins) {
    const card = puEl("article", "card pulso-card");

    const topo = puEl("div", "pulso-topo");
    topo.appendChild(puEl("span", "pulso-prio " + ins.prio, PU_PRIO_NOME[ins.prio]));
    topo.appendChild(puEl("span", "pulso-tag", ins.tag));
    card.appendChild(topo);

    card.appendChild(puEl("p", "pulso-titulo", "✦ " + ins.titulo));

    const viu = puEl("div", "pulso-bloco");
    viu.appendChild(puEl("p", "pulso-bloco-label", "O que eu vi"));
    viu.appendChild(puEl("p", "", ins.viu));
    card.appendChild(viu);

    const sug = puEl("div", "pulso-bloco");
    sug.appendChild(puEl("p", "pulso-bloco-label", "Sugestão"));
    sug.appendChild(puEl("p", "", ins.sugestao));
    card.appendChild(sug);

    if (ins.itens && ins.itens.length) {
      const itens = puEl("div", "pulso-itens");
      ins.itens.slice(0, 5).forEach(function (it) {
        const linha = puEl("div", "list-item");
        const info = puEl("div");
        info.appendChild(puEl("p", "item-title", it.titulo));
        info.appendChild(puEl("p", "item-sub", it.sub));
        linha.appendChild(info);
        if (it.link) {
          const a = puEl("a", "btn btn-ghost btn-small", "WhatsApp");
          a.href = it.link;
          a.target = "_blank";
          a.rel = "noopener";
          linha.appendChild(a);
        }
        itens.appendChild(linha);
      });
      if (ins.itens.length > 5) {
        itens.appendChild(puEl("p", "item-sub", "+ " + (ins.itens.length - 5) + " outro(s)"));
      }
      card.appendChild(itens);
    }

    if (ins.acao) {
      const acoes = puEl("div", "pulso-acoes");
      acoes.appendChild(criarBotao(ins.acao.texto, "btn btn-small", function () { puIr(ins.acao.view); }));
      card.appendChild(acoes);
    }

    lista.appendChild(card);
  });
}

async function carregarPulso() {
  puMensagem("✦ Analisando os dados da sua empresa...");

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      limparPulso();
      return;
    }

    const hoje0 = new Date();
    hoje0.setHours(0, 0, 0, 0);
    const desde = new Date(hoje0.getTime() - 89 * PU_DIA_MS);

    function diasAtras(data) {
      const d = new Date(data);
      d.setHours(0, 0, 0, 0);
      return Math.round((hoje0 - d) / PU_DIA_MS);
    }

    const respostas = await Promise.all([
      cliente.from("sales")
        .select("id, total, customer_id, created_at")
        .gte("created_at", desde.toISOString())
        .neq("status", "cancelled"),
      cliente.from("products").select("id, name, stock_quantity, min_stock, cost_price, sale_price, created_at"),
      cliente.from("customers").select("id, name, phone")
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    const vendas = respostas[0].data || [];
    const produtos = respostas[1].data || [];
    const clientes = respostas[2].data || [];

    // Resumo da semana
    let semana = 0;
    let anterior = 0;
    const diasPorVenda = {};
    vendas.forEach(function (v) {
      const d = diasAtras(v.created_at);
      diasPorVenda[v.id] = d;
      if (d <= 6) semana += Number(v.total);
      else if (d <= 13) anterior += Number(v.total);
    });
    document.getElementById("puSemana").textContent = moeda(semana);
    let comparativo = "Sem vendas na semana anterior para comparar.";
    if (anterior > 0) {
      const pct = Math.round(100 * (semana - anterior) / anterior);
      comparativo = (pct >= 0 ? "▲ " : "▼ ") + Math.abs(pct) + "% vs. semana anterior (" + moeda(anterior) + ")";
    }
    document.getElementById("puComparativo").textContent = comparativo;

    // Quanto cada produto vendeu em 30 dias
    const itens = vendas.length ? await puBuscarItens(cliente, vendas.map(function (v) { return v.id; })) : [];
    const vendido30 = {};
    itens.forEach(function (i) {
      if (!i.product_id) return;
      if (diasPorVenda[i.sale_id] <= 29) {
        vendido30[i.product_id] = (vendido30[i.product_id] || 0) + i.quantity;
      }
    });

    const insights = [];

    // 1) Repor estoque
    const baixos = produtos.filter(function (p) {
      return p.min_stock > 0 && p.stock_quantity <= p.min_stock;
    });
    if (baixos.length) {
      const zerados = baixos.filter(function (p) { return p.stock_quantity <= 0; }).length;
      insights.push({
        prio: zerados ? "alta" : "media",
        tag: "Estoque",
        titulo: baixos.length + " produto(s) precisam de reposição",
        viu: "Estes produtos estão com o estoque igual ou abaixo do mínimo que você definiu" +
          (zerados ? ", e " + zerados + " já estão zerados." : "."),
        sugestao: "Faça o pedido ao fornecedor antes de perder vendas. Comece pelos que mais vendem.",
        itens: baixos
          .map(function (p) {
            const vendeu = vendido30[p.id] || 0;
            const porDia = vendeu / 30;
            let sub = "Estoque " + p.stock_quantity + " · mínimo " + p.min_stock + " · vendeu " + vendeu + " un. em 30 dias";
            if (porDia > 0 && p.stock_quantity > 0) {
              sub += " · dura cerca de " + Math.max(1, Math.round(p.stock_quantity / porDia)) + " dia(s)";
            }
            return { titulo: p.name, sub: sub, peso: vendeu };
          })
          .sort(function (a, b) { return b.peso - a.peso; }),
        acao: { texto: "Abrir Produtos", view: "produtos" }
      });
    }

    // 2) Margem: prejuízo ou margem baixa (menos de 20%)
    const prejuizo = [];
    const margemBaixa = [];
    produtos.forEach(function (p) {
      const venda = Number(p.sale_price);
      const custo = Number(p.cost_price);
      if (venda <= 0 || custo <= 0) return;
      const margem = (venda - custo) / venda;
      const item = { titulo: p.name, sub: "Custo " + moeda(custo) + " · venda " + moeda(venda) + " · margem " + Math.round(margem * 100) + "%" };
      if (venda <= custo) prejuizo.push(item);
      else if (margem < 0.2) margemBaixa.push(item);
    });
    if (prejuizo.length) {
      insights.push({
        prio: "alta",
        tag: "Preço",
        titulo: prejuizo.length + " produto(s) vendidos no prejuízo",
        viu: "O preço de venda destes produtos é igual ou menor que o preço de custo cadastrado.",
        sugestao: "Revise o preço ou confira se o custo foi digitado certo. Cada venda deles tira dinheiro do caixa.",
        itens: prejuizo,
        acao: { texto: "Revisar preços", view: "produtos" }
      });
    }
    if (margemBaixa.length) {
      insights.push({
        prio: "media",
        tag: "Preço",
        titulo: margemBaixa.length + " produto(s) com margem abaixo de 20%",
        viu: "Nestes produtos, menos de 20% do preço de venda sobra depois de pagar o custo.",
        sugestao: "Avalie um pequeno reajuste ou negocie um custo melhor com o fornecedor.",
        itens: margemBaixa,
        acao: { texto: "Revisar preços", view: "produtos" }
      });
    }

    // 3) Produtos parados (com estoque, cadastrados há 30+ dias, sem venda em 30 dias)
    const parados = produtos.filter(function (p) {
      return p.stock_quantity > 0 && diasAtras(p.created_at) >= 30 && !vendido30[p.id];
    });
    if (parados.length) {
      const valorParado = parados.reduce(function (s, p) { return s + p.stock_quantity * Number(p.cost_price); }, 0);
      insights.push({
        prio: "media",
        tag: "Estoque",
        titulo: parados.length + " produto(s) parados há 30 dias",
        viu: "Estes produtos têm estoque, mas não tiveram nenhuma venda nos últimos 30 dias. " +
          "Pelo custo cadastrado, são " + moeda(valorParado) + " em mercadoria parada.",
        sugestao: "Experimente destacar nas redes sociais, montar um kit com um produto que vende bem ou fazer uma promoção.",
        itens: parados
          .map(function (p) {
            return { titulo: p.name, sub: p.stock_quantity + " un. em estoque · " + moeda(p.stock_quantity * Number(p.cost_price)) + " de custo", peso: p.stock_quantity * Number(p.cost_price) };
          })
          .sort(function (a, b) { return b.peso - a.peso; })
      });
    }

    // 4) Clientes: reativar e fiéis
    const compras = {};
    vendas.forEach(function (v) {
      if (!v.customer_id) return;
      const d = diasPorVenda[v.id];
      if (!compras[v.customer_id]) compras[v.customer_id] = { qtd: 0, ultima: 999, total: 0 };
      const c = compras[v.customer_id];
      c.qtd += 1;
      c.total += Number(v.total);
      c.ultima = Math.min(c.ultima, d);
    });
    const reativar = [];
    const fieis = [];
    clientes.forEach(function (cl) {
      const c = compras[cl.id];
      if (!c) return;
      if (c.ultima >= 30) {
        reativar.push({
          titulo: cl.name,
          sub: "Última compra há " + c.ultima + " dias · " + c.qtd + " compra(s) · " + moeda(c.total),
          link: puWhats(cl.phone, cl.name),
          peso: c.total
        });
      } else if (c.qtd >= 2) {
        fieis.push({
          titulo: cl.name,
          sub: c.qtd + " compras em 90 dias · " + moeda(c.total),
          link: null,
          peso: c.total
        });
      }
    });
    if (reativar.length) {
      insights.push({
        prio: "media",
        tag: "Clientes",
        titulo: reativar.length + " cliente(s) para reativar",
        viu: "Estes clientes compraram nos últimos 90 dias, mas não voltam há 30 dias ou mais.",
        sugestao: "Mande uma mensagem pessoal com uma novidade ou um mimo. Vender para quem já comprou é mais fácil do que conquistar alguém novo.",
        itens: reativar.sort(function (a, b) { return b.peso - a.peso; }),
        acao: { texto: "Abrir Clientes", view: "clientes" }
      });
    }
    if (fieis.length) {
      insights.push({
        prio: "oportunidade",
        tag: "Clientes",
        titulo: fieis.length + " cliente(s) fiéis",
        viu: "Estes clientes compraram 2 vezes ou mais nos últimos 90 dias.",
        sugestao: "Trate como VIP: agradeça, ofereça prioridade nas novidades ou um desconto de fidelidade.",
        itens: fieis.sort(function (a, b) { return b.peso - a.peso; }),
        acao: { texto: "Abrir Clientes", view: "clientes" }
      });
    }

    // 5) Melhor dia da semana (precisa de pelo menos 5 vendas em 90 dias)
    if (vendas.length >= 5) {
      const nomesDias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
      const porDia = [0, 0, 0, 0, 0, 0, 0];
      let totalGeral = 0;
      vendas.forEach(function (v) {
        porDia[new Date(v.created_at).getDay()] += Number(v.total);
        totalGeral += Number(v.total);
      });
      const melhor = porDia.indexOf(Math.max.apply(null, porDia));
      if (totalGeral > 0) {
        insights.push({
          prio: "oportunidade",
          tag: "Vendas",
          titulo: "Seu melhor dia é " + nomesDias[melhor],
          viu: "Nos últimos 90 dias, " + nomesDias[melhor] + " somou " + moeda(porDia[melhor]) +
            " (" + Math.round(100 * porDia[melhor] / totalGeral) + "% do faturamento), com base em " + vendas.length + " vendas.",
          sugestao: "Programe posts, lançamentos e promoções para a véspera e o próprio dia.",
          itens: []
        });
      }
    }

    document.getElementById("puQtd").textContent = String(insights.length);
    document.getElementById("puAtualizado").textContent =
      "Atualizado às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    if (produtos.length === 0 && vendas.length === 0) {
      puMensagem("✦ Cadastre produtos e registre vendas para o Pulso começar a enxergar sua empresa.");
      return;
    }
    puDesenhar(insights);
  } catch (e) {
    console.error(e);
    puMensagem("Não foi possível analisar os dados: " + (e.message || e));
  }
}

document.querySelectorAll('[data-view="intelligence"]').forEach(function (botao) {
  botao.addEventListener("click", carregarPulso);
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) limparPulso();
  });
});

limparPulso();
// FIM DA PARTE 9

// ===== PARTE 10: Assinatura da fundadora =====
const NOME_FUNDADORA = "Vitória Gabrielly"; // troque aqui se quiser outro nome

const estiloAssinatura = document.createElement("style");
estiloAssinatura.textContent = `
  .assinatura-menu {
    display: flex; align-items: center; gap: 10px;
    margin: 12px 8px 0; padding: 10px;
    border: 1px solid var(--border); border-radius: 12px;
    background: var(--bg);
  }
  .assinatura-icone {
    width: 30px; height: 30px; flex-shrink: 0; border-radius: 50%;
    display: grid; place-items: center;
    background: var(--text); color: #fff;
    font-family: var(--font-brand); font-size: 12px;
  }
  .assinatura-nome { font-size: 13px; font-weight: 600; line-height: 1.2; }
  .assinatura-cargo { font-size: 11px; color: var(--muted); letter-spacing: .04em; }
  .assinatura-login {
    margin-top: 18px; padding-top: 16px;
    border-top: 1px solid var(--border);
    text-align: center; font-size: 12px; color: var(--muted);
  }
  .assinatura-login strong { color: var(--text); font-weight: 600; }
`;
document.head.appendChild(estiloAssinatura);

// No menu lateral, abaixo do nome da empresa
const rodapeMenu = document.querySelector(".sidebar-foot");
if (rodapeMenu && !document.getElementById("assinaturaMenu")) {
  const caixa = document.createElement("div");
  caixa.id = "assinaturaMenu";
  caixa.className = "assinatura-menu";

  const icone = document.createElement("div");
  icone.className = "assinatura-icone";
  icone.textContent = NOME_FUNDADORA.trim().charAt(0).toUpperCase();

  const textos = document.createElement("div");
  const nome = document.createElement("p");
  nome.className = "assinatura-nome";
  nome.textContent = NOME_FUNDADORA;
  const cargo = document.createElement("p");
  cargo.className = "assinatura-cargo";
  cargo.textContent = "Fundadora · ARYA";
  textos.appendChild(nome);
  textos.appendChild(cargo);

  caixa.appendChild(icone);
  caixa.appendChild(textos);
  rodapeMenu.after(caixa);
}

// Na tela de login, no fim da caixa
const caixaLogin = document.querySelector(".auth-box");
if (caixaLogin && !document.getElementById("assinaturaLogin")) {
  const linha = document.createElement("p");
  linha.id = "assinaturaLogin";
  linha.className = "assinatura-login";
  const forte = document.createElement("strong");
  forte.textContent = NOME_FUNDADORA;
  linha.appendChild(document.createTextNode("Criado por "));
  linha.appendChild(forte);
  linha.appendChild(document.createTextNode(" · Fundadora da ARYA"));
  caixaLogin.appendChild(linha);
}
// FIM DA PARTE 10

// ===== PARTE 11: Configurações (empresa, perfil e senha) =====
titulos.configuracoes = "Configurações";

const cfgView = document.createElement("section");
cfgView.className = "view";
cfgView.id = "view-configuracoes";
cfgView.innerHTML = `
  <div class="cfg-grade">
    <article class="card">
      <div class="card-head"><h2>Empresa</h2></div>
      <div class="field">
        <label for="cfgEmpresa">Nome da empresa</label>
        <input id="cfgEmpresa" type="text" placeholder="Nome da sua empresa" />
      </div>
      <p class="form-error" id="cfgEmpresaErro" role="alert"></p>
      <button class="btn" id="btnSalvarEmpresa" type="button">Salvar empresa</button>
    </article>

    <article class="card">
      <div class="card-head"><h2>Seu perfil</h2><span class="badge" id="cfgCargo">—</span></div>
      <div class="field">
        <label for="cfgNome">Seu nome</label>
        <input id="cfgNome" type="text" placeholder="Como você quer ser chamada" />
      </div>
      <div class="field">
        <label for="cfgEmail">E-mail de acesso</label>
        <input id="cfgEmail" type="email" disabled />
      </div>
      <p class="form-error" id="cfgNomeErro" role="alert"></p>
      <button class="btn" id="btnSalvarNome" type="button">Salvar perfil</button>
    </article>

    <article class="card">
      <div class="card-head"><h2>Segurança</h2></div>
      <div class="field">
        <label for="cfgSenha">Nova senha</label>
        <input id="cfgSenha" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
      </div>
      <div class="field">
        <label for="cfgSenha2">Confirmar nova senha</label>
        <input id="cfgSenha2" type="password" autocomplete="new-password" placeholder="Repita a senha" />
      </div>
      <p class="form-error" id="cfgSenhaErro" role="alert"></p>
      <button class="btn" id="btnSalvarSenha" type="button">Trocar senha</button>
    </article>
  </div>
`;
document.querySelector(".main").appendChild(cfgView);

const estiloCfg = document.createElement("style");
estiloCfg.textContent = `
  .cfg-grade { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; align-items: start; }
  .cfg-grade .card:last-child { grid-column: 1 / -1; max-width: calc(50% - 8px); }
  .field input:disabled { background: var(--surface-2); color: var(--muted); }
  #btnCfgTopo { display: none; }
  @media (max-width: 900px) {
    .cfg-grade { grid-template-columns: 1fr; }
    .cfg-grade .card:last-child { max-width: none; }
  }
  @media (max-width: 768px) {
    #btnCfgTopo { display: inline-flex; }
  }
`;
document.head.appendChild(estiloCfg);

// Item no menu lateral
const navMenu = document.querySelector(".nav");
if (navMenu && !document.getElementById("navConfiguracoes")) {
  const item = document.createElement("button");
  item.id = "navConfiguracoes";
  item.type = "button";
  item.className = "nav-item";
  item.dataset.view = "configuracoes";
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.textContent = "⚙";
  item.appendChild(ico);
  item.appendChild(document.createTextNode("Configurações"));
  navMenu.appendChild(item);
}

// Botão no topo (aparece só em telas estreitas)
const topoBarra = document.querySelector(".topbar");
if (topoBarra && !document.getElementById("btnCfgTopo")) {
  const botaoTopo = document.createElement("button");
  botaoTopo.id = "btnCfgTopo";
  botaoTopo.type = "button";
  botaoTopo.className = "btn btn-ghost";
  botaoTopo.dataset.view = "configuracoes";
  botaoTopo.textContent = "⚙";
  botaoTopo.setAttribute("aria-label", "Configurações");
  topoBarra.appendChild(botaoTopo);
}

const nomesCargo = { owner: "Dona / Dono", admin: "Administrador", seller: "Vendedor", member: "Membro" };
const inCfgEmpresa = document.getElementById("cfgEmpresa");
const inCfgNome = document.getElementById("cfgNome");
const inCfgEmail = document.getElementById("cfgEmail");
const inCfgSenha = document.getElementById("cfgSenha");
const inCfgSenha2 = document.getElementById("cfgSenha2");
let cfgEmpresaId = null;

function cfgBotao(id, ocupado, textoOcupado, textoNormal) {
  const b = document.getElementById(id);
  b.disabled = ocupado;
  b.textContent = ocupado ? textoOcupado : textoNormal;
}

function limparConfiguracoes() {
  cfgEmpresaId = null;
  inCfgEmpresa.value = "";
  inCfgNome.value = "";
  inCfgEmail.value = "";
  inCfgSenha.value = "";
  inCfgSenha2.value = "";
  document.getElementById("cfgCargo").textContent = "—";
  ["cfgEmpresaErro", "cfgNomeErro", "cfgSenhaErro"].forEach(function (id) {
    document.getElementById(id).textContent = "";
  });
}

async function carregarConfiguracoes() {
  try {
    const cliente = await iniciarSupabase();
    const usuario = await cliente.auth.getUser();
    if (usuario.error || !usuario.data.user) {
      limparConfiguracoes();
      return;
    }

    const perfil = await cliente
      .from("profiles")
      .select("full_name, role, companies(id, name)")
      .eq("id", usuario.data.user.id)
      .maybeSingle();
    if (perfil.error) throw perfil.error;

    inCfgEmail.value = usuario.data.user.email || "";
    if (perfil.data) {
      inCfgNome.value = perfil.data.full_name || "";
      document.getElementById("cfgCargo").textContent =
        nomesCargo[perfil.data.role] || perfil.data.role || "—";
      if (perfil.data.companies) {
        cfgEmpresaId = perfil.data.companies.id;
        inCfgEmpresa.value = perfil.data.companies.name || "";
      }
    }
  } catch (e) {
    console.error(e);
    avisar("Não foi possível carregar as configurações: " + (e.message || e));
  }
}

async function salvarEmpresa() {
  const erro = document.getElementById("cfgEmpresaErro");
  erro.textContent = "";
  const nome = inCfgEmpresa.value.trim();
  if (nome.length < 2) {
    erro.textContent = "Informe o nome da empresa (mínimo 2 letras).";
    return;
  }
  if (!cfgEmpresaId) {
    erro.textContent = "Empresa não encontrada. Atualize a página.";
    return;
  }

  cfgBotao("btnSalvarEmpresa", true, "Salvando...", "Salvar empresa");
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente
      .from("companies")
      .update({ name: nome })
      .eq("id", cfgEmpresaId)
      .select("name");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) {
      throw new Error("Só a dona/dono ou um administrador pode alterar a empresa.");
    }
    document.querySelector(".sidebar-foot").textContent = resposta.data[0].name;
    avisar("Empresa atualizada: " + resposta.data[0].name);
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    cfgBotao("btnSalvarEmpresa", false, "", "Salvar empresa");
  }
}

async function salvarNome() {
  const erro = document.getElementById("cfgNomeErro");
  erro.textContent = "";
  const nome = inCfgNome.value.trim();
  if (nome.length < 2) {
    erro.textContent = "Informe o seu nome (mínimo 2 letras).";
    return;
  }

  cfgBotao("btnSalvarNome", true, "Salvando...", "Salvar perfil");
  try {
    const cliente = await iniciarSupabase();
    const usuario = await cliente.auth.getUser();
    if (usuario.error || !usuario.data.user) throw new Error("Sessão inválida. Entre novamente.");

    const resposta = await cliente
      .from("profiles")
      .update({ full_name: nome })
      .eq("id", usuario.data.user.id)
      .select("full_name");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) throw new Error("Não foi possível salvar o perfil.");
    avisar("Perfil atualizado.");
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    cfgBotao("btnSalvarNome", false, "", "Salvar perfil");
  }
}

async function salvarSenha() {
  const erro = document.getElementById("cfgSenhaErro");
  erro.textContent = "";
  if (inCfgSenha.value.length < 8) {
    erro.textContent = "A nova senha precisa ter pelo menos 8 caracteres.";
    return;
  }
  if (inCfgSenha.value !== inCfgSenha2.value) {
    erro.textContent = "As senhas não são iguais.";
    return;
  }

  cfgBotao("btnSalvarSenha", true, "Trocando...", "Trocar senha");
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.auth.updateUser({ password: inCfgSenha.value });
    if (resposta.error) throw resposta.error;
    inCfgSenha.value = "";
    inCfgSenha2.value = "";
    avisar("Senha trocada com sucesso.");
  } catch (e) {
    console.error(e);
    const msg = e && e.message ? e.message : String(e);
    erro.textContent = /different from the old/i.test(msg)
      ? "A nova senha precisa ser diferente da atual."
      : "Não foi possível trocar a senha: " + msg;
  } finally {
    cfgBotao("btnSalvarSenha", false, "", "Trocar senha");
  }
}

document.getElementById("btnSalvarEmpresa").addEventListener("click", salvarEmpresa);
document.getElementById("btnSalvarNome").addEventListener("click", salvarNome);
document.getElementById("btnSalvarSenha").addEventListener("click", salvarSenha);

document.querySelectorAll('[data-view="configuracoes"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela("configuracoes");
    carregarConfiguracoes();
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) limparConfiguracoes();
  });
});
// FIM DA PARTE 11

// ===== PARTE 12: Fornecedores (banco real) =====
titulos.fornecedores = "Fornecedores";

const foView = document.createElement("section");
foView.className = "view";
foView.id = "view-fornecedores";
foView.innerHTML = `
  <article class="card wide">
    <div class="card-head">
      <h2>Fornecedores</h2>
      <button class="btn" id="btnNovoFornecedor" type="button">+ Novo fornecedor</button>
    </div>

    <form class="form-panel" id="formFornecedor" hidden novalidate>
      <h3 id="tituloFormFornecedor">Novo fornecedor</h3>
      <div class="field">
        <label for="foNome">Nome</label>
        <input id="foNome" type="text" placeholder="Ex.: Malharia Silva" />
      </div>
      <div class="field-row">
        <div class="field">
          <label for="foTelefone">Telefone / WhatsApp</label>
          <input id="foTelefone" type="tel" inputmode="tel" placeholder="(11) 99999-9999" />
        </div>
        <div class="field">
          <label for="foEmail">E-mail</label>
          <input id="foEmail" type="email" placeholder="contato@fornecedor.com" />
        </div>
      </div>
      <div class="field">
        <label for="foNotas">Observações</label>
        <input id="foNotas" type="text" placeholder="Ex.: entrega em 5 dias, pedido mínimo R$ 300" />
      </div>
      <p class="form-error" id="foErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnSalvarFornecedor" type="submit">Salvar</button>
        <button class="btn btn-ghost" id="btnCancelarFornecedor" type="button">Cancelar</button>
      </div>
    </form>

    <div class="search-row">
      <input id="foBusca" type="search" placeholder="Pesquisar por nome..." />
    </div>

    <div id="listaFornecedores" class="list">
      <div class="empty">Os fornecedores aparecerão aqui.</div>
    </div>
  </article>
`;
document.querySelector(".main").appendChild(foView);

// Item no menu lateral, logo depois de Produtos
const navMenuFo = document.querySelector(".nav");
if (navMenuFo && !document.getElementById("navFornecedores")) {
  const item = document.createElement("button");
  item.id = "navFornecedores";
  item.type = "button";
  item.className = "nav-item";
  item.dataset.view = "fornecedores";
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.textContent = "▤";
  item.appendChild(ico);
  item.appendChild(document.createTextNode("Fornecedores"));
  const depoisDe = navMenuFo.querySelector('[data-view="produtos"]');
  if (depoisDe) depoisDe.after(item);
  else navMenuFo.appendChild(item);
}

const formFornecedor = document.getElementById("formFornecedor");
const listaFornecedoresEl = document.getElementById("listaFornecedores");
const foBuscaEl = document.getElementById("foBusca");
const btnSalvarFornecedor = document.getElementById("btnSalvarFornecedor");
const tituloFormFornecedor = document.getElementById("tituloFormFornecedor");
const foErroEl = document.getElementById("foErro");
const inFoNome = document.getElementById("foNome");
const inFoTelefone = document.getElementById("foTelefone");
const inFoEmail = document.getElementById("foEmail");
const inFoNotas = document.getElementById("foNotas");

let fornecedoresCache = [];
let fornecedorEditandoId = null;
let confirmandoFornecedorId = null;

function foWhats(telefone, nomeFornecedor) {
  let d = String(telefone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (d.length < 12) return null;
  const empresa = document.querySelector(".sidebar-foot").textContent.trim();
  const msg = "Olá, " + nomeFornecedor + "! Aqui é da " + empresa +
    ". Gostaria de fazer um pedido de reposição. Pode me enviar a disponibilidade e os valores?";
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(msg);
}

function mostrarMensagemFornecedores(texto) {
  listaFornecedoresEl.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  listaFornecedoresEl.appendChild(aviso);
}

function abrirFormFornecedor(f) {
  foErroEl.textContent = "";
  fornecedorEditandoId = f ? f.id : null;
  inFoNome.value = f ? f.name : "";
  inFoTelefone.value = f && f.phone ? f.phone : "";
  inFoEmail.value = f && f.email ? f.email : "";
  inFoNotas.value = f && f.notes ? f.notes : "";
  tituloFormFornecedor.textContent = f ? "Editar fornecedor" : "Novo fornecedor";
  btnSalvarFornecedor.textContent = f ? "Salvar alterações" : "Salvar";
  formFornecedor.hidden = false;
  formFornecedor.scrollIntoView({ behavior: "smooth", block: "start" });
  inFoNome.focus();
}

function fecharFormFornecedor() {
  fornecedorEditandoId = null;
  formFornecedor.reset();
  foErroEl.textContent = "";
  tituloFormFornecedor.textContent = "Novo fornecedor";
  btnSalvarFornecedor.textContent = "Salvar";
  formFornecedor.hidden = true;
}

function desenharFornecedores() {
  const termo = foBuscaEl.value.trim().toLowerCase();
  const filtrados = fornecedoresCache.filter(function (f) {
    return f.name.toLowerCase().includes(termo);
  });

  if (filtrados.length === 0) {
    mostrarMensagemFornecedores(
      fornecedoresCache.length === 0
        ? "Nenhum fornecedor cadastrado ainda."
        : "Nenhum fornecedor encontrado para essa pesquisa."
    );
    return;
  }

  listaFornecedoresEl.innerHTML = "";
  filtrados.forEach(function (f) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = f.name;
    const contato = document.createElement("p");
    contato.className = "item-sub";
    const partes = [f.phone, f.email].filter(Boolean);
    contato.textContent = partes.length ? partes.join(" · ") : "Sem contato";
    info.appendChild(nome);
    info.appendChild(contato);
    if (f.notes) {
      const notas = document.createElement("p");
      notas.className = "item-sub";
      notas.textContent = f.notes;
      info.appendChild(notas);
    }

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoFornecedorId === f.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirFornecedor(f.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoFornecedorId = null;
        desenharFornecedores();
      }));
    } else {
      const link = foWhats(f.phone, f.name);
      if (link) {
        const a = document.createElement("a");
        a.className = "btn btn-small";
        a.href = link;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "Pedir no WhatsApp";
        acoes.appendChild(a);
      }
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoFornecedorId = null;
        abrirFormFornecedor(f);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoFornecedorId = f.id;
        desenharFornecedores();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaFornecedoresEl.appendChild(linha);
  });
}

async function carregarFornecedores() {
  mostrarMensagemFornecedores("Carregando fornecedores...");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      mostrarMensagemFornecedores("Entre na sua conta para ver os fornecedores.");
      return;
    }

    const resposta = await cliente
      .from("suppliers")
      .select("id, name, phone, email, notes, created_at")
      .order("name", { ascending: true });
    if (resposta.error) throw resposta.error;

    fornecedoresCache = resposta.data || [];
    confirmandoFornecedorId = null;
    desenharFornecedores();
  } catch (e) {
    console.error(e);
    mostrarMensagemFornecedores("Não foi possível carregar os fornecedores: " + (e.message || e));
  }
}

async function excluirFornecedor(id) {
  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.from("suppliers").delete().eq("id", id).select("id");
    if (resposta.error) throw resposta.error;
    if (!resposta.data || resposta.data.length === 0) {
      throw new Error("Sem permissão para excluir (só dono ou admin) ou fornecedor não encontrado.");
    }
    confirmandoFornecedorId = null;
    avisar("Fornecedor excluído.");
    await carregarFornecedores();
  } catch (e) {
    console.error(e);
    confirmandoFornecedorId = null;
    avisar("Não foi possível excluir: " + (e.message || e));
    desenharFornecedores();
  }
}

formFornecedor.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  foErroEl.textContent = "";

  const nome = inFoNome.value.trim();
  const telefone = inFoTelefone.value.trim();
  const email = inFoEmail.value.trim();
  const notas = inFoNotas.value.trim();

  if (nome.length < 2) {
    foErroEl.textContent = "Informe o nome do fornecedor (mínimo 2 letras).";
    return;
  }
  if (email && !emailValido(email)) {
    foErroEl.textContent = "E-mail do fornecedor inválido.";
    return;
  }

  btnSalvarFornecedor.disabled = true;
  btnSalvarFornecedor.textContent = "Salvando...";

  try {
    const cliente = await iniciarSupabase();
    const dados = {
      name: nome,
      phone: telefone || null,
      email: email || null,
      notes: notas || null
    };
    const editando = Boolean(fornecedorEditandoId);
    let resposta;

    if (editando) {
      resposta = await cliente
        .from("suppliers")
        .update(dados)
        .eq("id", fornecedorEditandoId)
        .select()
        .single();
    } else {
      dados.company_id = await obterEmpresaId();
      resposta = await cliente
        .from("suppliers")
        .insert(dados)
        .select()
        .single();
    }
    if (resposta.error) throw resposta.error;

    fecharFormFornecedor();
    avisar((editando ? "Fornecedor atualizado: " : "Fornecedor salvo: ") + resposta.data.name);
    await carregarFornecedores();
  } catch (e) {
    console.error(e);
    foErroEl.textContent = "Não foi possível salvar: " + (e.message || e);
  } finally {
    btnSalvarFornecedor.disabled = false;
    btnSalvarFornecedor.textContent = fornecedorEditandoId ? "Salvar alterações" : "Salvar";
  }
});

document.getElementById("btnNovoFornecedor").addEventListener("click", function () {
  abrirFormFornecedor(null);
});
document.getElementById("btnCancelarFornecedor").addEventListener("click", fecharFormFornecedor);
foBuscaEl.addEventListener("input", desenharFornecedores);

document.querySelectorAll('[data-view="fornecedores"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela("fornecedores");
    carregarFornecedores();
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      fornecedoresCache = [];
      confirmandoFornecedorId = null;
      fecharFormFornecedor();
      foBuscaEl.value = "";
      mostrarMensagemFornecedores("Os fornecedores aparecerão aqui.");
    }
  });
});
// FIM DA PARTE 12

// ===== PARTE 13: Histórico do cliente =====
const painelHistorico = document.createElement("div");
painelHistorico.className = "form-panel";
painelHistorico.id = "painelHistorico";
painelHistorico.hidden = true;
painelHistorico.innerHTML = `
  <div class="card-head" style="margin-bottom:12px;">
    <h3 id="hiTitulo" style="margin:0;">Histórico</h3>
    <button class="btn btn-ghost btn-small" id="btnFecharHistorico" type="button">Fechar</button>
  </div>
  <div class="hi-stats">
    <div><p class="label">Total gasto</p><p class="hi-valor" id="hiTotal">—</p></div>
    <div><p class="label">Compras</p><p class="hi-valor" id="hiQtd">—</p></div>
    <div><p class="label">Ticket médio</p><p class="hi-valor" id="hiTicket">—</p></div>
    <div><p class="label">Última compra</p><p class="hi-valor" id="hiUltima">—</p></div>
  </div>
  <p class="item-sub" id="hiFavoritos" style="margin:14px 0 4px;"></p>
  <h3 style="margin-top:14px;">Compras</h3>
  <div id="hiLista" class="list"></div>
`;
formCliente.after(painelHistorico);

const estiloHistorico = document.createElement("style");
estiloHistorico.textContent = `
  .hi-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .hi-stats > div { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
  .hi-valor { font-size: 20px; font-weight: 600; letter-spacing: -.02em; margin-top: 4px; font-variant-numeric: tabular-nums; }
  @media (max-width: 700px) { .hi-stats { grid-template-columns: repeat(2, 1fr); } }
`;
document.head.appendChild(estiloHistorico);

function hiMensagem(texto) {
  const lista = document.getElementById("hiLista");
  lista.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  lista.appendChild(aviso);
}

function fecharHistorico() {
  painelHistorico.hidden = true;
}

async function abrirHistorico(c) {
  fecharFormulario();
  painelHistorico.hidden = false;
  document.getElementById("hiTitulo").textContent = "Histórico: " + c.name;
  ["hiTotal", "hiQtd", "hiTicket", "hiUltima"].forEach(function (id) {
    document.getElementById(id).textContent = "—";
  });
  document.getElementById("hiFavoritos").textContent = "";
  hiMensagem("Carregando compras...");
  painelHistorico.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    const cliente = await iniciarSupabase();
    const vendasResp = await cliente
      .from("sales")
      .select("id, total, status, payment_method, created_at")
      .eq("customer_id", c.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (vendasResp.error) throw vendasResp.error;
    const vendas = vendasResp.data || [];

    if (vendas.length === 0) {
      document.getElementById("hiQtd").textContent = "0";
      hiMensagem("Este cliente ainda não tem compras registradas.");
      return;
    }

    const itensResp = await cliente
      .from("sale_items")
      .select("sale_id, product_name, quantity")
      .in("sale_id", vendas.map(function (v) { return v.id; }));
    if (itensResp.error) throw itensResp.error;

    const itensPorVenda = {};
    (itensResp.data || []).forEach(function (i) {
      if (!itensPorVenda[i.sale_id]) itensPorVenda[i.sale_id] = [];
      itensPorVenda[i.sale_id].push(i);
    });

    // Resumo (sem as canceladas)
    const validas = vendas.filter(function (v) { return v.status !== "cancelled"; });
    const total = validas.reduce(function (s, v) { return s + Number(v.total); }, 0);
    document.getElementById("hiTotal").textContent = moeda(total);
    document.getElementById("hiQtd").textContent = String(validas.length);
    document.getElementById("hiTicket").textContent = validas.length ? moeda(total / validas.length) : "—";

    if (validas.length) {
      const ultima = new Date(validas[0].created_at);
      ultima.setHours(0, 0, 0, 0);
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const dias = Math.round((hoje - ultima) / 86400000);
      document.getElementById("hiUltima").textContent =
        dias === 0 ? "Hoje" : dias === 1 ? "Ontem" : "Há " + dias + " dias";
    }

    // Favoritos
    const contagem = {};
    validas.forEach(function (v) {
      (itensPorVenda[v.id] || []).forEach(function (i) {
        contagem[i.product_name] = (contagem[i.product_name] || 0) + i.quantity;
      });
    });
    const favoritos = Object.keys(contagem)
      .sort(function (a, b) { return contagem[b] - contagem[a]; })
      .slice(0, 3);
    if (favoritos.length) {
      document.getElementById("hiFavoritos").textContent =
        "✦ Favoritos: " + favoritos.map(function (n) { return n + " (" + contagem[n] + ")"; }).join(" · ");
    }

    // Lista de compras
    const lista = document.getElementById("hiLista");
    lista.innerHTML = "";
    vendas.forEach(function (v) {
      const cancelada = v.status === "cancelled";
      const linha = document.createElement("div");
      linha.className = "list-item";
      if (cancelada) linha.style.opacity = "0.55";

      const info = document.createElement("div");
      const titulo = document.createElement("p");
      titulo.className = "item-title";
      titulo.textContent = moeda(v.total) + (cancelada ? " · Cancelada" : "");
      if (cancelada) titulo.style.textDecoration = "line-through";

      const sub = document.createElement("p");
      sub.className = "item-sub";
      sub.textContent = new Date(v.created_at).toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
      }) + " · " + (nomesPagamento[v.payment_method] || v.payment_method);

      const itens = document.createElement("p");
      itens.className = "item-sub";
      const lst = itensPorVenda[v.id] || [];
      itens.textContent = lst.length
        ? lst.map(function (i) { return i.quantity + "× " + i.product_name; }).join(", ")
        : "Sem itens";

      info.appendChild(titulo);
      info.appendChild(sub);
      info.appendChild(itens);
      linha.appendChild(info);
      lista.appendChild(linha);
    });
  } catch (e) {
    console.error(e);
    hiMensagem("Não foi possível carregar o histórico: " + (e.message || e));
  }
}

document.getElementById("btnFecharHistorico").addEventListener("click", fecharHistorico);
btnNovoCliente.addEventListener("click", fecharHistorico);

// Nova versão da lista de clientes, com o botão Histórico (substitui a anterior)
function desenharClientes() {
  const termo = clBuscaEl.value.trim().toLowerCase();
  const filtrados = clientesCache.filter(function (c) {
    return c.name.toLowerCase().includes(termo);
  });

  if (filtrados.length === 0) {
    mostrarMensagemLista(
      clientesCache.length === 0
        ? "Nenhum cliente cadastrado ainda."
        : "Nenhum cliente encontrado para essa pesquisa."
    );
    return;
  }

  listaClientesEl.innerHTML = "";

  filtrados.forEach(function (c) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = c.name;
    const contato = document.createElement("p");
    contato.className = "item-sub";
    const partes = [c.phone, c.email].filter(Boolean);
    contato.textContent = partes.length ? partes.join(" · ") : "Sem contato";
    info.appendChild(nome);
    info.appendChild(contato);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoId === c.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirCliente(c.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        desenharClientes();
      }));
    } else {
      acoes.appendChild(criarBotao("Histórico", "btn btn-small", function () {
        confirmandoId = null;
        abrirHistorico(c);
      }));
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        fecharHistorico();
        abrirFormulario(c);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoId = c.id;
        desenharClientes();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaClientesEl.appendChild(linha);
  });
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) fecharHistorico();
  });
});
// FIM DA PARTE 13

// ===== PARTE 14: Relatórios completos =====
titulos.relatorios = "Relatórios";
const RL_DIA = 86400000;

const rlView = document.createElement("section");
rlView.className = "view";
rlView.id = "view-relatorios";
rlView.innerHTML = `
  <div class="rl-periodos" id="rlPeriodos">
    <button type="button" data-p="7">7 dias</button>
    <button type="button" data-p="30">30 dias</button>
    <button type="button" data-p="90">90 dias</button>
    <button type="button" data-p="mes">Este mês</button>
    <button type="button" data-p="mespassado">Mês passado</button>
    <button type="button" data-p="ano">Este ano</button>
  </div>

  <div class="grid-4">
    <article class="card"><p class="label">Faturamento</p><p class="value" id="rlFat">—</p><p class="hint" id="rlFatComp"></p></article>
    <article class="card"><p class="label">Lucro bruto</p><p class="value" id="rlLucro">—</p><p class="hint">Faturamento − custo dos produtos</p></article>
    <article class="card"><p class="label">Margem</p><p class="value" id="rlMargem">—</p><p class="hint">Quanto sobra de cada venda</p></article>
    <article class="card"><p class="label">Vendas</p><p class="value" id="rlVendas">—</p><p class="hint">Concluídas no período</p></article>
  </div>
  <div class="grid-4 rl-grid2">
    <article class="card"><p class="label">Ticket médio</p><p class="value" id="rlTicket">—</p><p class="hint">Valor médio por venda</p></article>
    <article class="card"><p class="label">Itens vendidos</p><p class="value" id="rlItens">—</p><p class="hint">Unidades</p></article>
    <article class="card"><p class="label">Descontos</p><p class="value" id="rlDesc">—</p><p class="hint">Total concedido</p></article>
    <article class="card"><p class="label">Cancelamentos</p><p class="value" id="rlCanc">—</p><p class="hint" id="rlCancValor"></p></article>
  </div>

  <article class="card" style="margin-bottom:16px;">
    <div class="card-head"><h2 id="rlGraficoTitulo">Faturamento</h2><p class="item-sub" id="rlPeriodoTexto"></p></div>
    <div id="rlGrafico" class="rl-grafico"></div>
  </article>

  <div class="db-duas">
    <article class="card">
      <div class="card-head"><h2>Formas de pagamento</h2></div>
      <div id="rlPagamentos" class="list"></div>
    </article>
    <article class="card">
      <div class="card-head"><h2>Produtos que mais dão lucro</h2></div>
      <div id="rlTopLucro" class="list"></div>
    </article>
  </div>
  <p class="hint" style="margin-top:14px;">Lucro bruto não inclui despesas como aluguel, salários e taxas. Vendas canceladas não entram nas contas.</p>
`;
document.querySelector(".main").appendChild(rlView);

const estiloRelatorios = document.createElement("style");
estiloRelatorios.textContent = `
  .rl-periodos { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 18px; }
  .rl-periodos button {
    padding: 7px 14px; border-radius: 999px; font-size: 13px; font-weight: 500;
    background: var(--surface); border: 1px solid var(--border); color: var(--muted);
    transition: background .15s ease, color .15s ease;
  }
  .rl-periodos button.ativo { background: var(--text); border-color: var(--text); color: #fff; }
  .rl-grid2 .card:first-child { background: var(--surface); border-color: var(--border); color: var(--text); }
  .rl-grid2 .card:first-child .label { color: var(--muted); }
  .rl-grid2 .card:first-child .hint { color: var(--subtle); }
  .rl-grafico { display: flex; align-items: flex-end; gap: 4px; height: 230px; padding-top: 8px; }
  .rl-col { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; }
  .rl-barra { width: 100%; max-width: 48px; min-height: 3px; background: var(--text); border-radius: 6px 6px 3px 3px; transition: height .5s ease; }
  .rl-barra.vazia { background: var(--border); }
  .rl-val { font-size: 10px; font-weight: 600; color: var(--muted); white-space: nowrap; }
  .rl-rot { font-size: 11px; color: var(--muted); white-space: nowrap; text-transform: capitalize; }
  .rl-pos { color: var(--success); }
  .rl-neg { color: var(--danger); }
`;
document.head.appendChild(estiloRelatorios);

// Item no menu, logo depois de Vendas
const navMenuRl = document.querySelector(".nav");
if (navMenuRl && !document.getElementById("navRelatorios")) {
  const item = document.createElement("button");
  item.id = "navRelatorios";
  item.type = "button";
  item.className = "nav-item";
  item.dataset.view = "relatorios";
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.textContent = "▥";
  item.appendChild(ico);
  item.appendChild(document.createTextNode("Relatórios"));
  const depoisDe = navMenuRl.querySelector('[data-view="vendas"]');
  if (depoisDe) depoisDe.after(item);
  else navMenuRl.appendChild(item);
}

let rlPeriodoAtual = "30";

function rlSomaDias(data, n) {
  const d = new Date(data);
  d.setDate(d.getDate() + n);
  return d;
}

function rlPeriodo(codigo) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const amanha = rlSomaDias(hoje, 1);
  const a = hoje.getFullYear();
  const m = hoje.getMonth();
  if (codigo === "7") return { ini: rlSomaDias(hoje, -6), fim: amanha };
  if (codigo === "30") return { ini: rlSomaDias(hoje, -29), fim: amanha };
  if (codigo === "90") return { ini: rlSomaDias(hoje, -89), fim: amanha };
  if (codigo === "mes") return { ini: new Date(a, m, 1), fim: amanha };
  if (codigo === "mespassado") return { ini: new Date(a, m - 1, 1), fim: new Date(a, m, 1) };
  return { ini: new Date(a, 0, 1), fim: amanha };
}

function rlMontarGrupos(ini, fim) {
  const dias = Math.round((fim - ini) / RL_DIA);
  const grupos = [];
  let modo;
  if (dias <= 31) {
    modo = "dia";
    for (let d = new Date(ini); d < fim; d = rlSomaDias(d, 1)) {
      grupos.push({ inicio: new Date(d), rotulo: d.getDate() + "/" + (d.getMonth() + 1), valor: 0 });
    }
  } else if (dias <= 120) {
    modo = "semana";
    for (let d = new Date(ini); d < fim; d = rlSomaDias(d, 7)) {
      grupos.push({ inicio: new Date(d), rotulo: d.getDate() + "/" + (d.getMonth() + 1), valor: 0 });
    }
  } else {
    modo = "mes";
    for (let d = new Date(ini.getFullYear(), ini.getMonth(), 1); d < fim; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      grupos.push({
        inicio: new Date(d),
        rotulo: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
        valor: 0
      });
    }
  }
  return { modo: modo, grupos: grupos };
}

function rlAcharGrupo(grupos, data) {
  for (let i = grupos.length - 1; i >= 0; i--) {
    if (data >= grupos[i].inicio) return grupos[i];
  }
  return null;
}

function rlDesenharGrafico(grupos) {
  const el = document.getElementById("rlGrafico");
  el.innerHTML = "";
  const maximo = Math.max.apply(null, grupos.map(function (g) { return g.valor; }).concat([0]));
  const mostrarValor = grupos.length <= 12;
  const passo = Math.ceil(grupos.length / 10);

  grupos.forEach(function (g, i) {
    const col = document.createElement("div");
    col.className = "rl-col";
    col.title = g.rotulo + ": " + moeda(g.valor);

    const val = document.createElement("span");
    val.className = "rl-val";
    val.textContent = mostrarValor && g.valor > 0 ? moedaCurta(g.valor) : "";

    const barra = document.createElement("div");
    barra.className = "rl-barra" + (g.valor > 0 ? "" : " vazia");
    barra.style.height = (maximo > 0 ? Math.max(3, Math.round(160 * g.valor / maximo)) : 3) + "px";

    const rot = document.createElement("span");
    rot.className = "rl-rot";
    rot.textContent = g.rotulo;
    if (i % passo !== 0) rot.style.visibility = "hidden";

    col.appendChild(val);
    col.appendChild(barra);
    col.appendChild(rot);
    el.appendChild(col);
  });
}

function rlLista(id, linhas, vazio) {
  const lista = document.getElementById(id);
  lista.innerHTML = "";
  if (linhas.length === 0) {
    const aviso = document.createElement("div");
    aviso.className = "empty";
    aviso.textContent = vazio;
    lista.appendChild(aviso);
    return;
  }
  linhas.forEach(function (l) { dbLinha(lista, l.titulo, l.sub, l.pct); });
}

async function rlBuscarItens(cliente, ids) {
  let todos = [];
  for (let i = 0; i < ids.length; i += 150) {
    const r = await cliente
      .from("sale_items")
      .select("sale_id, product_name, quantity, total, unit_cost")
      .in("sale_id", ids.slice(i, i + 150));
    if (r.error) throw r.error;
    todos = todos.concat(r.data || []);
  }
  return todos;
}

function rlTexto(id, texto) {
  document.getElementById(id).textContent = texto;
}

async function carregarRelatorios() {
  document.querySelectorAll("#rlPeriodos button").forEach(function (b) {
    b.classList.toggle("ativo", b.dataset.p === rlPeriodoAtual);
  });

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const p = rlPeriodo(rlPeriodoAtual);
    const duracao = p.fim - p.ini;
    const antIni = new Date(p.ini.getTime() - duracao);

    const respostas = await Promise.all([
      cliente.from("sales")
        .select("id, total, discount, payment_method, status, created_at")
        .gte("created_at", p.ini.toISOString())
        .lt("created_at", p.fim.toISOString()),
      cliente.from("sales")
        .select("total")
        .gte("created_at", antIni.toISOString())
        .lt("created_at", p.ini.toISOString())
        .neq("status", "cancelled")
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    const todas = respostas[0].data || [];
    const validas = todas.filter(function (v) { return v.status !== "cancelled"; });
    const canceladas = todas.filter(function (v) { return v.status === "cancelled"; });
    const anterior = (respostas[1].data || []).reduce(function (s, v) { return s + Number(v.total); }, 0);

    const itens = validas.length ? await rlBuscarItens(cliente, validas.map(function (v) { return v.id; })) : [];

    // Indicadores
    const faturamento = validas.reduce(function (s, v) { return s + Number(v.total); }, 0);
    const custo = itens.reduce(function (s, i) { return s + Number(i.unit_cost) * i.quantity; }, 0);
    const lucro = faturamento - custo;
    const descontos = validas.reduce(function (s, v) { return s + Number(v.discount || 0); }, 0);
    const unidades = itens.reduce(function (s, i) { return s + i.quantity; }, 0);

    rlTexto("rlFat", moeda(faturamento));
    const comp = document.getElementById("rlFatComp");
    comp.className = "hint";
    if (anterior > 0) {
      const pct = Math.round(100 * (faturamento - anterior) / anterior);
      comp.textContent = (pct >= 0 ? "▲ " : "▼ ") + Math.abs(pct) + "% vs. período anterior";
    } else {
      comp.textContent = "Sem vendas no período anterior";
    }
    rlTexto("rlLucro", moeda(lucro));
    rlTexto("rlMargem", faturamento > 0 ? Math.round(100 * lucro / faturamento) + "%" : "—");
    rlTexto("rlVendas", String(validas.length));
    rlTexto("rlTicket", validas.length ? moeda(faturamento / validas.length) : "—");
    rlTexto("rlItens", String(unidades));
    rlTexto("rlDesc", moeda(descontos));
    rlTexto("rlCanc", String(canceladas.length));
    rlTexto("rlCancValor", canceladas.length
      ? moeda(canceladas.reduce(function (s, v) { return s + Number(v.total); }, 0)) + " cancelados"
      : "Nenhum cancelamento");

    // Gráfico
    const agrupado = rlMontarGrupos(p.ini, p.fim);
    validas.forEach(function (v) {
      const g = rlAcharGrupo(agrupado.grupos, new Date(v.created_at));
      if (g) g.valor += Number(v.total);
    });
    rlTexto("rlGraficoTitulo",
      "Faturamento por " + (agrupado.modo === "dia" ? "dia" : agrupado.modo === "semana" ? "semana" : "mês"));
    rlTexto("rlPeriodoTexto",
      p.ini.toLocaleDateString("pt-BR") + " a " + rlSomaDias(p.fim, -1).toLocaleDateString("pt-BR"));
    rlDesenharGrafico(agrupado.grupos);

    // Formas de pagamento
    const porPagamento = {};
    validas.forEach(function (v) {
      porPagamento[v.payment_method] = (porPagamento[v.payment_method] || 0) + Number(v.total);
    });
    const pagamentos = Object.keys(porPagamento)
      .sort(function (a, b) { return porPagamento[b] - porPagamento[a]; })
      .map(function (k) {
        const pct = faturamento > 0 ? Math.round(100 * porPagamento[k] / faturamento) : 0;
        return { titulo: (nomesPagamento[k] || k) + " · " + pct + "%", sub: moeda(porPagamento[k]), pct: pct };
      });
    rlLista("rlPagamentos", pagamentos, "Nenhuma venda no período.");

    // Produtos que mais dão lucro
    const porProduto = {};
    itens.forEach(function (i) {
      if (!porProduto[i.product_name]) porProduto[i.product_name] = { lucro: 0, qtd: 0 };
      porProduto[i.product_name].lucro += Number(i.total) - Number(i.unit_cost) * i.quantity;
      porProduto[i.product_name].qtd += i.quantity;
    });
    const ranking = Object.keys(porProduto)
      .sort(function (a, b) { return porProduto[b].lucro - porProduto[a].lucro; })
      .slice(0, 5);
    const maiorLucro = ranking.length ? Math.max(porProduto[ranking[0]].lucro, 1) : 1;
    rlLista("rlTopLucro", ranking.map(function (nome, i) {
      const r = porProduto[nome];
      return {
        titulo: (i + 1) + ". " + nome,
        sub: "Lucro " + moeda(r.lucro) + " · " + r.qtd + " un. vendidas",
        pct: Math.max(0, Math.round(100 * r.lucro / maiorLucro))
      };
    }), "Nenhuma venda no período.");
  } catch (e) {
    console.error(e);
    avisar("Não foi possível carregar os relatórios: " + (e.message || e));
  }
}

document.querySelectorAll("#rlPeriodos button").forEach(function (b) {
  b.addEventListener("click", function () {
    rlPeriodoAtual = b.dataset.p;
    carregarRelatorios();
  });
});

document.querySelectorAll('[data-view="relatorios"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela("relatorios");
    carregarRelatorios();
  });
});
// FIM DA PARTE 14

// ===== PARTE 15: Exportar planilhas (CSV) =====
const exCard = document.createElement("article");
exCard.className = "card";
exCard.style.marginTop = "16px";
exCard.innerHTML = `
  <div class="card-head"><h2>Exportar planilhas</h2></div>
  <p class="item-sub" style="margin-bottom:14px;">
    Baixe seus dados para abrir no Excel, Numbers ou Google Planilhas.
    As vendas seguem o período escolhido no topo desta tela.
  </p>
  <div class="form-actions">
    <button class="btn btn-ghost" type="button" data-exportar="clientes">Clientes</button>
    <button class="btn btn-ghost" type="button" data-exportar="produtos">Produtos</button>
    <button class="btn btn-ghost" type="button" data-exportar="vendas">Vendas do período</button>
    <button class="btn btn-ghost" type="button" data-exportar="fornecedores">Fornecedores</button>
  </div>
`;
rlView.appendChild(exCard);

function exCampo(valor) {
  if (valor === null || valor === undefined) return "";
  const texto = String(valor);
  if (/[";\n\r]/.test(texto)) return '"' + texto.replace(/"/g, '""') + '"';
  return texto;
}

function exNumero(valor) {
  return Number(valor || 0).toFixed(2).replace(".", ",");
}

function exData(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

function exBaixar(nomeArquivo, cabecalho, linhas) {
  const conteudo = [cabecalho].concat(linhas)
    .map(function (linha) { return linha.map(exCampo).join(";"); })
    .join("\r\n");
  // O "\uFEFF" faz o Excel reconhecer os acentos
  const arquivo = new Blob(["\uFEFF" + conteudo], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}

function exHoje() {
  return new Date().toLocaleDateString("sv-SE");
}

async function exportar(tipo, botao) {
  const textoOriginal = botao.textContent;
  botao.disabled = true;
  botao.textContent = "Gerando...";

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) throw new Error("Entre na sua conta para exportar.");

    if (tipo === "clientes") {
      const r = await cliente.from("customers")
        .select("name, phone, email, notes, created_at")
        .order("name", { ascending: true });
      if (r.error) throw r.error;
      exBaixar("arya-clientes-" + exHoje() + ".csv",
        ["Nome", "Telefone", "E-mail", "Observações", "Cadastrado em"],
        (r.data || []).map(function (c) {
          return [c.name, c.phone, c.email, c.notes, exData(c.created_at)];
        }));
      avisar((r.data || []).length + " cliente(s) exportado(s).");
    }

    if (tipo === "produtos") {
      const respostas = await Promise.all([
        cliente.from("products")
          .select("name, description, category_id, cost_price, sale_price, stock_quantity, min_stock")
          .order("name", { ascending: true }),
        cliente.from("categories").select("id, name")
      ]);
      respostas.forEach(function (r) { if (r.error) throw r.error; });
      const cats = {};
      (respostas[1].data || []).forEach(function (c) { cats[c.id] = c.name; });
      exBaixar("arya-produtos-" + exHoje() + ".csv",
        ["Produto", "Descrição", "Categoria", "Custo (R$)", "Preço de venda (R$)", "Margem (%)", "Estoque", "Estoque mínimo"],
        (respostas[0].data || []).map(function (p) {
          const venda = Number(p.sale_price);
          const margem = venda > 0 ? Math.round(100 * (venda - Number(p.cost_price)) / venda) : "";
          return [p.name, p.description, cats[p.category_id] || "Sem categoria",
            exNumero(p.cost_price), exNumero(p.sale_price), margem, p.stock_quantity, p.min_stock];
        }));
      avisar((respostas[0].data || []).length + " produto(s) exportado(s).");
    }

    if (tipo === "vendas") {
      const p = rlPeriodo(rlPeriodoAtual);
      const respostas = await Promise.all([
        cliente.from("sales")
          .select("id, customer_id, subtotal, discount, total, payment_method, status, notes, created_at")
          .gte("created_at", p.ini.toISOString())
          .lt("created_at", p.fim.toISOString())
          .order("created_at", { ascending: true }),
        cliente.from("customers").select("id, name")
      ]);
      respostas.forEach(function (r) { if (r.error) throw r.error; });
      const vendas = respostas[0].data || [];
      const nomesClientes = {};
      (respostas[1].data || []).forEach(function (c) { nomesClientes[c.id] = c.name; });

      const itensPorVenda = {};
      const ids = vendas.map(function (v) { return v.id; });
      for (let i = 0; i < ids.length; i += 150) {
        const r = await cliente.from("sale_items")
          .select("sale_id, product_name, quantity")
          .in("sale_id", ids.slice(i, i + 150));
        if (r.error) throw r.error;
        (r.data || []).forEach(function (it) {
          if (!itensPorVenda[it.sale_id]) itensPorVenda[it.sale_id] = [];
          itensPorVenda[it.sale_id].push(it.quantity + "x " + it.product_name);
        });
      }

      exBaixar("arya-vendas-" + p.ini.toLocaleDateString("sv-SE") + "-a-" + rlSomaDias(p.fim, -1).toLocaleDateString("sv-SE") + ".csv",
        ["Data", "Cliente", "Pagamento", "Status", "Subtotal (R$)", "Desconto (R$)", "Total (R$)", "Itens", "Observações"],
        vendas.map(function (v) {
          return [exData(v.created_at),
            v.customer_id ? (nomesClientes[v.customer_id] || "") : "Sem cliente",
            nomesPagamento[v.payment_method] || v.payment_method,
            v.status === "cancelled" ? "Cancelada" : "Concluída",
            exNumero(v.subtotal), exNumero(v.discount), exNumero(v.total),
            (itensPorVenda[v.id] || []).join(", "), v.notes];
        }));
      avisar(vendas.length + " venda(s) exportada(s).");
    }

    if (tipo === "fornecedores") {
      const r = await cliente.from("suppliers")
        .select("name, phone, email, notes, created_at")
        .order("name", { ascending: true });
      if (r.error) throw r.error;
      exBaixar("arya-fornecedores-" + exHoje() + ".csv",
        ["Fornecedor", "Telefone", "E-mail", "Observações", "Cadastrado em"],
        (r.data || []).map(function (f) {
          return [f.name, f.phone, f.email, f.notes, exData(f.created_at)];
        }));
      avisar((r.data || []).length + " fornecedor(es) exportado(s).");
    }
  } catch (e) {
    console.error(e);
    avisar("Não foi possível exportar: " + (e.message || e));
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

exCard.querySelectorAll("[data-exportar]").forEach(function (botao) {
  botao.addEventListener("click", function () {
    exportar(botao.dataset.exportar, botao);
  });
});
// FIM DA PARTE 15

// ===== PARTE 16: Orçamentos =====
titulos.orcamentos = "Orçamentos";

const ocView = document.createElement("section");
ocView.className = "view";
ocView.id = "view-orcamentos";
ocView.innerHTML = `
  <article class="card wide">
    <div class="card-head">
      <h2>Orçamentos</h2>
      <button class="btn" id="btnNovoOrcamento" type="button">+ Novo orçamento</button>
    </div>

    <div class="form-panel" id="painelOrcamento" hidden>
      <h3>Novo orçamento</h3>
      <div class="field">
        <label for="ocCliente">Cliente</label>
        <select id="ocCliente"><option value="">Sem cliente</option></select>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="ocProduto">Produto</label>
          <select id="ocProduto"><option value="">Escolha um produto</option></select>
        </div>
        <div class="field">
          <label for="ocQtd">Quantidade</label>
          <input id="ocQtd" type="text" inputmode="numeric" placeholder="1" />
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost btn-small" id="btnOcAdicionar" type="button">+ Adicionar item</button>
      </div>
      <div id="ocItens" class="list"><div class="empty">Nenhum produto adicionado.</div></div>
      <div class="field-row" style="margin-top:14px;">
        <div class="field">
          <label for="ocDesconto">Desconto (R$)</label>
          <input id="ocDesconto" type="text" inputmode="decimal" placeholder="0,00" />
        </div>
        <div class="field">
          <label for="ocValidade">Validade (dias)</label>
          <input id="ocValidade" type="text" inputmode="numeric" placeholder="7" />
        </div>
      </div>
      <div class="field">
        <label for="ocNotas">Observações</label>
        <input id="ocNotas" type="text" placeholder="Ex.: entrega em até 3 dias" />
      </div>
      <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; padding:14px 0; margin:6px 0 10px; border-top:1px solid var(--border);">
        <p class="item-sub" id="ocResumo">Subtotal R$ 0,00 · Desconto R$ 0,00</p>
        <div style="text-align:right;">
          <p class="label">Total</p>
          <p id="ocTotal" style="font-size:28px; font-weight:600; letter-spacing:-.03em;">R$ 0,00</p>
        </div>
      </div>
      <p class="form-error" id="ocErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnOcCriar" type="button">Criar orçamento</button>
        <button class="btn btn-ghost" id="btnOcFechar" type="button">Fechar</button>
      </div>
    </div>

    <div class="rl-periodos" id="ocFiltros" style="margin-bottom:8px;">
      <button type="button" data-f="ativos">Em andamento</button>
      <button type="button" data-f="todos">Todos</button>
      <button type="button" data-f="converted">Viraram venda</button>
      <button type="button" data-f="rejected">Recusados</button>
    </div>

    <div id="listaOrcamentos" class="list"><div class="empty">Os orçamentos aparecerão aqui.</div></div>
  </article>
`;
document.querySelector(".main").appendChild(ocView);

const estiloOrcamentos = document.createElement("style");
estiloOrcamentos.textContent = `
  .oc-status { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: .04em;
    border-radius: 999px; padding: 2px 10px; margin-left: 8px; vertical-align: middle;
    border: 1px solid var(--border); color: var(--muted); }
  .oc-status.sent { color: #2563eb; border-color: #bfdbfe; }
  .oc-status.accepted { color: var(--success); border-color: #bbf7d0; }
  .oc-status.rejected { color: var(--danger); border-color: #fecaca; }
  .oc-status.converted { color: #fff; background: var(--text); border-color: var(--text); }
  .oc-status.vencido { color: #d97706; border-color: #fde68a; }
  .oc-converter { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .oc-converter select { padding: 6px 10px; border: 1px solid var(--border); border-radius: 8px;
    background: var(--surface); font: inherit; font-size: 13px; }
`;
document.head.appendChild(estiloOrcamentos);

// Item no menu, logo depois de Vendas
const navMenuOc = document.querySelector(".nav");
if (navMenuOc && !document.getElementById("navOrcamentos")) {
  const item = document.createElement("button");
  item.id = "navOrcamentos";
  item.type = "button";
  item.className = "nav-item";
  item.dataset.view = "orcamentos";
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.textContent = "◇";
  item.appendChild(ico);
  item.appendChild(document.createTextNode("Orçamentos"));
  const depoisDe = navMenuOc.querySelector('[data-view="vendas"]');
  if (depoisDe) depoisDe.after(item);
  else navMenuOc.appendChild(item);
}

const OC_STATUS = {
  open: "Aberto", sent: "Enviado", accepted: "Aceito", rejected: "Recusado", converted: "Virou venda"
};

const selOcCliente = document.getElementById("ocCliente");
const selOcProduto = document.getElementById("ocProduto");
const inOcQtd = document.getElementById("ocQtd");
const inOcDesconto = document.getElementById("ocDesconto");
const inOcValidade = document.getElementById("ocValidade");
const inOcNotas = document.getElementById("ocNotas");
const ocErroEl = document.getElementById("ocErro");
const ocItensEl = document.getElementById("ocItens");
const listaOrcamentosEl = document.getElementById("listaOrcamentos");
const painelOrcamento = document.getElementById("painelOrcamento");
const btnOcCriar = document.getElementById("btnOcCriar");

let ocClientes = [];
let ocProdutos = [];
let ocOrcamentos = [];
let ocItensPorOrcamento = {};
let ocCarrinho = [];
let ocFiltro = "ativos";
let ocConvertendoId = null;
let ocConfirmandoExcluirId = null;

function ocVazio(el, texto) {
  el.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  el.appendChild(aviso);
}

function ocProduto(id) { return ocProdutos.find(function (p) { return p.id === id; }); }
function ocCliente(id) { return ocClientes.find(function (c) { return c.id === id; }); }

function ocHoje() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function ocVencido(o) {
  if (!o.valid_until || (o.status !== "open" && o.status !== "sent")) return false;
  return new Date(o.valid_until + "T00:00:00") < ocHoje();
}

function ocDataCurta(dataTexto) {
  return new Date(dataTexto + "T00:00:00").toLocaleDateString("pt-BR");
}

function ocPreencherSelects() {
  const cAtual = selOcCliente.value;
  selOcCliente.innerHTML = "";
  const sem = document.createElement("option");
  sem.value = "";
  sem.textContent = "Sem cliente";
  selOcCliente.appendChild(sem);
  ocClientes.forEach(function (c) {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    selOcCliente.appendChild(o);
  });
  selOcCliente.value = ocCliente(cAtual) ? cAtual : "";

  selOcProduto.innerHTML = "";
  const esc = document.createElement("option");
  esc.value = "";
  esc.textContent = "Escolha um produto";
  selOcProduto.appendChild(esc);
  ocProdutos.forEach(function (p) {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = p.name + " · " + moeda(p.sale_price) + " · estoque " + p.stock_quantity;
    selOcProduto.appendChild(o);
  });
}

function ocSubtotal() {
  return ocCarrinho.reduce(function (s, it) {
    const p = ocProduto(it.product_id);
    return p ? s + Number(p.sale_price) * it.quantity : s;
  }, 0);
}

function ocAtualizarResumo() {
  const sub = ocSubtotal();
  let desc = lerNumero(inOcDesconto.value);
  if (Number.isNaN(desc)) desc = 0;
  document.getElementById("ocResumo").textContent = "Subtotal " + moeda(sub) + " · Desconto " + moeda(desc);
  document.getElementById("ocTotal").textContent = moeda(Math.max(0, sub - desc));
}

function ocDesenharCarrinho() {
  if (ocCarrinho.length === 0) {
    ocVazio(ocItensEl, "Nenhum produto adicionado.");
    ocAtualizarResumo();
    return;
  }
  ocItensEl.innerHTML = "";
  ocCarrinho.forEach(function (it) {
    const p = ocProduto(it.product_id);
    if (!p) return;
    const linha = document.createElement("div");
    linha.className = "list-item";
    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = p.name;
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = it.quantity + " × " + moeda(p.sale_price) + " = " + moeda(Number(p.sale_price) * it.quantity);
    info.appendChild(nome);
    info.appendChild(sub);
    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    acoes.appendChild(criarBotao("Remover", "btn btn-ghost btn-small", function () {
      ocCarrinho = ocCarrinho.filter(function (x) { return x.product_id !== it.product_id; });
      ocDesenharCarrinho();
    }));
    linha.appendChild(info);
    linha.appendChild(acoes);
    ocItensEl.appendChild(linha);
  });
  ocAtualizarResumo();
}

function ocAdicionarItem() {
  ocErroEl.textContent = "";
  const id = selOcProduto.value;
  if (!id) {
    ocErroEl.textContent = "Escolha um produto.";
    return;
  }
  const texto = inOcQtd.value.trim() || "1";
  if (!/^\d+$/.test(texto) || Number(texto) <= 0) {
    ocErroEl.textContent = "Quantidade inválida. Use números inteiros (ex.: 2).";
    return;
  }
  const existente = ocCarrinho.find(function (x) { return x.product_id === id; });
  if (existente) existente.quantity += Number(texto);
  else ocCarrinho.push({ product_id: id, quantity: Number(texto) });
  inOcQtd.value = "";
  selOcProduto.value = "";
  ocDesenharCarrinho();
}

function ocLimparFormulario() {
  ocCarrinho = [];
  selOcCliente.value = "";
  selOcProduto.value = "";
  inOcQtd.value = "";
  inOcDesconto.value = "";
  inOcValidade.value = "";
  inOcNotas.value = "";
  ocErroEl.textContent = "";
  ocDesenharCarrinho();
}

async function ocCriar() {
  ocErroEl.textContent = "";
  if (ocCarrinho.length === 0) {
    ocErroEl.textContent = "Adicione pelo menos um produto ao orçamento.";
    return;
  }
  const desc = lerNumero(inOcDesconto.value);
  if (Number.isNaN(desc)) {
    ocErroEl.textContent = "Desconto inválido. Use números, como 10,00.";
    return;
  }
  if (desc > ocSubtotal()) {
    ocErroEl.textContent = "O desconto não pode ser maior que o valor do orçamento.";
    return;
  }
  const textoValidade = inOcValidade.value.trim() || "7";
  if (!/^\d+$/.test(textoValidade) || Number(textoValidade) < 1 || Number(textoValidade) > 365) {
    ocErroEl.textContent = "Validade inválida. Use de 1 a 365 dias.";
    return;
  }

  btnOcCriar.disabled = true;
  btnOcCriar.textContent = "Criando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("create_quote", {
      p_items: ocCarrinho.map(function (x) { return { product_id: x.product_id, quantity: x.quantity }; }),
      p_customer_id: selOcCliente.value || null,
      p_discount: desc,
      p_notes: inOcNotas.value.trim() || null,
      p_valid_days: Number(textoValidade)
    });
    if (r.error) throw r.error;
    avisar("Orçamento criado.");
    ocLimparFormulario();
    painelOrcamento.hidden = true;
    ocFiltro = "ativos";
    await carregarOrcamentos();
  } catch (e) {
    console.error(e);
    ocErroEl.textContent = e && e.message ? e.message : String(e);
  } finally {
    btnOcCriar.disabled = false;
    btnOcCriar.textContent = "Criar orçamento";
  }
}

function ocTextoWhats(o) {
  const empresa = document.querySelector(".sidebar-foot").textContent.trim();
  const c = o.customer_id ? ocCliente(o.customer_id) : null;
  const saudacao = c ? "Olá, " + String(c.name).trim().split(" ")[0] + "!" : "Olá!";
  const linhas = [saudacao + " Segue seu orçamento da " + empresa + ":", ""];
  (ocItensPorOrcamento[o.id] || []).forEach(function (i) {
    linhas.push("• " + i.quantity + "x " + i.product_name + " — " + moeda(i.total));
  });
  linhas.push("");
  if (Number(o.discount) > 0) {
    linhas.push("Subtotal: " + moeda(o.subtotal));
    linhas.push("Desconto: " + moeda(o.discount));
  }
  linhas.push("*Total: " + moeda(o.total) + "*");
  if (o.valid_until) linhas.push("Válido até " + ocDataCurta(o.valid_until) + ".");
  if (o.notes) linhas.push(o.notes);
  linhas.push("");
  linhas.push("Qualquer dúvida, é só chamar!");
  return linhas.join("\n");
}

function ocLinkWhats(o) {
  const c = o.customer_id ? ocCliente(o.customer_id) : null;
  let d = c ? String(c.phone || "").replace(/\D/g, "") : "";
  if (d.length === 10 || d.length === 11) d = "55" + d;
  const texto = encodeURIComponent(ocTextoWhats(o));
  return d.length >= 12 ? "https://wa.me/" + d + "?text=" + texto : "https://wa.me/?text=" + texto;
}

async function ocMudarStatus(id, status, mensagem) {
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("set_quote_status", { p_quote_id: id, p_status: status });
    if (r.error) throw r.error;
    if (mensagem) avisar(mensagem);
    await carregarOrcamentos();
  } catch (e) {
    console.error(e);
    avisar("Não foi possível atualizar: " + (e.message || e));
  }
}

async function ocConverter(id, pagamento) {
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("convert_quote_to_sale", { p_quote_id: id, p_payment_method: pagamento });
    if (r.error) throw r.error;
    ocConvertendoId = null;
    avisar("Orçamento virou venda! O estoque foi atualizado.");
    await carregarOrcamentos();
  } catch (e) {
    console.error(e);
    avisar("Não foi possível converter: " + (e.message || e));
  }
}

async function ocExcluir(id) {
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.from("quotes").delete().eq("id", id).select("id");
    if (r.error) throw r.error;
    if (!r.data || r.data.length === 0) {
      throw new Error("Só a dona/dono ou um administrador pode excluir orçamentos.");
    }
    ocConfirmandoExcluirId = null;
    avisar("Orçamento excluído.");
    await carregarOrcamentos();
  } catch (e) {
    console.error(e);
    ocConfirmandoExcluirId = null;
    avisar("Não foi possível excluir: " + (e.message || e));
    desenharOrcamentos();
  }
}

function desenharOrcamentos() {
  document.querySelectorAll("#ocFiltros button").forEach(function (b) {
    b.classList.toggle("ativo", b.dataset.f === ocFiltro);
  });

  const lista = ocOrcamentos.filter(function (o) {
    if (ocFiltro === "todos") return true;
    if (ocFiltro === "ativos") return o.status === "open" || o.status === "sent" || o.status === "accepted";
    return o.status === ocFiltro;
  });

  if (lista.length === 0) {
    ocVazio(listaOrcamentosEl, ocOrcamentos.length === 0
      ? "Nenhum orçamento ainda. Toque em + Novo orçamento."
      : "Nenhum orçamento neste filtro.");
    return;
  }

  listaOrcamentosEl.innerHTML = "";
  lista.forEach(function (o) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const titulo = document.createElement("p");
    titulo.className = "item-title";
    titulo.textContent = moeda(o.total);
    const selo = document.createElement("span");
    selo.className = "oc-status " + o.status;
    selo.textContent = OC_STATUS[o.status] || o.status;
    titulo.appendChild(selo);
    if (ocVencido(o)) {
      const vencido = document.createElement("span");
      vencido.className = "oc-status vencido";
      vencido.textContent = "Vencido";
      titulo.appendChild(vencido);
    }

    const c = o.customer_id ? ocCliente(o.customer_id) : null;
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = new Date(o.created_at).toLocaleDateString("pt-BR") + " · " +
      (c ? c.name : "Sem cliente") +
      (o.valid_until ? " · válido até " + ocDataCurta(o.valid_until) : "");

    const itens = document.createElement("p");
    itens.className = "item-sub";
    itens.textContent = (ocItensPorOrcamento[o.id] || [])
      .map(function (i) { return i.quantity + "× " + i.product_name; }).join(", ") || "Sem itens";

    info.appendChild(titulo);
    info.appendChild(sub);
    info.appendChild(itens);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (ocConfirmandoExcluirId === o.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir orçamento?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () { ocExcluir(o.id); }));
      acoes.appendChild(criarBotao("Voltar", "btn btn-ghost btn-small", function () {
        ocConfirmandoExcluirId = null;
        desenharOrcamentos();
      }));
    } else if (ocConvertendoId === o.id) {
      const caixa = document.createElement("div");
      caixa.className = "oc-converter";
      const rotulo = document.createElement("span");
      rotulo.className = "item-sub";
      rotulo.textContent = "Pagamento:";
      const sel = document.createElement("select");
      Object.keys(nomesPagamento).forEach(function (k) {
        const op = document.createElement("option");
        op.value = k;
        op.textContent = nomesPagamento[k];
        sel.appendChild(op);
      });
      sel.value = "pix";
      caixa.appendChild(rotulo);
      caixa.appendChild(sel);
      const confirmar = criarBotao("Confirmar venda", "btn btn-small", function () {
        confirmar.disabled = true;
        confirmar.textContent = "Registrando...";
        ocConverter(o.id, sel.value);
      });
      caixa.appendChild(confirmar);
      caixa.appendChild(criarBotao("Voltar", "btn btn-ghost btn-small", function () {
        ocConvertendoId = null;
        desenharOrcamentos();
      }));
      acoes.appendChild(caixa);
    } else {
      if (o.status !== "converted" && o.status !== "rejected") {
        const a = document.createElement("a");
        a.className = "btn btn-ghost btn-small";
        a.href = ocLinkWhats(o);
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "WhatsApp";
        a.addEventListener("click", function () {
          if (o.status === "open") ocMudarStatus(o.id, "sent", "Marcado como enviado.");
        });
        acoes.appendChild(a);
        acoes.appendChild(criarBotao("Virar venda", "btn btn-small", function () {
          ocConvertendoId = o.id;
          ocConfirmandoExcluirId = null;
          desenharOrcamentos();
        }));
        if (o.status !== "accepted") {
          acoes.appendChild(criarBotao("Aceito", "btn btn-ghost btn-small", function () {
            ocMudarStatus(o.id, "accepted", "Orçamento aceito.");
          }));
        }
        acoes.appendChild(criarBotao("Recusado", "btn btn-ghost btn-small", function () {
          ocMudarStatus(o.id, "rejected", "Orçamento marcado como recusado.");
        }));
      }
      if (o.status === "rejected") {
        acoes.appendChild(criarBotao("Reabrir", "btn btn-ghost btn-small", function () {
          ocMudarStatus(o.id, "open", "Orçamento reaberto.");
        }));
      }
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        ocConfirmandoExcluirId = o.id;
        ocConvertendoId = null;
        desenharOrcamentos();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaOrcamentosEl.appendChild(linha);
  });
}

async function carregarOrcamentos() {
  ocVazio(listaOrcamentosEl, "Carregando orçamentos...");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      ocVazio(listaOrcamentosEl, "Entre na sua conta para ver os orçamentos.");
      return;
    }

    const respostas = await Promise.all([
      cliente.from("customers").select("id, name, phone").order("name", { ascending: true }),
      cliente.from("products").select("id, name, sale_price, stock_quantity").order("name", { ascending: true }),
      cliente.from("quotes")
        .select("id, customer_id, status, subtotal, discount, total, notes, valid_until, created_at")
        .order("created_at", { ascending: false })
        .limit(60)
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    ocClientes = respostas[0].data || [];
    ocProdutos = respostas[1].data || [];
    ocOrcamentos = respostas[2].data || [];

    ocItensPorOrcamento = {};
    if (ocOrcamentos.length) {
      const r = await cliente.from("quote_items")
        .select("quote_id, product_name, quantity, total")
        .in("quote_id", ocOrcamentos.map(function (o) { return o.id; }));
      if (r.error) throw r.error;
      (r.data || []).forEach(function (i) {
        if (!ocItensPorOrcamento[i.quote_id]) ocItensPorOrcamento[i.quote_id] = [];
        ocItensPorOrcamento[i.quote_id].push(i);
      });
    }

    ocCarrinho = ocCarrinho.filter(function (x) { return ocProduto(x.product_id); });
    ocConvertendoId = null;
    ocConfirmandoExcluirId = null;
    ocPreencherSelects();
    ocDesenharCarrinho();
    desenharOrcamentos();
  } catch (e) {
    console.error(e);
    ocVazio(listaOrcamentosEl, "Não foi possível carregar os orçamentos: " + (e.message || e));
  }
}

document.getElementById("btnNovoOrcamento").addEventListener("click", function () {
  ocErroEl.textContent = "";
  painelOrcamento.hidden = false;
  painelOrcamento.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("btnOcFechar").addEventListener("click", function () {
  painelOrcamento.hidden = true;
});
document.getElementById("btnOcAdicionar").addEventListener("click", ocAdicionarItem);
btnOcCriar.addEventListener("click", ocCriar);
inOcDesconto.addEventListener("input", ocAtualizarResumo);
document.querySelectorAll("#ocFiltros button").forEach(function (b) {
  b.addEventListener("click", function () {
    ocFiltro = b.dataset.f;
    ocConvertendoId = null;
    ocConfirmandoExcluirId = null;
    desenharOrcamentos();
  });
});

document.querySelectorAll('[data-view="orcamentos"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela("orcamentos");
    carregarOrcamentos();
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      ocOrcamentos = [];
      ocLimparFormulario();
      painelOrcamento.hidden = true;
      ocVazio(listaOrcamentosEl, "Os orçamentos aparecerão aqui.");
    }
  });
});
// FIM DA PARTE 16

// ===== PARTE 17: Pulso + Orçamentos =====
// Esta versão de puDesenhar substitui a anterior e acrescenta os alertas de orçamentos.
let puOrcToken = 0;

function puCriarCard(ins) {
  const card = puEl("article", "card pulso-card");

  const topo = puEl("div", "pulso-topo");
  topo.appendChild(puEl("span", "pulso-prio " + ins.prio, PU_PRIO_NOME[ins.prio]));
  topo.appendChild(puEl("span", "pulso-tag", ins.tag));
  card.appendChild(topo);

  card.appendChild(puEl("p", "pulso-titulo", "✦ " + ins.titulo));

  const viu = puEl("div", "pulso-bloco");
  viu.appendChild(puEl("p", "pulso-bloco-label", "O que eu vi"));
  viu.appendChild(puEl("p", "", ins.viu));
  card.appendChild(viu);

  const sug = puEl("div", "pulso-bloco");
  sug.appendChild(puEl("p", "pulso-bloco-label", "Sugestão"));
  sug.appendChild(puEl("p", "", ins.sugestao));
  card.appendChild(sug);

  if (ins.itens && ins.itens.length) {
    const itens = puEl("div", "pulso-itens");
    ins.itens.slice(0, 5).forEach(function (it) {
      const linha = puEl("div", "list-item");
      const info = puEl("div");
      info.appendChild(puEl("p", "item-title", it.titulo));
      info.appendChild(puEl("p", "item-sub", it.sub));
      linha.appendChild(info);
      if (it.link) {
        const a = puEl("a", "btn btn-ghost btn-small", "WhatsApp");
        a.href = it.link;
        a.target = "_blank";
        a.rel = "noopener";
        linha.appendChild(a);
      }
      itens.appendChild(linha);
    });
    if (ins.itens.length > 5) {
      itens.appendChild(puEl("p", "item-sub", "+ " + (ins.itens.length - 5) + " outro(s)"));
    }
    card.appendChild(itens);
  }

  if (ins.acao) {
    const acoes = puEl("div", "pulso-acoes");
    acoes.appendChild(criarBotao(ins.acao.texto, "btn btn-small", function () { puIr(ins.acao.view); }));
    card.appendChild(acoes);
  }
  return card;
}

function puDesenhar(insights) {
  const lista = document.getElementById("puLista");
  lista.innerHTML = "";

  if (insights.length === 0) {
    puMensagem("✦ Nenhum alerta agora. Continue registrando vendas: quanto mais dados, mais o Pulso enxerga.");
  } else {
    insights.sort(function (a, b) { return PU_ORDEM[a.prio] - PU_ORDEM[b.prio]; });
    insights.forEach(function (ins) { lista.appendChild(puCriarCard(ins)); });
  }

  puAdicionarOrcamentos(insights.length);
}

function puWhatsSeguimento(c, total) {
  if (!c) return null;
  let d = String(c.phone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (d.length < 12) return null;
  const msg = "Oi, " + String(c.name).trim().split(" ")[0] +
    "! Tudo bem? Passando para saber se você conseguiu ver o orçamento de " + moeda(total) +
    ". Posso ajudar com alguma dúvida?";
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(msg);
}

async function puAdicionarOrcamentos(qtdBase) {
  const meuToken = ++puOrcToken;
  try {
    const cliente = await iniciarSupabase();
    const desde = new Date(Date.now() - 89 * PU_DIA_MS);
    const respostas = await Promise.all([
      cliente.from("quotes")
        .select("id, customer_id, status, total, valid_until, created_at, updated_at")
        .gte("created_at", desde.toISOString()),
      cliente.from("customers").select("id, name, phone")
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });
    if (meuToken !== puOrcToken) return; // a tela foi recarregada enquanto buscava

    const orcamentos = respostas[0].data || [];
    if (orcamentos.length === 0) return;

    const clientesMap = {};
    (respostas[1].data || []).forEach(function (c) { clientesMap[c.id] = c; });

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    function diasDesde(data) {
      const d = new Date(data);
      d.setHours(0, 0, 0, 0);
      return Math.round((hoje - d) / PU_DIA_MS);
    }
    function nomeCliente(o) {
      return o.customer_id && clientesMap[o.customer_id] ? clientesMap[o.customer_id].name : "Sem cliente";
    }

    const extras = [];

    // 1) Aceitos que ainda não viraram venda
    const aceitos = orcamentos.filter(function (o) { return o.status === "accepted"; });
    if (aceitos.length) {
      const soma = aceitos.reduce(function (s, o) { return s + Number(o.total); }, 0);
      extras.push({
        prio: "alta",
        tag: "Orçamentos",
        titulo: aceitos.length + " orçamento(s) aceitos esperando virar venda",
        viu: "Estes clientes aceitaram o orçamento, mas a venda ainda não foi registrada. São " + moeda(soma) + " a receber.",
        sugestao: "Combine o pagamento e a entrega, e toque em \"Virar venda\" para registrar e dar baixa no estoque.",
        itens: aceitos.map(function (o) {
          return { titulo: nomeCliente(o), sub: moeda(o.total) + " · aceito há " + diasDesde(o.updated_at) + " dia(s)" };
        }),
        acao: { texto: "Abrir Orçamentos", view: "orcamentos" }
      });
    }

    // 2) Enviados sem resposta há 2 dias ou mais
    const semResposta = orcamentos.filter(function (o) {
      return o.status === "sent" && diasDesde(o.updated_at) >= 2;
    });
    if (semResposta.length) {
      extras.push({
        prio: "media",
        tag: "Orçamentos",
        titulo: semResposta.length + " orçamento(s) sem resposta",
        viu: "Estes orçamentos foram enviados há 2 dias ou mais e o cliente ainda não respondeu.",
        sugestao: "Mande uma mensagem curta e gentil perguntando se ficou alguma dúvida. Muitas vendas fecham no acompanhamento.",
        itens: semResposta
          .sort(function (a, b) { return Number(b.total) - Number(a.total); })
          .map(function (o) {
            const c = o.customer_id ? clientesMap[o.customer_id] : null;
            return {
              titulo: nomeCliente(o),
              sub: moeda(o.total) + " · enviado há " + diasDesde(o.updated_at) + " dia(s)",
              link: puWhatsSeguimento(c, o.total)
            };
          }),
        acao: { texto: "Abrir Orçamentos", view: "orcamentos" }
      });
    }

    // 3) Vencendo nos próximos 2 dias
    const vencendo = orcamentos.filter(function (o) {
      if (!o.valid_until || (o.status !== "open" && o.status !== "sent")) return false;
      const faltam = -diasDesde(o.valid_until + "T00:00:00");
      return faltam >= 0 && faltam <= 2;
    });
    if (vencendo.length) {
      extras.push({
        prio: "media",
        tag: "Orçamentos",
        titulo: vencendo.length + " orçamento(s) vencendo em até 2 dias",
        viu: "A validade destes orçamentos termina hoje ou nos próximos 2 dias.",
        sugestao: "Avise o cliente que o preço é garantido só até o vencimento. Isso costuma acelerar a decisão.",
        itens: vencendo.map(function (o) {
          const faltam = -diasDesde(o.valid_until + "T00:00:00");
          return {
            titulo: nomeCliente(o),
            sub: moeda(o.total) + " · " + (faltam === 0 ? "vence hoje" : "vence em " + faltam + " dia(s)")
          };
        }),
        acao: { texto: "Abrir Orçamentos", view: "orcamentos" }
      });
    }

    // 4) Taxa de conversão (com pelo menos 3 orçamentos finalizados)
    const convertidos = orcamentos.filter(function (o) { return o.status === "converted"; }).length;
    const recusados = orcamentos.filter(function (o) { return o.status === "rejected"; }).length;
    const finalizados = convertidos + recusados;
    if (finalizados >= 3) {
      const taxa = Math.round(100 * convertidos / finalizados);
      extras.push({
        prio: "oportunidade",
        tag: "Orçamentos",
        titulo: taxa + "% dos seus orçamentos viram venda",
        viu: "Nos últimos 90 dias, de " + finalizados + " orçamentos finalizados, " + convertidos +
          " viraram venda e " + recusados + " foram recusados.",
        sugestao: taxa >= 50
          ? "Ótima taxa! Mande mais orçamentos: cada um tem boa chance de virar dinheiro."
          : "Pergunte aos clientes que recusaram o motivo (preço, prazo, produto). Isso mostra o que ajustar.",
        itens: []
      });
    }

    if (extras.length === 0 || meuToken !== puOrcToken) return;

    const lista = document.getElementById("puLista");
    if (qtdBase === 0) lista.innerHTML = "";
    extras.sort(function (a, b) { return PU_ORDEM[a.prio] - PU_ORDEM[b.prio]; });

    // Alertas de prioridade alta entram no topo; os demais, no fim
    extras.forEach(function (ins) {
      const card = puCriarCard(ins);
      if (ins.prio === "alta") lista.insertBefore(card, lista.firstChild);
      else lista.appendChild(card);
    });

    document.getElementById("puQtd").textContent = String(qtdBase + extras.length);
  } catch (e) {
    console.error("Pulso (orçamentos):", e);
  }
}
// FIM DA PARTE 17

// ===== PARTE 18: Meta do mês (no Dashboard) =====
const mtCard = document.createElement("article");
mtCard.className = "card";
mtCard.id = "cardMeta";
mtCard.style.marginBottom = "16px";
mtCard.innerHTML = `
  <div class="card-head">
    <h2 id="mtTitulo">Meta do mês</h2>
    <button class="btn btn-ghost btn-small" id="btnMtEditar" type="button">Definir meta</button>
  </div>
  <div id="mtEditor" class="mt-editor" hidden>
    <div class="field" style="margin:0; flex:1; min-width:180px;">
      <label for="mtValor">Meta de faturamento do mês (R$)</label>
      <input id="mtValor" type="text" inputmode="decimal" placeholder="Ex.: 10.000,00" />
    </div>
    <button class="btn" id="btnMtSalvar" type="button">Salvar</button>
    <button class="btn btn-ghost" id="btnMtCancelar" type="button">Cancelar</button>
  </div>
  <p class="form-error" id="mtErro" role="alert"></p>
  <div id="mtConteudo">
    <p class="item-sub">Carregando...</p>
  </div>
`;
const dashGrid = document.querySelector("#view-dashboard .grid-4");
if (dashGrid) dashGrid.after(mtCard);

const estiloMeta = document.createElement("style");
estiloMeta.textContent = `
  .mt-editor { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
  .mt-editor[hidden] { display: none; }
  .mt-numeros { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
  .mt-grande { font-size: 30px; font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .mt-pct { font-size: 30px; font-weight: 600; letter-spacing: -.03em; }
  .mt-barra { height: 12px; border-radius: 999px; background: var(--surface-2); overflow: hidden; margin: 12px 0 14px; position: relative; }
  .mt-barra > .mt-feito { height: 100%; background: var(--text); border-radius: 999px; transition: width .6s ease; }
  .mt-barra > .mt-esperado { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--subtle); }
  .mt-infos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .mt-infos > div { background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
  .mt-infos .hi-valor { font-size: 17px; }
  .mt-batida { color: var(--success); font-weight: 600; }
  @media (max-width: 700px) { .mt-infos { grid-template-columns: 1fr; } }
`;
document.head.appendChild(estiloMeta);

let mtEmpresa = null;   // { id, settings }
let mtTimer = null;

function mtMostrarEditor(mostrar) {
  document.getElementById("mtEditor").hidden = !mostrar;
  document.getElementById("mtErro").textContent = "";
  if (mostrar) {
    const atual = mtEmpresa && mtEmpresa.settings ? Number(mtEmpresa.settings.meta_mensal || 0) : 0;
    document.getElementById("mtValor").value = atual > 0 ? numeroParaCampo(atual) : "";
    document.getElementById("mtValor").focus();
  }
}

function mtCaixa(rotulo, valor) {
  const caixa = document.createElement("div");
  const r = document.createElement("p");
  r.className = "label";
  r.textContent = rotulo;
  const v = document.createElement("p");
  v.className = "hi-valor";
  v.textContent = valor;
  caixa.appendChild(r);
  caixa.appendChild(v);
  return caixa;
}

async function carregarMeta() {
  const conteudo = document.getElementById("mtConteudo");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      conteudo.innerHTML = "";
      return;
    }

    const empresaId = await obterEmpresaId();
    const agora = new Date();
    const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);

    const respostas = await Promise.all([
      cliente.from("companies").select("id, settings").eq("id", empresaId).maybeSingle(),
      cliente.from("sales")
        .select("total")
        .gte("created_at", inicioMes.toISOString())
        .neq("status", "cancelled")
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    mtEmpresa = respostas[0].data || { id: empresaId, settings: {} };
    const meta = Number((mtEmpresa.settings || {}).meta_mensal || 0);
    const vendido = (respostas[1].data || []).reduce(function (s, v) { return s + Number(v.total); }, 0);

    const nomeMes = agora.toLocaleDateString("pt-BR", { month: "long" });
    document.getElementById("mtTitulo").textContent =
      "Meta de " + nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
    document.getElementById("btnMtEditar").textContent = meta > 0 ? "Alterar meta" : "Definir meta";

    conteudo.innerHTML = "";

    if (meta <= 0) {
      const aviso = document.createElement("div");
      aviso.className = "empty";
      aviso.textContent = "✦ Defina uma meta de faturamento para o mês. A ARYA mostra se você está no caminho e quanto falta por dia.";
      conteudo.appendChild(aviso);
      return;
    }

    const diasNoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();
    const diaHoje = agora.getDate();
    const diasRestantes = diasNoMes - diaHoje + 1; // inclui hoje
    const pct = Math.round(100 * vendido / meta);
    const esperadoPct = Math.round(100 * (diaHoje - 1) / diasNoMes);
    const projecao = diaHoje > 1 ? (vendido / (diaHoje - 1 + (agora.getHours() / 24))) * diasNoMes : null;
    const falta = Math.max(0, meta - vendido);

    // Números principais
    const numeros = document.createElement("div");
    numeros.className = "mt-numeros";
    const esquerda = document.createElement("div");
    const grande = document.createElement("p");
    grande.className = "mt-grande";
    grande.textContent = moeda(vendido);
    const de = document.createElement("p");
    de.className = "item-sub";
    de.textContent = "de " + moeda(meta);
    esquerda.appendChild(grande);
    esquerda.appendChild(de);
    const porcento = document.createElement("p");
    porcento.className = "mt-pct";
    porcento.textContent = pct + "%";
    numeros.appendChild(esquerda);
    numeros.appendChild(porcento);
    conteudo.appendChild(numeros);

    // Barra (a marquinha cinza mostra onde você "deveria" estar hoje)
    const barra = document.createElement("div");
    barra.className = "mt-barra";
    const feito = document.createElement("div");
    feito.className = "mt-feito";
    feito.style.width = Math.min(100, pct) + "%";
    const esperado = document.createElement("div");
    esperado.className = "mt-esperado";
    esperado.style.left = Math.min(100, esperadoPct) + "%";
    esperado.title = "Onde você precisaria estar hoje";
    barra.appendChild(feito);
    barra.appendChild(esperado);
    conteudo.appendChild(barra);

    if (vendido >= meta) {
      const festa = document.createElement("p");
      festa.className = "mt-batida";
      festa.textContent = "✦ Meta batida! Você já vendeu " + moeda(vendido - meta) + " além da meta este mês.";
      conteudo.appendChild(festa);
      return;
    }

    const infos = document.createElement("div");
    infos.className = "mt-infos";
    infos.appendChild(mtCaixa("Falta vender", moeda(falta)));
    infos.appendChild(mtCaixa("Por dia (" + diasRestantes + " dias)", moeda(falta / diasRestantes)));
    infos.appendChild(mtCaixa("Projeção do mês",
      projecao === null ? "Disponível amanhã" : moeda(projecao)));
    conteudo.appendChild(infos);

    if (projecao !== null) {
      const ritmo = document.createElement("p");
      ritmo.className = "item-sub";
      ritmo.style.marginTop = "12px";
      ritmo.textContent = projecao >= meta
        ? "✦ No ritmo atual, você bate a meta. Continue assim!"
        : "✦ No ritmo atual, faltariam " + moeda(meta - projecao) + ". Um orçamento fechado ou uma campanha para clientes inativos pode cobrir essa diferença.";
      conteudo.appendChild(ritmo);
    }
  } catch (e) {
    console.error(e);
    conteudo.innerHTML = "";
    const erro = document.createElement("p");
    erro.className = "item-sub";
    erro.textContent = "Não foi possível carregar a meta: " + (e.message || e);
    conteudo.appendChild(erro);
  }
}

async function salvarMeta() {
  const erro = document.getElementById("mtErro");
  erro.textContent = "";
  const valor = lerNumero(document.getElementById("mtValor").value);
  if (Number.isNaN(valor) || valor < 0) {
    erro.textContent = "Valor inválido. Use números, como 10.000,00.";
    return;
  }
  if (!mtEmpresa || !mtEmpresa.id) {
    erro.textContent = "Empresa não encontrada. Atualize a página.";
    return;
  }

  const botao = document.getElementById("btnMtSalvar");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  try {
    const cliente = await iniciarSupabase();
    // Mantém as outras configurações que já existirem e só troca a meta
    const novas = Object.assign({}, mtEmpresa.settings || {}, { meta_mensal: valor });
    const r = await cliente
      .from("companies")
      .update({ settings: novas })
      .eq("id", mtEmpresa.id)
      .select("id, settings");
    if (r.error) throw r.error;
    if (!r.data || r.data.length === 0) {
      throw new Error("Só a dona/dono ou um administrador pode definir a meta.");
    }
    mtEmpresa = r.data[0];
    mtMostrarEditor(false);
    avisar(valor > 0 ? "Meta salva: " + moeda(valor) : "Meta removida.");
    await carregarMeta();
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar";
  }
}

function agendarMeta() {
  clearTimeout(mtTimer);
  mtTimer = setTimeout(carregarMeta, 350);
}

document.getElementById("btnMtEditar").addEventListener("click", function () { mtMostrarEditor(true); });
document.getElementById("btnMtCancelar").addEventListener("click", function () { mtMostrarEditor(false); });
document.getElementById("btnMtSalvar").addEventListener("click", salvarMeta);

document.querySelectorAll('[data-view="dashboard"]').forEach(function (botao) {
  botao.addEventListener("click", agendarMeta);
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (sessao) {
      agendarMeta();
    } else {
      clearTimeout(mtTimer);
      mtEmpresa = null;
      mtMostrarEditor(false);
      document.getElementById("mtConteudo").innerHTML = "";
    }
  });
});
// FIM DA PARTE 18

// ===== PARTE 19: ARYA Cresce (fidelidade e recompra) =====
titulos.cresce = "ARYA Cresce";
const CR_DIA = 86400000;
const CR_PADRAO = { ativo: false, reais_por_ponto: 1, pontos_premio: 100, premio: "R$ 10 de desconto", inicio: null };

const crView = document.createElement("section");
crView.className = "view";
crView.id = "view-cresce";
crView.innerHTML = `
  <article class="card pulso-hero">
    <p class="pulso-marca">✦ ARYA Cresce</p>
    <p class="pulso-sub">Fidelidade e recompra: faça seus clientes voltarem.</p>
    <div class="pulso-stats">
      <div><p class="pulso-stat-label">Clientes no programa</p><p class="pulso-stat-valor" id="crQtdClientes">—</p></div>
      <div><p class="pulso-stat-label">Prêmios disponíveis</p><p class="pulso-stat-valor" id="crQtdPremios">—</p></div>
      <div><p class="pulso-stat-label">Hora de recomprar</p><p class="pulso-stat-valor" id="crQtdRecompra">—</p></div>
    </div>
  </article>

  <article class="card" style="margin-bottom:16px;">
    <div class="card-head">
      <h2>Programa de fidelidade</h2>
      <button class="btn btn-ghost btn-small" id="btnCrRegras" type="button">Regras</button>
    </div>
    <div class="form-panel" id="crRegras" hidden>
      <label style="display:flex; align-items:center; gap:10px; font-weight:500; margin-bottom:14px; cursor:pointer;">
        <input id="crAtivo" type="checkbox" style="width:18px; height:18px; accent-color:#0a0a0a;" />
        Programa ativo
      </label>
      <div class="field-row">
        <div class="field">
          <label for="crReais">Cada quantos R$ vale 1 ponto</label>
          <input id="crReais" type="text" inputmode="decimal" placeholder="1,00" />
        </div>
        <div class="field">
          <label for="crPontos">Pontos para ganhar o prêmio</label>
          <input id="crPontos" type="text" inputmode="numeric" placeholder="100" />
        </div>
      </div>
      <div class="field">
        <label for="crPremio">Prêmio</label>
        <input id="crPremio" type="text" placeholder="Ex.: R$ 10 de desconto" />
      </div>
      <p class="item-sub" style="margin-bottom:10px;">Os pontos contam as vendas a partir do dia em que o programa foi ativado. Vendas canceladas não contam.</p>
      <p class="form-error" id="crErro" role="alert"></p>
      <div class="form-actions">
        <button class="btn" id="btnCrSalvar" type="button">Salvar regras</button>
        <button class="btn btn-ghost" id="btnCrFechar" type="button">Fechar</button>
      </div>
    </div>
    <p class="item-sub" id="crResumoRegras"></p>
    <div id="crRanking" class="list"></div>
  </article>

  <article class="card">
    <div class="card-head"><h2>Hora de recomprar</h2></div>
    <p class="item-sub" style="margin-bottom:6px;">Clientes que já passaram do intervalo em que costumam comprar.</p>
    <div id="crRecompra" class="list"></div>
  </article>
`;
document.querySelector(".main").appendChild(crView);

const estiloCresce = document.createElement("style");
estiloCresce.textContent = `
  .cr-premio { display: inline-block; font-size: 11px; font-weight: 600; color: var(--success);
    border: 1px solid #bbf7d0; border-radius: 999px; padding: 2px 10px; margin-left: 8px; vertical-align: middle; }
  #view-cresce .list-item > div:first-child { flex: 1; min-width: 200px; }
`;
document.head.appendChild(estiloCresce);

// Item no menu, logo depois de Intelligence
const navMenuCr = document.querySelector(".nav");
if (navMenuCr && !document.getElementById("navCresce")) {
  const item = document.createElement("button");
  item.id = "navCresce";
  item.type = "button";
  item.className = "nav-item";
  item.dataset.view = "cresce";
  const ico = document.createElement("span");
  ico.className = "ico";
  ico.textContent = "◎";
  item.appendChild(ico);
  item.appendChild(document.createTextNode("Cresce"));
  const depoisDe = navMenuCr.querySelector('[data-view="intelligence"]');
  if (depoisDe) depoisDe.after(item);
  else navMenuCr.appendChild(item);
}

let crEmpresa = null;
let crConfirmandoResgate = null;

function crRegrasAtuais() {
  const s = crEmpresa && crEmpresa.settings ? crEmpresa.settings.fidelidade : null;
  return Object.assign({}, CR_PADRAO, s || {});
}

function crPrimeiroNome(nome) {
  return String(nome || "").trim().split(" ")[0];
}

function crWhats(telefone, mensagem) {
  let d = String(telefone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (d.length < 12) return null;
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(mensagem);
}

function crVazio(el, texto) {
  el.innerHTML = "";
  const aviso = document.createElement("div");
  aviso.className = "empty";
  aviso.textContent = texto;
  el.appendChild(aviso);
}

function crLinkBotao(texto, href) {
  const a = document.createElement("a");
  a.className = "btn btn-ghost btn-small";
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = texto;
  return a;
}

function crAbrirRegras(abrir) {
  const painel = document.getElementById("crRegras");
  painel.hidden = !abrir;
  document.getElementById("crErro").textContent = "";
  if (abrir) {
    const r = crRegrasAtuais();
    document.getElementById("crAtivo").checked = Boolean(r.ativo);
    document.getElementById("crReais").value = numeroParaCampo(r.reais_por_ponto);
    document.getElementById("crPontos").value = String(r.pontos_premio);
    document.getElementById("crPremio").value = r.premio;
  }
}

async function crSalvarRegras() {
  const erro = document.getElementById("crErro");
  erro.textContent = "";
  const reais = lerNumero(document.getElementById("crReais").value);
  const textoPontos = document.getElementById("crPontos").value.trim();
  const premio = document.getElementById("crPremio").value.trim();
  const ativo = document.getElementById("crAtivo").checked;

  if (Number.isNaN(reais) || reais <= 0) {
    erro.textContent = "Informe quantos reais valem 1 ponto (ex.: 1,00).";
    return;
  }
  if (!/^\d+$/.test(textoPontos) || Number(textoPontos) <= 0) {
    erro.textContent = "Informe os pontos para o prêmio com números inteiros (ex.: 100).";
    return;
  }
  if (premio.length < 2) {
    erro.textContent = "Descreva o prêmio (ex.: R$ 10 de desconto).";
    return;
  }

  const atuais = crRegrasAtuais();
  const novas = {
    ativo: ativo,
    reais_por_ponto: reais,
    pontos_premio: Number(textoPontos),
    premio: premio,
    // Marca o início ao ativar pela primeira vez
    inicio: ativo ? (atuais.inicio || new Date().toISOString()) : atuais.inicio
  };

  const botao = document.getElementById("btnCrSalvar");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  try {
    const cliente = await iniciarSupabase();
    const settings = Object.assign({}, crEmpresa.settings || {}, { fidelidade: novas });
    const r = await cliente.from("companies").update({ settings: settings })
      .eq("id", crEmpresa.id).select("id, settings");
    if (r.error) throw r.error;
    if (!r.data || r.data.length === 0) {
      throw new Error("Só a dona/dono ou um administrador pode alterar o programa.");
    }
    crEmpresa = r.data[0];
    crAbrirRegras(false);
    avisar(ativo ? "Programa de fidelidade ativo!" : "Regras salvas.");
    await carregarCresce();
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar regras";
  }
}

async function crResgatar(c, regras) {
  try {
    const cliente = await iniciarSupabase();
    const usuario = await cliente.auth.getUser();
    const r = await cliente.from("activity_log").insert({
      company_id: crEmpresa.id,
      user_id: usuario.data.user.id,
      action: "fidelidade_resgate",
      entity: "customer",
      entity_id: c.id,
      details: { pontos: regras.pontos_premio, premio: regras.premio }
    });
    if (r.error) throw r.error;
    crConfirmandoResgate = null;
    avisar("Prêmio resgatado por " + c.name + ": " + regras.premio);
    await carregarCresce();
  } catch (e) {
    console.error(e);
    crConfirmandoResgate = null;
    avisar("Não foi possível resgatar: " + (e.message || e));
  }
}

async function carregarCresce() {
  const ranking = document.getElementById("crRanking");
  const recompra = document.getElementById("crRecompra");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      crVazio(ranking, "Entre na sua conta para ver o programa.");
      crVazio(recompra, "Entre na sua conta para ver os lembretes.");
      return;
    }
    crVazio(ranking, "Carregando...");
    crVazio(recompra, "Carregando...");

    const empresaId = await obterEmpresaId();
    const desde = new Date(Date.now() - 365 * CR_DIA);
    const respostas = await Promise.all([
      cliente.from("companies").select("id, name, settings").eq("id", empresaId).maybeSingle(),
      cliente.from("customers").select("id, name, phone"),
      cliente.from("sales").select("customer_id, total, created_at")
        .gte("created_at", desde.toISOString())
        .neq("status", "cancelled")
        .not("customer_id", "is", null)
        .order("created_at", { ascending: true })
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    crEmpresa = respostas[0].data || { id: empresaId, settings: {} };
    const nomeEmpresa = crEmpresa.name || document.querySelector(".sidebar-foot").textContent.trim();
    const clientes = respostas[1].data || [];
    const vendas = respostas[2].data || [];
    const regras = crRegrasAtuais();

    // Resgates (só dono/admin conseguem ler o registro de atividades)
    let resgates = [];
    let resgatesVisiveis = true;
    const rr = await cliente.from("activity_log")
      .select("entity_id, details")
      .eq("action", "fidelidade_resgate");
    if (rr.error) resgatesVisiveis = false;
    else resgates = rr.data || [];

    // ---- Fidelidade ----
    const resumo = document.getElementById("crResumoRegras");
    let qtdPremios = 0;
    let qtdNoPrograma = 0;

    if (!regras.ativo) {
      resumo.textContent = "";
      crVazio(ranking, "✦ O programa está desligado. Toque em \"Regras\", defina quanto vale cada ponto e o prêmio, e ative.");
    } else {
      resumo.textContent = "Cada " + moeda(regras.reais_por_ponto) + " = 1 ponto · " +
        regras.pontos_premio + " pontos = " + regras.premio +
        (regras.inicio ? " · desde " + new Date(regras.inicio).toLocaleDateString("pt-BR") : "") +
        (resgatesVisiveis ? "" : " · os resgates só aparecem para a dona/dono ou admin");

      const inicio = regras.inicio ? new Date(regras.inicio) : null;
      const gastoPorCliente = {};
      vendas.forEach(function (v) {
        if (inicio && new Date(v.created_at) < inicio) return;
        gastoPorCliente[v.customer_id] = (gastoPorCliente[v.customer_id] || 0) + Number(v.total);
      });
      const usadoPorCliente = {};
      resgates.forEach(function (r) {
        usadoPorCliente[r.entity_id] = (usadoPorCliente[r.entity_id] || 0) + Number((r.details || {}).pontos || 0);
      });

      const lista = clientes
        .map(function (c) {
          const ganhos = Math.floor((gastoPorCliente[c.id] || 0) / regras.reais_por_ponto);
          return { c: c, pontos: Math.max(0, ganhos - (usadoPorCliente[c.id] || 0)), ganhos: ganhos };
        })
        .filter(function (x) { return x.ganhos > 0; })
        .sort(function (a, b) { return b.pontos - a.pontos; });

      qtdNoPrograma = lista.length;

      if (lista.length === 0) {
        crVazio(ranking, "Nenhum cliente com pontos ainda. Os pontos aparecem quando houver vendas com cliente escolhido.");
      } else {
        ranking.innerHTML = "";
        lista.slice(0, 30).forEach(function (x) {
          const premios = Math.floor(x.pontos / regras.pontos_premio);
          if (premios > 0) qtdPremios += 1;
          const progresso = premios > 0 ? 100 : Math.round(100 * x.pontos / regras.pontos_premio);

          const linha = document.createElement("div");
          linha.className = "list-item";

          const info = document.createElement("div");
          const titulo = document.createElement("p");
          titulo.className = "item-title";
          titulo.textContent = x.c.name;
          if (premios > 0) {
            const selo = document.createElement("span");
            selo.className = "cr-premio";
            selo.textContent = premios > 1 ? premios + " prêmios disponíveis!" : "Prêmio disponível!";
            titulo.appendChild(selo);
          }
          const sub = document.createElement("p");
          sub.className = "item-sub";
          sub.textContent = x.pontos + " ponto(s)" + (premios > 0
            ? ""
            : " · faltam " + (regras.pontos_premio - x.pontos) + " para o prêmio");
          const trilho = document.createElement("div");
          trilho.className = "db-trilho";
          const cheio = document.createElement("div");
          cheio.style.width = Math.max(3, progresso) + "%";
          trilho.appendChild(cheio);
          info.appendChild(titulo);
          info.appendChild(sub);
          info.appendChild(trilho);

          const acoes = document.createElement("div");
          acoes.className = "item-actions";
          if (premios > 0) {
            if (crConfirmandoResgate === x.c.id) {
              const pergunta = document.createElement("span");
              pergunta.className = "item-sub";
              pergunta.textContent = "Usar " + regras.pontos_premio + " pontos?";
              acoes.appendChild(pergunta);
              acoes.appendChild(criarBotao("Confirmar", "btn btn-small", function () { crResgatar(x.c, regras); }));
              acoes.appendChild(criarBotao("Voltar", "btn btn-ghost btn-small", function () {
                crConfirmandoResgate = null;
                carregarCresce();
              }));
            } else {
              const link = crWhats(x.c.phone,
                "Oi, " + crPrimeiroNome(x.c.name) + "! Você juntou " + x.pontos + " pontos na " + nomeEmpresa +
                " e já pode trocar por " + regras.premio + ". Venha aproveitar!");
              if (link) acoes.appendChild(crLinkBotao("Avisar no WhatsApp", link));
              acoes.appendChild(criarBotao("Resgatar", "btn btn-small", function () {
                crConfirmandoResgate = x.c.id;
                carregarCresce();
              }));
            }
          }

          linha.appendChild(info);
          linha.appendChild(acoes);
          ranking.appendChild(linha);
        });
      }
    }

    // ---- Hora de recomprar ----
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const datasPorCliente = {};
    vendas.forEach(function (v) {
      const d = new Date(v.created_at);
      d.setHours(0, 0, 0, 0);
      if (!datasPorCliente[v.customer_id]) datasPorCliente[v.customer_id] = [];
      const lista = datasPorCliente[v.customer_id];
      // Várias compras no mesmo dia contam como uma visita
      if (!lista.length || lista[lista.length - 1].getTime() !== d.getTime()) lista.push(d);
    });

    const atrasados = [];
    clientes.forEach(function (c) {
      const datas = datasPorCliente[c.id];
      if (!datas || datas.length < 2) return;
      const intervalo = Math.round((datas[datas.length - 1] - datas[0]) / CR_DIA / (datas.length - 1));
      if (intervalo < 1) return;
      const semComprar = Math.round((hoje - datas[datas.length - 1]) / CR_DIA);
      if (semComprar > intervalo) {
        atrasados.push({ c: c, intervalo: intervalo, semComprar: semComprar, visitas: datas.length });
      }
    });
    atrasados.sort(function (a, b) { return (b.semComprar - b.intervalo) - (a.semComprar - a.intervalo); });

    if (atrasados.length === 0) {
      crVazio(recompra, "✦ Ninguém atrasado agora. Os lembretes aparecem para clientes com 2 compras ou mais.");
    } else {
      recompra.innerHTML = "";
      atrasados.slice(0, 20).forEach(function (x) {
        const linha = document.createElement("div");
        linha.className = "list-item";
        const info = document.createElement("div");
        const titulo = document.createElement("p");
        titulo.className = "item-title";
        titulo.textContent = x.c.name;
        const sub = document.createElement("p");
        sub.className = "item-sub";
        sub.textContent = "Costuma comprar a cada " + x.intervalo + " dia(s) · está há " + x.semComprar +
          " dia(s) sem comprar · " + x.visitas + " compras no último ano";
        info.appendChild(titulo);
        info.appendChild(sub);

        const acoes = document.createElement("div");
        acoes.className = "item-actions";
        const link = crWhats(x.c.phone,
          "Oi, " + crPrimeiroNome(x.c.name) + "! Tudo bem? Aqui é da " + nomeEmpresa +
          ". Chegaram novidades e lembrei de você. Quer dar uma olhada?");
        if (link) acoes.appendChild(crLinkBotao("WhatsApp", link));

        linha.appendChild(info);
        linha.appendChild(acoes);
        recompra.appendChild(linha);
      });
    }

    document.getElementById("crQtdClientes").textContent = regras.ativo ? String(qtdNoPrograma) : "—";
    document.getElementById("crQtdPremios").textContent = regras.ativo ? String(qtdPremios) : "—";
    document.getElementById("crQtdRecompra").textContent = String(atrasados.length);
  } catch (e) {
    console.error(e);
    crVazio(ranking, "Não foi possível carregar: " + (e.message || e));
    crVazio(recompra, "");
  }
}

document.getElementById("btnCrRegras").addEventListener("click", function () {
  crAbrirRegras(document.getElementById("crRegras").hidden);
});
document.getElementById("btnCrFechar").addEventListener("click", function () { crAbrirRegras(false); });
document.getElementById("btnCrSalvar").addEventListener("click", crSalvarRegras);

document.querySelectorAll('[data-view="cresce"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    mostrarTela("cresce");
    carregarCresce();
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      crEmpresa = null;
      crConfirmandoResgate = null;
      crAbrirRegras(false);
    }
  });
});
// FIM DA PARTE 19

// ===== PARTE 20: Remove o botão de prévia (entrar sem conta) =====
const botaoPrevia = document.getElementById("abtnPrevia");
if (botaoPrevia) botaoPrevia.remove();
// FIM DA PARTE 20
// ===== PARTE 21: Esqueci minha senha / Nova senha =====
// Guarda se a página foi aberta pelo link do e-mail (antes do Supabase limpar o endereço)
let precisaNovaSenha = /type=recovery/.test(window.location.hash);

const estiloSenha = document.createElement("style");
estiloSenha.textContent = `
  .ns-fundo {
    position: fixed; inset: 0; z-index: 300;
    display: grid; place-items: center; padding: 20px;
    background: rgba(10, 10, 10, .45);
    -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  }
  .ns-fundo[hidden] { display: none; }
  .ns-caixa {
    width: 100%; max-width: 400px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 20px; padding: 28px 24px; box-shadow: var(--shadow-lg);
  }
  .ns-caixa h2 { font-size: 20px; font-weight: 600; letter-spacing: -.02em; margin-bottom: 6px; }
  .rs-ok { color: var(--success); font-size: 13px; font-weight: 500; margin-top: 10px; text-align: center; }
`;
document.head.appendChild(estiloSenha);

// ---- 1) Link "Esqueci minha senha" na tela de login ----
const linkEsqueci = document.createElement("button");
linkEsqueci.type = "button";
linkEsqueci.className = "link-btn";
linkEsqueci.id = "btnEsqueciSenha";
linkEsqueci.textContent = "Esqueci minha senha";

const rsMensagem = document.createElement("p");
rsMensagem.className = "rs-ok";
rsMensagem.hidden = true;

btnAuth.after(linkEsqueci);
linkEsqueci.after(rsMensagem);

tabEntrar.addEventListener("click", function () { linkEsqueci.hidden = false; rsMensagem.hidden = true; });
tabCriar.addEventListener("click", function () { linkEsqueci.hidden = true; rsMensagem.hidden = true; });

linkEsqueci.addEventListener("click", async function () {
  limparErros();
  rsMensagem.hidden = true;
  const email = inEmail.value.trim();
  if (!emailValido(email)) {
    falha(inEmail, "Digite seu e-mail no campo acima e toque de novo em \"Esqueci minha senha\".");
    return;
  }

  linkEsqueci.disabled = true;
  linkEsqueci.textContent = "Enviando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });
    if (r.error) throw r.error;
    rsMensagem.textContent = "Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha. Confira também a caixa de spam.";
    rsMensagem.hidden = false;
  } catch (e) {
    console.error(e);
    const msg = e && e.message ? e.message : String(e);
    authErro.textContent = /security purposes|seconds|rate limit/i.test(msg)
      ? "Aguarde um minuto antes de pedir outro link."
      : "Não foi possível enviar o e-mail: " + msg;
  } finally {
    linkEsqueci.disabled = false;
    linkEsqueci.textContent = "Esqueci minha senha";
  }
});

// ---- 2) Janela "Criar nova senha" (quando a pessoa chega pelo link do e-mail) ----
const nsFundo = document.createElement("div");
nsFundo.className = "ns-fundo";
nsFundo.hidden = true;
nsFundo.innerHTML = `
  <div class="ns-caixa" role="dialog" aria-modal="true" aria-labelledby="nsTitulo">
    <h2 id="nsTitulo">Criar nova senha</h2>
    <p class="item-sub" style="margin-bottom:18px;">Escolha uma nova senha para entrar na ARYA.</p>
    <div class="field">
      <label for="nsSenha">Nova senha</label>
      <input id="nsSenha" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
    </div>
    <div class="field">
      <label for="nsSenha2">Confirmar nova senha</label>
      <input id="nsSenha2" type="password" autocomplete="new-password" placeholder="Repita a senha" />
    </div>
    <p class="form-error" id="nsErro" role="alert"></p>
    <button class="btn btn-full" id="btnNsSalvar" type="button">Salvar nova senha</button>
  </div>
`;
document.body.appendChild(nsFundo);

function abrirNovaSenha() {
  precisaNovaSenha = false;
  document.getElementById("nsSenha").value = "";
  document.getElementById("nsSenha2").value = "";
  document.getElementById("nsErro").textContent = "";
  nsFundo.hidden = false;
  document.getElementById("nsSenha").focus();
}

document.getElementById("btnNsSalvar").addEventListener("click", async function () {
  const erro = document.getElementById("nsErro");
  const senha = document.getElementById("nsSenha").value;
  const senha2 = document.getElementById("nsSenha2").value;
  erro.textContent = "";

  if (senha.length < 8) {
    erro.textContent = "A senha precisa ter pelo menos 8 caracteres.";
    return;
  }
  if (senha !== senha2) {
    erro.textContent = "As senhas não são iguais.";
    return;
  }

  const botao = document.getElementById("btnNsSalvar");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.auth.updateUser({ password: senha });
    if (r.error) throw r.error;
    nsFundo.hidden = true;
    avisar("Senha nova salva! Você já está dentro da ARYA.");
  } catch (e) {
    console.error(e);
    const msg = e && e.message ? e.message : String(e);
    erro.textContent = /different from the old/i.test(msg)
      ? "A nova senha precisa ser diferente da antiga."
      : "Não foi possível salvar: " + msg;
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar nova senha";
  }
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (evento === "PASSWORD_RECOVERY" || (precisaNovaSenha && sessao)) {
      setTimeout(abrirNovaSenha, 400);
    }
  });
});
// FIM DA PARTE 21
// ===== PARTE 22b: Aceite dos Termos no "Criar conta" =====
const TERMOS_VERSAO = "2026-11";

const termosCaixa = document.createElement("label");
termosCaixa.id = "termosCaixa";
termosCaixa.style.cssText = "display:flex; align-items:flex-start; gap:10px; margin:4px 0 14px; font-size:13px; color:var(--muted); line-height:1.4; cursor:pointer;";
termosCaixa.innerHTML = `
  <input id="termosAceite" type="checkbox" style="width:18px; height:18px; flex-shrink:0; margin-top:1px; accent-color:#0a0a0a;" />
  <span>Li e aceito os <a href="termos.html" target="_blank" rel="noopener" style="color:var(--text); font-weight:600;">Termos de Uso</a>
  e a <a href="termos.html#privacidade" target="_blank" rel="noopener" style="color:var(--text); font-weight:600;">Política de Privacidade</a> da ARYA.</span>
`;
fieldConfirma.after(termosCaixa);

const termosAceite = document.getElementById("termosAceite");

// A caixinha aparece junto com o campo "Confirmar senha" (só no Criar conta)
function sincronizarTermos() {
  termosCaixa.style.display = fieldConfirma.hidden ? "none" : "flex";
  if (fieldConfirma.hidden) termosAceite.checked = false;
}
new MutationObserver(sincronizarTermos).observe(fieldConfirma, { attributes: true, attributeFilter: ["hidden"] });
sincronizarTermos();

// Bloqueia o cadastro sem o aceite (roda antes do envio normal do formulário)
let termosPendentes = false;
document.addEventListener("submit", function (evento) {
  if (evento.target !== formAuth || !modoCadastro) return;
  if (!termosAceite.checked) {
    evento.preventDefault();
    evento.stopPropagation();
    authErro.textContent = "Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade.";
    termosCaixa.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  termosPendentes = true;
}, true);

// Guarda na conta a data e a versão dos termos aceitos (comprovação para a LGPD)
iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!termosPendentes || !sessao) return;
    termosPendentes = false;
    setTimeout(async function () {
      try {
        const r = await cliente.auth.updateUser({
          data: { termos_aceitos_em: new Date().toISOString(), termos_versao: TERMOS_VERSAO }
        });
        if (r.error) throw r.error;
      } catch (e) {
        console.error("Não foi possível registrar o aceite dos termos:", e);
      }
    }, 0);
  });
});
// FIM DA PARTE 22b
// ===== PARTE 23: Botão "Mais" na barra de baixo (celular) =====
const MAIS_ITENS = [
  { view: "fornecedores", ico: "▤", nome: "Fornecedores" },
  { view: "orcamentos", ico: "◇", nome: "Orçamentos" },
  { view: "relatorios", ico: "▥", nome: "Relatórios" },
  { view: "cresce", ico: "◎", nome: "Cresce" },
  { view: "configuracoes", ico: "⚙", nome: "Configurações" }
];

const estiloMais = document.createElement("style");
estiloMais.textContent = `
  @media (max-width: 768px) {
    .bottombar { grid-template-columns: repeat(6, 1fr) !important; }
  }
  .mais-fundo {
    position: fixed; inset: 0; z-index: 90;
    background: rgba(10, 10, 10, .35);
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
  }
  .mais-fundo[hidden] { display: none; }
  .mais-painel {
    position: absolute; left: 0; right: 0; bottom: 0;
    background: var(--surface);
    border-top: 1px solid var(--border);
    border-radius: 20px 20px 0 0;
    padding: 10px 16px calc(20px + env(safe-area-inset-bottom));
    box-shadow: var(--shadow-lg);
    animation: maisSobe .22s ease;
  }
  @keyframes maisSobe { from { transform: translateY(100%); } to { transform: none; } }
  .mais-alca { width: 40px; height: 4px; border-radius: 999px; background: var(--border-strong); margin: 0 auto 14px; }
  .mais-titulo { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .09em; color: var(--muted); margin: 0 4px 8px; }
  .mais-item {
    display: flex; align-items: center; gap: 14px; width: 100%;
    padding: 14px 12px; border-radius: 12px;
    font-size: 16px; font-weight: 500; text-align: left; color: var(--text);
  }
  .mais-item:active { background: var(--surface-2); }
  .mais-item .ico { width: 22px; font-size: 18px; text-align: center; }
  .mais-item.ativo { background: var(--surface-2); font-weight: 600; }
`;
document.head.appendChild(estiloMais);

const barraBaixo = document.querySelector(".bottombar");
if (barraBaixo && !document.getElementById("tabMais")) {
  // Botão "Mais"
  const tabMais = document.createElement("button");
  tabMais.id = "tabMais";
  tabMais.type = "button";
  tabMais.className = "tab";
  tabMais.setAttribute("aria-label", "Mais opções");
  const icoMais = document.createElement("span");
  icoMais.textContent = "⋯";
  icoMais.style.fontSize = "16px";
  tabMais.appendChild(icoMais);
  tabMais.appendChild(document.createTextNode("Mais"));
  barraBaixo.appendChild(tabMais);

  // Painel que sobe de baixo
  const maisFundo = document.createElement("div");
  maisFundo.className = "mais-fundo";
  maisFundo.hidden = true;
  const maisPainel = document.createElement("div");
  maisPainel.className = "mais-painel";
  maisPainel.setAttribute("role", "dialog");
  maisPainel.setAttribute("aria-label", "Mais opções");
  maisPainel.appendChild(Object.assign(document.createElement("div"), { className: "mais-alca" }));
  maisPainel.appendChild(Object.assign(document.createElement("p"), { className: "mais-titulo", textContent: "Mais" }));

  let viewAtualMais = null;

  MAIS_ITENS.forEach(function (it) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "mais-item";
    item.dataset.alvo = it.view;
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.textContent = it.ico;
    item.appendChild(ico);
    item.appendChild(document.createTextNode(it.nome));
    item.addEventListener("click", function () {
      // Usa o mesmo botão do menu lateral, que já carrega os dados da tela
      const original = document.querySelector('.nav [data-view="' + it.view + '"]');
      if (original) original.click();
      else mostrarTela(it.view);
      viewAtualMais = it.view;
      tabMais.classList.add("active");
      fecharMais();
    });
    maisPainel.appendChild(item);
  });

  maisFundo.appendChild(maisPainel);
  document.body.appendChild(maisFundo);

  function abrirMais() {
    maisPainel.querySelectorAll(".mais-item").forEach(function (b) {
      b.classList.toggle("ativo", b.dataset.alvo === viewAtualMais && tabMais.classList.contains("active"));
    });
    maisFundo.hidden = false;
  }
  function fecharMais() {
    maisFundo.hidden = true;
  }

  tabMais.addEventListener("click", function () {
    if (maisFundo.hidden) abrirMais();
    else fecharMais();
  });
  maisFundo.addEventListener("click", function (e) {
    if (e.target === maisFundo) fecharMais();
  });

  // Ao tocar num botão normal da barra (Início, Clientes...), o "Mais" sai do destaque
  barraBaixo.querySelectorAll(".tab[data-view]").forEach(function (b) {
    b.addEventListener("click", function () {
      tabMais.classList.remove("active");
      viewAtualMais = null;
    });
  });
  const cfgTopo = document.getElementById("btnCfgTopo");
  if (cfgTopo) {
    cfgTopo.addEventListener("click", function () {
      viewAtualMais = "configuracoes";
      tabMais.classList.add("active");
    });
  }
}
// FIM DA PARTE 23
// ===== PARTE 24c: Grade de tamanhos e cores (tela de Produtos) =====
const gradePainel = document.createElement("div");
gradePainel.className = "form-panel";
gradePainel.id = "painelGrade";
gradePainel.hidden = true;
gradePainel.innerHTML = `
  <div class="card-head" style="margin-bottom:8px;">
    <h3 id="grTitulo" style="margin:0;">Grade</h3>
    <button class="btn btn-ghost btn-small" id="btnGrFechar" type="button">Fechar</button>
  </div>
  <p class="item-sub" id="grResumo"></p>
  <p class="item-sub" id="grAviso" style="color:#b45309; margin-top:6px;" hidden></p>
  <div id="grLista" class="list"></div>

  <div id="grMov" hidden>
    <h3 style="margin-top:18px;">Movimentar estoque</h3>
    <div class="field">
      <label for="grMovVar">Variação</label>
      <select id="grMovVar"></select>
    </div>
    <div class="form-actions" id="grMovTipos">
      <button class="btn btn-small" type="button" data-tipo="in">Entrada</button>
      <button class="btn btn-ghost btn-small" type="button" data-tipo="out">Saída</button>
      <button class="btn btn-ghost btn-small" type="button" data-tipo="adjustment">Ajuste</button>
    </div>
    <p class="item-sub" id="grMovDica"></p>
    <div class="field-row">
      <div class="field">
        <label for="grMovQtd" id="grMovQtdLabel">Quantidade</label>
        <input id="grMovQtd" type="text" inputmode="numeric" placeholder="0" />
      </div>
      <div class="field">
        <label for="grMovMotivo">Motivo (opcional)</label>
        <input id="grMovMotivo" type="text" placeholder="Ex.: Chegou mercadoria" />
      </div>
    </div>
    <p class="form-error" id="grMovErro" role="alert"></p>
    <div class="form-actions">
      <button class="btn" id="btnGrMovConfirmar" type="button">Confirmar</button>
    </div>
  </div>

  <h3 style="margin-top:18px;">Adicionar variações</h3>
  <p class="item-sub" style="margin:-6px 0 12px;">Separe por vírgula para criar várias de uma vez. Ex.: tamanhos <strong>P, M, G</strong> e cores <strong>Preto, Branco</strong>.</p>
  <div class="field-row">
    <div class="field">
      <label for="grTamanhos">Tamanhos</label>
      <input id="grTamanhos" type="text" placeholder="Ex.: P, M, G, GG" />
    </div>
    <div class="field">
      <label for="grCores">Cores</label>
      <input id="grCores" type="text" placeholder="Ex.: Preto, Branco" />
    </div>
  </div>
  <div class="field">
    <label for="grQtd">Quantidade inicial de cada variação</label>
    <input id="grQtd" type="text" inputmode="numeric" placeholder="0" />
  </div>
  <p class="form-error" id="grErro" role="alert"></p>
  <div class="form-actions">
    <button class="btn" id="btnGrAdicionar" type="button">Adicionar à grade</button>
  </div>
`;
painelEstoque.after(gradePainel);

let gradeCache = {};          // { id do produto: [variações] }
let gradeProdutoId = null;
let grMovTipo = "in";
let grConfirmandoExcluir = null;

function rotuloVariacao(v) {
  return [v.size, v.color].filter(Boolean).join(" / ");
}

async function carregarGrade() {
  const cliente = await iniciarSupabase();
  const sessao = await cliente.auth.getSession();
  if (!sessao.data || !sessao.data.session) {
    gradeCache = {};
    return;
  }
  const r = await cliente
    .from("product_variants")
    .select("id, product_id, size, color, sku, stock_quantity, created_at")
    .order("created_at", { ascending: true });
  if (r.error) throw r.error;
  const mapa = {};
  (r.data || []).forEach(function (v) {
    if (!mapa[v.product_id]) mapa[v.product_id] = [];
    mapa[v.product_id].push(v);
  });
  gradeCache = mapa;
}

function grTexto(id, texto) {
  document.getElementById(id).textContent = texto;
}

function grDefinirTipo(tipo) {
  grMovTipo = tipo;
  document.querySelectorAll("#grMovTipos [data-tipo]").forEach(function (b) {
    b.className = b.dataset.tipo === tipo ? "btn btn-small" : "btn btn-ghost btn-small";
  });
  grTexto("grMovDica", dicasTipo[tipo]);
  grTexto("grMovQtdLabel", tipo === "adjustment" ? "Quantidade contada" : "Quantidade");
  grTexto("grMovErro", "");
}

function desenharGrade() {
  const p = produtosCache.find(function (x) { return x.id === gradeProdutoId; });
  if (!p) return;
  const vars = gradeCache[p.id] || [];

  grTexto("grTitulo", "Grade: " + p.name);
  grTexto("grResumo", vars.length
    ? "Total em estoque: " + p.stock_quantity + " unidade(s) em " + vars.length + " variação(ões)."
    : "Este produto ainda não tem grade.");

  const aviso = document.getElementById("grAviso");
  if (vars.length === 0 && p.stock_quantity > 0) {
    aviso.textContent = "Este produto tem " + p.stock_quantity + " unidade(s) sem grade. Ao criar a grade, " +
      "o estoque passa a ser a soma das variações: informe a quantidade de cada uma.";
    aviso.hidden = false;
  } else {
    aviso.hidden = true;
  }

  const lista = document.getElementById("grLista");
  lista.innerHTML = "";
  if (vars.length === 0) {
    const vazio = document.createElement("div");
    vazio.className = "empty";
    vazio.textContent = "Nenhuma variação ainda. Adicione tamanhos e/ou cores abaixo.";
    lista.appendChild(vazio);
  }

  vars.forEach(function (v) {
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const titulo = document.createElement("p");
    titulo.className = "item-title";
    titulo.textContent = rotuloVariacao(v);
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = "Estoque " + v.stock_quantity +
      (v.stock_quantity <= 0 ? " · ⚠ esgotado" : "") +
      (v.sku ? " · código " + v.sku : "");
    info.appendChild(titulo);
    info.appendChild(sub);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    if (grConfirmandoExcluir === v.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = v.stock_quantity > 0
        ? "Excluir? " + v.stock_quantity + " un. saem do estoque."
        : "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        grExcluir(v.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        grConfirmandoExcluir = null;
        desenharGrade();
      }));
    } else {
      acoes.appendChild(criarBotao("Movimentar", "btn btn-ghost btn-small", function () {
        document.getElementById("grMovVar").value = v.id;
        document.getElementById("grMov").scrollIntoView({ behavior: "smooth", block: "center" });
        document.getElementById("grMovQtd").focus();
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        grConfirmandoExcluir = v.id;
        desenharGrade();
      }));
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    lista.appendChild(linha);
  });

  // Área de movimentação
  const mov = document.getElementById("grMov");
  const sel = document.getElementById("grMovVar");
  mov.hidden = vars.length === 0;
  const atual = sel.value;
  sel.innerHTML = "";
  vars.forEach(function (v) {
    const o = document.createElement("option");
    o.value = v.id;
    o.textContent = rotuloVariacao(v) + " · estoque " + v.stock_quantity;
    sel.appendChild(o);
  });
  if (vars.some(function (v) { return v.id === atual; })) sel.value = atual;
}

function abrirGrade(p) {
  fecharFormProduto();
  fecharEstoque();
  fecharCategorias();
  gradeProdutoId = p.id;
  grConfirmandoExcluir = null;
  ["grTamanhos", "grCores", "grQtd", "grMovQtd", "grMovMotivo"].forEach(function (id) {
    document.getElementById(id).value = "";
  });
  grTexto("grErro", "");
  grDefinirTipo("in");
  desenharGrade();
  gradePainel.hidden = false;
  gradePainel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function fecharGrade() {
  gradeProdutoId = null;
  grConfirmandoExcluir = null;
  gradePainel.hidden = true;
}

async function grRecarregar() {
  await carregarGrade();
  await carregarProdutos();
  desenharGrade();
}

function grLista(texto) {
  return texto.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
}

async function grAdicionar() {
  const erro = document.getElementById("grErro");
  erro.textContent = "";
  const tamanhos = grLista(document.getElementById("grTamanhos").value);
  const cores = grLista(document.getElementById("grCores").value);
  const textoQtd = document.getElementById("grQtd").value.trim();

  if (tamanhos.length === 0 && cores.length === 0) {
    erro.textContent = "Informe pelo menos um tamanho ou uma cor.";
    return;
  }
  if (textoQtd && !/^\d+$/.test(textoQtd)) {
    erro.textContent = "Quantidade inicial deve ser um número inteiro (ex.: 5).";
    return;
  }
  const qtd = textoQtd ? Number(textoQtd) : 0;

  // Todas as combinações de tamanho x cor
  const combinacoes = [];
  if (tamanhos.length && cores.length) {
    tamanhos.forEach(function (t) { cores.forEach(function (c) { combinacoes.push([t, c]); }); });
  } else if (tamanhos.length) {
    tamanhos.forEach(function (t) { combinacoes.push([t, null]); });
  } else {
    cores.forEach(function (c) { combinacoes.push([null, c]); });
  }
  if (combinacoes.length > 60) {
    erro.textContent = "São " + combinacoes.length + " combinações. Crie no máximo 60 de cada vez.";
    return;
  }

  const botao = document.getElementById("btnGrAdicionar");
  botao.disabled = true;
  let criadas = 0;
  const falhas = [];
  try {
    const cliente = await iniciarSupabase();
    for (let i = 0; i < combinacoes.length; i++) {
      botao.textContent = "Criando " + (i + 1) + " de " + combinacoes.length + "...";
      const r = await cliente.rpc("create_variant", {
        p_product_id: gradeProdutoId,
        p_size: combinacoes[i][0],
        p_color: combinacoes[i][1],
        p_initial: qtd
      });
      if (r.error) falhas.push([combinacoes[i][0], combinacoes[i][1]].filter(Boolean).join(" / ") + ": " + r.error.message);
      else criadas += 1;
    }
    document.getElementById("grTamanhos").value = "";
    document.getElementById("grCores").value = "";
    document.getElementById("grQtd").value = "";
    await grRecarregar();
    if (falhas.length) erro.textContent = falhas.length + " não criada(s). " + falhas[0];
    if (criadas) avisar(criadas + " variação(ões) criada(s).");
  } catch (e) {
    console.error(e);
    erro.textContent = "Não foi possível criar: " + (e.message || e);
  } finally {
    botao.disabled = false;
    botao.textContent = "Adicionar à grade";
  }
}

async function grMovimentar() {
  const erro = document.getElementById("grMovErro");
  erro.textContent = "";
  const variante = document.getElementById("grMovVar").value;
  const texto = document.getElementById("grMovQtd").value.trim();

  if (!variante) {
    erro.textContent = "Escolha a variação.";
    return;
  }
  if (!/^\d+$/.test(texto)) {
    erro.textContent = "Digite a quantidade só com números inteiros (ex.: 5).";
    return;
  }
  const quantidade = Number(texto);
  if (grMovTipo !== "adjustment" && quantidade === 0) {
    erro.textContent = "A quantidade precisa ser maior que zero.";
    return;
  }

  const botao = document.getElementById("btnGrMovConfirmar");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("adjust_variant_stock", {
      p_variant_id: variante,
      p_type: grMovTipo,
      p_quantity: quantidade,
      p_reason: document.getElementById("grMovMotivo").value.trim() || null
    });
    if (r.error) throw r.error;
    avisar(nomesTipo[grMovTipo] + " registrada. Novo saldo da variação: " + r.data);
    document.getElementById("grMovQtd").value = "";
    document.getElementById("grMovMotivo").value = "";
    await grRecarregar();
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    botao.disabled = false;
    botao.textContent = "Confirmar";
  }
}

async function grExcluir(id) {
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("delete_variant", { p_variant_id: id });
    if (r.error) throw r.error;
    grConfirmandoExcluir = null;
    avisar("Variação excluída.");
    await grRecarregar();
  } catch (e) {
    console.error(e);
    grConfirmandoExcluir = null;
    avisar("Não foi possível excluir: " + (e.message || e));
    desenharGrade();
  }
}

document.getElementById("btnGrFechar").addEventListener("click", fecharGrade);
document.getElementById("btnGrAdicionar").addEventListener("click", grAdicionar);
document.getElementById("btnGrMovConfirmar").addEventListener("click", grMovimentar);
document.querySelectorAll("#grMovTipos [data-tipo]").forEach(function (b) {
  b.addEventListener("click", function () { grDefinirTipo(b.dataset.tipo); });
});
btnNovoProduto.addEventListener("click", fecharGrade);
document.getElementById("btnCategorias").addEventListener("click", fecharGrade);

// Nova versão da lista de produtos: filtros + resumo da grade + botão Grade
// (substitui a anterior; o navegador usa a última)
function desenharProdutos() {
  atualizarOpcoesFiltro();

  const termo = prBuscaEl.value.trim().toLowerCase();
  const categoria = selFiltroCategoria.value;
  const soBaixo = chkFiltroBaixo.checked;

  const filtrados = produtosCache.filter(function (p) {
    if (!p.name.toLowerCase().includes(termo)) return false;
    if (categoria === "__sem__" && p.category_id) return false;
    if (categoria && categoria !== "__sem__" && p.category_id !== categoria) return false;
    if (soBaixo && !estaComEstoqueBaixo(p)) return false;
    return true;
  });

  if (filtrados.length === 0) {
    mostrarMensagemProdutos(
      produtosCache.length === 0
        ? "Nenhum produto cadastrado ainda."
        : "Nenhum produto encontrado com esses filtros."
    );
    return;
  }

  listaProdutosEl.innerHTML = "";

  filtrados.forEach(function (p) {
    const vars = gradeCache[p.id] || [];
    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = p.name;

    const detalhes = document.createElement("p");
    detalhes.className = "item-sub";
    let texto =
      nomeCategoria(p.category_id) +
      " · Venda " + moeda(p.sale_price) +
      " · Custo " + moeda(p.cost_price) +
      " · Estoque " + p.stock_quantity;
    if (estaComEstoqueBaixo(p)) texto += " · ⚠ Estoque baixo";
    detalhes.textContent = texto;

    info.appendChild(nome);
    info.appendChild(detalhes);

    if (vars.length) {
      const grade = document.createElement("p");
      grade.className = "item-sub";
      const mostrar = vars.slice(0, 8).map(function (v) {
        return rotuloVariacao(v) + " " + v.stock_quantity;
      }).join(" · ");
      const esgotadas = vars.filter(function (v) { return v.stock_quantity <= 0; }).length;
      grade.textContent = "Grade: " + mostrar +
        (vars.length > 8 ? " · +" + (vars.length - 8) : "") +
        (esgotadas ? " · ⚠ " + esgotadas + " esgotada(s)" : "");
      info.appendChild(grade);
    }

    const acoes = document.createElement("div");
    acoes.className = "item-actions";

    if (confirmandoProdutoId === p.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () {
        excluirProduto(p.id);
      }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        desenharProdutos();
      }));
    } else {
      if (!vars.length) {
        acoes.appendChild(criarBotao("Estoque", "btn btn-ghost btn-small", function () {
          confirmandoProdutoId = null;
          fecharGrade();
          abrirEstoque(p);
        }));
      }
      acoes.appendChild(criarBotao("Grade", vars.length ? "btn btn-small" : "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        abrirGrade(p);
      }));
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = null;
        fecharEstoque();
        fecharCategorias();
        fecharGrade();
        abrirFormProduto(p);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoProdutoId = p.id;
        desenharProdutos();
      }));
    }

    const bloco = document.createElement("div");
    bloco.style.display = "flex";
    bloco.style.alignItems = "center";
    bloco.style.gap = "12px";
    bloco.appendChild(criarMiniatura(p));
    bloco.appendChild(info);

    linha.appendChild(bloco);
    linha.appendChild(acoes);
    listaProdutosEl.appendChild(linha);
  });
}

// Carrega a grade ao abrir Produtos
document.querySelectorAll('[data-view="produtos"]').forEach(function (botao) {
  botao.addEventListener("click", async function () {
    try {
      await carregarGrade();
      if (produtosCache.length) desenharProdutos();
    } catch (e) {
      console.error("Grade:", e);
    }
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      gradeCache = {};
      fecharGrade();
    }
  });
});
// FIM DA PARTE 24c
// ===== PARTE 24d: Tamanho/cor na Venda e no Orçamento =====
// As funções abaixo substituem as versões anteriores (o navegador usa a última).

function mesmoItem(item, productId, variantId) {
  return item.product_id === productId && (item.variant_id || null) === (variantId || null);
}

function variacoesDe(productId) {
  return gradeCache[productId] || [];
}

function buscarVariacao(productId, variantId) {
  return variacoesDe(productId).find(function (v) { return v.id === variantId; });
}

function nomeComVariacao(nome, rotulo) {
  return rotulo ? nome + " (" + rotulo + ")" : nome;
}

function criarCampoVariacao(id) {
  const campo = document.createElement("div");
  campo.className = "field";
  campo.hidden = true;
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = "Tamanho / cor";
  const sel = document.createElement("select");
  sel.id = id;
  campo.appendChild(label);
  campo.appendChild(sel);
  return campo;
}

function preencherVariacoes(campo, sel, productId, bloquearEsgotadas) {
  const vars = variacoesDe(productId);
  sel.innerHTML = "";
  if (!productId || vars.length === 0) {
    campo.hidden = true;
    return;
  }
  const vazio = document.createElement("option");
  vazio.value = "";
  vazio.textContent = "Escolha o tamanho/cor";
  sel.appendChild(vazio);
  vars.forEach(function (v) {
    const o = document.createElement("option");
    o.value = v.id;
    o.textContent = rotuloVariacao(v) + " · estoque " + v.stock_quantity;
    if (bloquearEsgotadas && v.stock_quantity <= 0) o.disabled = true;
    sel.appendChild(o);
  });
  campo.hidden = false;
}

// ---------- VENDAS ----------
const vdVarCampo = criarCampoVariacao("vdVariacao");
selVdProduto.closest(".field-row").after(vdVarCampo);
const selVdVariacao = document.getElementById("vdVariacao");

function vdAtualizarVariacoes() {
  preencherVariacoes(vdVarCampo, selVdVariacao, selVdProduto.value, true);
}
selVdProduto.addEventListener("change", vdAtualizarVariacoes);

function vdAdicionarItem() {
  vdErroEl.textContent = "";
  const id = selVdProduto.value;
  if (!id) {
    vdErroEl.textContent = "Escolha um produto.";
    return;
  }
  const texto = inVdQtd.value.trim() || "1";
  if (!/^\d+$/.test(texto) || Number(texto) <= 0) {
    vdErroEl.textContent = "Quantidade inválida. Use números inteiros (ex.: 2).";
    return;
  }
  const qtd = Number(texto);
  const p = vdBuscarProduto(id);
  const vars = variacoesDe(id);
  let variante = null;
  let disponivel = p.stock_quantity;
  let rotulo = "";

  if (vars.length) {
    const vid = selVdVariacao.value;
    if (!vid) {
      vdErroEl.textContent = "Escolha o tamanho/cor de \"" + p.name + "\".";
      return;
    }
    const v = buscarVariacao(id, vid);
    variante = v.id;
    disponivel = v.stock_quantity;
    rotulo = rotuloVariacao(v);
  }

  const existente = vdCarrinho.find(function (x) { return mesmoItem(x, id, variante); });
  const jaNoCarrinho = existente ? existente.quantity : 0;
  if (jaNoCarrinho + qtd > disponivel) {
    vdErroEl.textContent = "Estoque insuficiente para \"" + nomeComVariacao(p.name, rotulo) + "\". Disponível: " + disponivel;
    return;
  }

  if (existente) existente.quantity += qtd;
  else vdCarrinho.push({ product_id: id, variant_id: variante, quantity: qtd });

  inVdQtd.value = "";
  selVdProduto.value = "";
  vdAtualizarVariacoes();
  vdDesenharCarrinho();
}

function vdDesenharCarrinho() {
  if (vdCarrinho.length === 0) {
    vdMensagem(vdCarrinhoEl, "Nenhum produto adicionado.");
    vdAtualizarResumo();
    return;
  }

  vdCarrinhoEl.innerHTML = "";
  vdCarrinho.forEach(function (item) {
    const p = vdBuscarProduto(item.product_id);
    if (!p) return;
    const v = item.variant_id ? buscarVariacao(item.product_id, item.variant_id) : null;

    const linha = document.createElement("div");
    linha.className = "list-item";

    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = nomeComVariacao(p.name, v ? rotuloVariacao(v) : "");
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = item.quantity + " × " + moeda(p.sale_price) + " = " +
      moeda(Number(p.sale_price) * item.quantity);
    info.appendChild(nome);
    info.appendChild(sub);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    acoes.appendChild(criarBotao("Remover", "btn btn-ghost btn-small", function () {
      vdCarrinho = vdCarrinho.filter(function (x) { return !mesmoItem(x, item.product_id, item.variant_id); });
      vdDesenharCarrinho();
    }));

    linha.appendChild(info);
    linha.appendChild(acoes);
    vdCarrinhoEl.appendChild(linha);
  });
  vdAtualizarResumo();
}

function vdLimparFormulario() {
  vdCarrinho = [];
  selVdCliente.value = "";
  selVdProduto.value = "";
  inVdQtd.value = "";
  selVdPagamento.value = "pix";
  inVdDesconto.value = "";
  inVdNotas.value = "";
  vdErroEl.textContent = "";
  vdAtualizarVariacoes();
  vdDesenharCarrinho();
}

async function vdFinalizar() {
  vdErroEl.textContent = "";
  if (vdCarrinho.length === 0) {
    vdErroEl.textContent = "Adicione pelo menos um produto à venda.";
    return;
  }
  const desconto = lerNumero(inVdDesconto.value);
  if (Number.isNaN(desconto)) {
    vdErroEl.textContent = "Desconto inválido. Use números, como 10,00.";
    return;
  }
  const subtotal = vdSubtotal();
  if (desconto > subtotal) {
    vdErroEl.textContent = "O desconto não pode ser maior que o valor da venda.";
    return;
  }

  btnFinalizarVenda.disabled = true;
  btnFinalizarVenda.textContent = "Registrando...";

  try {
    const cliente = await iniciarSupabase();
    const resposta = await cliente.rpc("create_sale", {
      p_items: vdCarrinho.map(function (x) {
        const item = { product_id: x.product_id, quantity: x.quantity };
        if (x.variant_id) item.variant_id = x.variant_id;
        return item;
      }),
      p_payment_method: selVdPagamento.value,
      p_customer_id: selVdCliente.value || null,
      p_discount: desconto,
      p_notes: inVdNotas.value.trim() || null
    });
    if (resposta.error) throw resposta.error;

    avisar("Venda registrada: " + moeda(subtotal - desconto));
    vdLimparFormulario();
    vdFecharPainel();
    await carregarVendas();
  } catch (e) {
    console.error(e);
    vdErroEl.textContent = e && e.message ? e.message : String(e);
  } finally {
    btnFinalizarVenda.disabled = false;
    btnFinalizarVenda.textContent = "Finalizar venda";
  }
}

async function carregarVendas() {
  vdMensagem(listaVendasEl, "Carregando vendas...");

  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      vdMensagem(listaVendasEl, "Entre na sua conta para ver as vendas.");
      return;
    }

    const respostas = await Promise.all([
      cliente.from("customers").select("id, name").order("name", { ascending: true }),
      cliente.from("products").select("id, name, sale_price, stock_quantity").order("name", { ascending: true }),
      cliente.from("sales")
        .select("id, customer_id, subtotal, discount, total, payment_method, status, notes, created_at")
        .order("created_at", { ascending: false })
        .limit(30)
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    vdClientes = respostas[0].data || [];
    vdProdutos = respostas[1].data || [];
    vdVendas = respostas[2].data || [];
    await carregarGrade();

    vdItensPorVenda = {};
    if (vdVendas.length > 0) {
      const ids = vdVendas.map(function (v) { return v.id; });
      const itensResp = await cliente
        .from("sale_items")
        .select("sale_id, product_name, variant_label, quantity, total")
        .in("sale_id", ids);
      if (itensResp.error) throw itensResp.error;
      (itensResp.data || []).forEach(function (i) {
        i.product_name = nomeComVariacao(i.product_name, i.variant_label);
        if (!vdItensPorVenda[i.sale_id]) vdItensPorVenda[i.sale_id] = [];
        vdItensPorVenda[i.sale_id].push(i);
      });
    }

    // Tira do carrinho itens que não existem mais
    vdCarrinho = vdCarrinho.filter(function (x) {
      return vdBuscarProduto(x.product_id) && (!x.variant_id || buscarVariacao(x.product_id, x.variant_id));
    });

    vdConfirmandoCancelId = null;
    vdPreencherSelects();
    vdAtualizarVariacoes();
    vdDesenharCarrinho();
    desenharVendas();
  } catch (e) {
    console.error(e);
    vdMensagem(listaVendasEl, "Não foi possível carregar as vendas: " + (e.message || e));
  }
}

// ---------- ORÇAMENTOS ----------
const ocVarCampo = criarCampoVariacao("ocVariacao");
selOcProduto.closest(".field-row").after(ocVarCampo);
const selOcVariacao = document.getElementById("ocVariacao");

function ocAtualizarVariacoes() {
  // No orçamento as esgotadas aparecem (dá para orçar para encomenda)
  preencherVariacoes(ocVarCampo, selOcVariacao, selOcProduto.value, false);
}
selOcProduto.addEventListener("change", ocAtualizarVariacoes);

function ocAdicionarItem() {
  ocErroEl.textContent = "";
  const id = selOcProduto.value;
  if (!id) {
    ocErroEl.textContent = "Escolha um produto.";
    return;
  }
  const texto = inOcQtd.value.trim() || "1";
  if (!/^\d+$/.test(texto) || Number(texto) <= 0) {
    ocErroEl.textContent = "Quantidade inválida. Use números inteiros (ex.: 2).";
    return;
  }
  const p = ocProduto(id);
  let variante = null;
  if (variacoesDe(id).length) {
    variante = selOcVariacao.value || null;
    if (!variante) {
      ocErroEl.textContent = "Escolha o tamanho/cor de \"" + p.name + "\".";
      return;
    }
  }

  const existente = ocCarrinho.find(function (x) { return mesmoItem(x, id, variante); });
  if (existente) existente.quantity += Number(texto);
  else ocCarrinho.push({ product_id: id, variant_id: variante, quantity: Number(texto) });

  inOcQtd.value = "";
  selOcProduto.value = "";
  ocAtualizarVariacoes();
  ocDesenharCarrinho();
}

function ocDesenharCarrinho() {
  if (ocCarrinho.length === 0) {
    ocVazio(ocItensEl, "Nenhum produto adicionado.");
    ocAtualizarResumo();
    return;
  }
  ocItensEl.innerHTML = "";
  ocCarrinho.forEach(function (it) {
    const p = ocProduto(it.product_id);
    if (!p) return;
    const v = it.variant_id ? buscarVariacao(it.product_id, it.variant_id) : null;

    const linha = document.createElement("div");
    linha.className = "list-item";
    const info = document.createElement("div");
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = nomeComVariacao(p.name, v ? rotuloVariacao(v) : "");
    const sub = document.createElement("p");
    sub.className = "item-sub";
    sub.textContent = it.quantity + " × " + moeda(p.sale_price) + " = " + moeda(Number(p.sale_price) * it.quantity);
    info.appendChild(nome);
    info.appendChild(sub);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    acoes.appendChild(criarBotao("Remover", "btn btn-ghost btn-small", function () {
      ocCarrinho = ocCarrinho.filter(function (x) { return !mesmoItem(x, it.product_id, it.variant_id); });
      ocDesenharCarrinho();
    }));
    linha.appendChild(info);
    linha.appendChild(acoes);
    ocItensEl.appendChild(linha);
  });
  ocAtualizarResumo();
}

function ocLimparFormulario() {
  ocCarrinho = [];
  selOcCliente.value = "";
  selOcProduto.value = "";
  inOcQtd.value = "";
  inOcDesconto.value = "";
  inOcValidade.value = "";
  inOcNotas.value = "";
  ocErroEl.textContent = "";
  ocAtualizarVariacoes();
  ocDesenharCarrinho();
}

async function ocCriar() {
  ocErroEl.textContent = "";
  if (ocCarrinho.length === 0) {
    ocErroEl.textContent = "Adicione pelo menos um produto ao orçamento.";
    return;
  }
  const desc = lerNumero(inOcDesconto.value);
  if (Number.isNaN(desc)) {
    ocErroEl.textContent = "Desconto inválido. Use números, como 10,00.";
    return;
  }
  if (desc > ocSubtotal()) {
    ocErroEl.textContent = "O desconto não pode ser maior que o valor do orçamento.";
    return;
  }
  const textoValidade = inOcValidade.value.trim() || "7";
  if (!/^\d+$/.test(textoValidade) || Number(textoValidade) < 1 || Number(textoValidade) > 365) {
    ocErroEl.textContent = "Validade inválida. Use de 1 a 365 dias.";
    return;
  }

  btnOcCriar.disabled = true;
  btnOcCriar.textContent = "Criando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("create_quote", {
      p_items: ocCarrinho.map(function (x) {
        const item = { product_id: x.product_id, quantity: x.quantity };
        if (x.variant_id) item.variant_id = x.variant_id;
        return item;
      }),
      p_customer_id: selOcCliente.value || null,
      p_discount: desc,
      p_notes: inOcNotas.value.trim() || null,
      p_valid_days: Number(textoValidade)
    });
    if (r.error) throw r.error;
    avisar("Orçamento criado.");
    ocLimparFormulario();
    painelOrcamento.hidden = true;
    ocFiltro = "ativos";
    await carregarOrcamentos();
  } catch (e) {
    console.error(e);
    ocErroEl.textContent = e && e.message ? e.message : String(e);
  } finally {
    btnOcCriar.disabled = false;
    btnOcCriar.textContent = "Criar orçamento";
  }
}

async function carregarOrcamentos() {
  ocVazio(listaOrcamentosEl, "Carregando orçamentos...");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      ocVazio(listaOrcamentosEl, "Entre na sua conta para ver os orçamentos.");
      return;
    }

    const respostas = await Promise.all([
      cliente.from("customers").select("id, name, phone").order("name", { ascending: true }),
      cliente.from("products").select("id, name, sale_price, stock_quantity").order("name", { ascending: true }),
      cliente.from("quotes")
        .select("id, customer_id, status, subtotal, discount, total, notes, valid_until, created_at")
        .order("created_at", { ascending: false })
        .limit(60)
    ]);
    respostas.forEach(function (r) { if (r.error) throw r.error; });

    ocClientes = respostas[0].data || [];
    ocProdutos = respostas[1].data || [];
    ocOrcamentos = respostas[2].data || [];
    await carregarGrade();

    ocItensPorOrcamento = {};
    if (ocOrcamentos.length) {
      const r = await cliente.from("quote_items")
        .select("quote_id, product_name, variant_label, quantity, total")
        .in("quote_id", ocOrcamentos.map(function (o) { return o.id; }));
      if (r.error) throw r.error;
      (r.data || []).forEach(function (i) {
        i.product_name = nomeComVariacao(i.product_name, i.variant_label);
        if (!ocItensPorOrcamento[i.quote_id]) ocItensPorOrcamento[i.quote_id] = [];
        ocItensPorOrcamento[i.quote_id].push(i);
      });
    }

    ocCarrinho = ocCarrinho.filter(function (x) {
      return ocProduto(x.product_id) && (!x.variant_id || buscarVariacao(x.product_id, x.variant_id));
    });
    ocConvertendoId = null;
    ocConfirmandoExcluirId = null;
    ocPreencherSelects();
    ocAtualizarVariacoes();
    ocDesenharCarrinho();
    desenharOrcamentos();
  } catch (e) {
    console.error(e);
    ocVazio(listaOrcamentosEl, "Não foi possível carregar os orçamentos: " + (e.message || e));
  }
}
// FIM DA PARTE 24d
// ===== PARTE 25: abrir "Criar conta" vindo da página de apresentação =====
if (window.location.hash === "#criar") {
  definirModo(true);
  history.replaceState(null, "", window.location.pathname);
}
// FIM DA PARTE 25
// ===== PARTE 27: Efeitos e animações (login + dentro do sistema) =====
const ARYA_CALMO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const estiloEfeitos = document.createElement("style");
estiloEfeitos.textContent = `
  /* ---------- Login com vitrine animada (telas largas) ---------- */
  .vitrine { display: none; }
  @media (min-width: 960px) {
    .auth { grid-template-columns: 1.05fr 1fr; padding: 0; align-items: stretch; justify-items: stretch; }
    .auth > .auth-box { align-self: center; justify-self: center; margin: 32px; }
    .vitrine {
      display: flex; flex-direction: column; justify-content: space-between;
      position: relative; overflow: hidden; padding: 48px 56px;
      background: radial-gradient(700px 420px at 80% 10%, rgba(255,255,255,.08), transparent 70%), #000;
      color: #fff; min-height: 100vh;
    }
  }
  .vit-topo { display: flex; align-items: center; gap: 12px; position: relative; z-index: 2; }
  .vit-topo svg { width: 40px; height: auto; display: block; color: #fff; }
  .vit-topo span { font-family: var(--font-brand); font-size: 15px; letter-spacing: .38em; }
  .vit-fundo { position: absolute; right: -18%; bottom: -6%; width: 120%; color: rgba(255,255,255,.04); pointer-events: none; }
  .vit-fundo svg { width: 100%; height: auto; display: block; }
  .vit-frase {
    position: relative; z-index: 2;
    font-family: var(--font-brand); font-weight: 400; font-size: clamp(26px, 2.6vw, 40px);
    line-height: 1.2; max-width: 14ch; min-height: 3.6em;
    transition: opacity .45s ease, transform .45s ease;
  }
  .vit-frase.trocando { opacity: 0; transform: translateY(10px); }
  .vit-palco { position: relative; height: 300px; z-index: 2; }
  .vit-card {
    position: absolute; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14);
    -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    border-radius: 16px; padding: 12px 16px; font-size: 14px; white-space: nowrap;
    animation: arya-boiar 6s ease-in-out infinite;
  }
  .vit-card small { display: block; color: #a1a1aa; font-size: 12px; }
  .vit-card strong { font-weight: 600; }
  .vc1 { top: 0; left: 0; }
  .vc2 { top: 96px; left: 46%; animation-delay: -2s; }
  .vc3 { top: 196px; left: 8%; animation-delay: -4s; }
  .vit-grafico { position: absolute; right: 0; bottom: 0; display: flex; align-items: flex-end; gap: 6px; height: 110px; }
  .vit-grafico i { width: 14px; background: #fff; border-radius: 5px 5px 2px 2px; transform-origin: bottom; animation: arya-barra 4s ease-in-out infinite; }
  .vit-grafico i:last-child { background: #22c55e; }
  @keyframes arya-barra { 0% { transform: scaleY(.08); } 30%, 80% { transform: scaleY(1); } 100% { transform: scaleY(.08); } }
  @keyframes arya-boiar { 50% { translate: 0 -10px; } }
  .vit-estrela { position: absolute; color: #fff; opacity: 0; animation: arya-brilho 3.8s ease-in-out infinite; pointer-events: none; z-index: 1; }
  @keyframes arya-brilho { 0%, 100% { opacity: 0; transform: scale(.6) rotate(0deg); } 40% { opacity: .9; transform: scale(1) rotate(45deg); } }
  .vit-rodape { position: relative; z-index: 2; color: #71717a; font-size: 13px; }

  /* Brilho suave atrás da caixa de login (celular) */
  @media (max-width: 959px) {
    .auth::before {
      content: ""; position: fixed; left: 50%; top: 18%; width: 520px; height: 520px; translate: -50% 0;
      background: radial-gradient(circle, rgba(10,10,10,.08), transparent 65%);
      animation: arya-respira 6s ease-in-out infinite; pointer-events: none;
    }
    .auth > .auth-box { position: relative; }
  }
  @keyframes arya-respira { 50% { transform: scale(1.12); opacity: .6; } }

  /* ---------- Dentro do sistema ---------- */
  .db-barra, .rl-barra { transform-origin: bottom; animation: arya-crescer .75s cubic-bezier(.2,.8,.2,1) backwards; }
  .db-col:nth-child(2) .db-barra, .rl-col:nth-child(2) .rl-barra { animation-delay: .05s; }
  .db-col:nth-child(3) .db-barra, .rl-col:nth-child(3) .rl-barra { animation-delay: .1s; }
  .db-col:nth-child(4) .db-barra, .rl-col:nth-child(4) .rl-barra { animation-delay: .15s; }
  .db-col:nth-child(5) .db-barra, .rl-col:nth-child(5) .rl-barra { animation-delay: .2s; }
  .db-col:nth-child(6) .db-barra, .rl-col:nth-child(6) .rl-barra { animation-delay: .25s; }
  .db-col:nth-child(7) .db-barra, .rl-col:nth-child(7) .rl-barra { animation-delay: .3s; }
  @keyframes arya-crescer { from { transform: scaleY(0); } }

  .view.active > .card,
  .view.active > article,
  .view.active > .grid-4 > .card,
  .view.active > .db-duas > .card { animation: arya-entra .5s cubic-bezier(.2,.8,.2,1) backwards; }
  .view.active > .grid-4 > .card:nth-child(2) { animation-delay: .06s; }
  .view.active > .grid-4 > .card:nth-child(3) { animation-delay: .12s; }
  .view.active > .grid-4 > .card:nth-child(4) { animation-delay: .18s; }
  .view.active > .db-duas > .card:nth-child(2) { animation-delay: .08s; }
  @keyframes arya-entra { from { opacity: 0; transform: translateY(12px); } }

  @media (prefers-reduced-motion: reduce) {
    .vit-card, .vit-grafico i, .vit-estrela, .auth::before,
    .db-barra, .rl-barra, .view.active > .card, .view.active > article,
    .view.active > .grid-4 > .card, .view.active > .db-duas > .card { animation: none !important; }
    .vit-estrela { opacity: .6; }
  }
`;
document.head.appendChild(estiloEfeitos);

// ---------- Vitrine do login ----------
const authBox = document.querySelector(".auth-box");
if (authBox && !document.getElementById("vitrine")) {
  const vitrine = document.createElement("div");
  vitrine.id = "vitrine";
  vitrine.className = "vitrine";
  vitrine.setAttribute("aria-hidden", "true");
  vitrine.innerHTML = `
    <div class="vit-fundo">${ARYA_SIMBOLO}</div>
    <div class="vit-topo">${ARYA_SIMBOLO}<span>ARYA</span></div>
    <h2 class="vit-frase" id="vitFrase">Sua empresa pensa com você.</h2>
    <div class="vit-palco">
      <div class="vit-card vc1"><small>Venda registrada</small><strong>R$ 189,90 no Pix</strong></div>
      <div class="vit-card vc2"><small>✦ ARYA Pulso</small><strong>3 clientes para reativar</strong></div>
      <div class="vit-card vc3"><small>Estoque</small><strong>Camiseta M acabando</strong></div>
      <div class="vit-grafico">
        <i style="height:45%; animation-delay:0s"></i>
        <i style="height:62%; animation-delay:.08s"></i>
        <i style="height:88%; animation-delay:.16s"></i>
        <i style="height:38%; animation-delay:.24s"></i>
        <i style="height:55%; animation-delay:.32s"></i>
        <i style="height:70%; animation-delay:.4s"></i>
        <i style="height:100%; animation-delay:.48s"></i>
      </div>
    </div>
    <p class="vit-rodape">Gestão e inteligência para empresas de moda e pequenos comércios.</p>
    <span class="vit-estrela" style="top:14%; right:16%; font-size:20px;">✦</span>
    <span class="vit-estrela" style="top:46%; right:8%; font-size:12px; animation-delay:1.3s;">✦</span>
    <span class="vit-estrela" style="bottom:22%; left:44%; font-size:14px; animation-delay:2.4s;">✦</span>
  `;
  authBox.parentElement.insertBefore(vitrine, authBox);

  const VIT_FRASES = [
    "Sua empresa pensa com você.",
    "Venda, estoque e clientes num só lugar.",
    "O Pulso diz o que fazer hoje.",
    "Do P ao GG, cada peça no lugar.",
    "Orçamento pronto para o WhatsApp."
  ];
  let vitIndice = 0;
  if (!ARYA_CALMO) {
    setInterval(function () {
      if (authEl.classList.contains("hidden")) return;
      const frase = document.getElementById("vitFrase");
      frase.classList.add("trocando");
      setTimeout(function () {
        vitIndice = (vitIndice + 1) % VIT_FRASES.length;
        frase.textContent = VIT_FRASES[vitIndice];
        frase.classList.remove("trocando");
      }, 450);
    }, 3800);
  }
}

// ---------- Números do Dashboard subindo ----------
// Esta versão de dbTexto substitui a anterior (o navegador usa a última).
function dbTexto(id, texto) {
  const el = document.getElementById(id);
  if (!el) return;
  const limpo = String(texto).replace(/\u00a0/g, " ").trim();
  const partes = /^(R\$ ?)?(\d{1,3}(?:\.\d{3})*|\d+)(,\d{1,2})?$/.exec(limpo);
  if (el._animacao) cancelAnimationFrame(el._animacao);
  if (!partes || ARYA_CALMO) {
    el.textContent = texto;
    return;
  }
  const alvo = Number(limpo.replace(/R\$ ?/, "").replace(/\./g, "").replace(",", "."));
  const ehMoeda = Boolean(partes[1]);
  const inicio = performance.now();
  const duracao = 900;
  function passo(agora) {
    const p = Math.min(1, (agora - inicio) / duracao);
    const v = alvo * (1 - Math.pow(1 - p, 3));
    if (p < 1) {
      el.textContent = ehMoeda ? moeda(v) : Math.round(v).toLocaleString("pt-BR");
      el._animacao = requestAnimationFrame(passo);
    } else {
      el.textContent = texto;
      el._animacao = null;
    }
  }
  el._animacao = requestAnimationFrame(passo);
}
// FIM DA PARTE 27
// ===== PARTE 28: Boas-vindas, banners animados e comemoração =====
const ARYA_SEM_MOVIMENTO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const estiloVida = document.createElement("style");
estiloVida.textContent = `
  /* ---------- Boas-vindas ---------- */
  .bv-fundo {
    position: fixed; inset: 0; z-index: 400; background: #000; color: #fff;
    display: grid; place-items: center; text-align: center; padding: 24px;
    transition: opacity .6s ease;
  }
  .bv-fundo.saindo { opacity: 0; pointer-events: none; }
  .bv-simbolo { width: 120px; margin: 0 auto 26px; color: #fff; animation: bv-surge 1s cubic-bezier(.2,.8,.2,1) both; }
  .bv-simbolo svg { width: 100%; height: auto; display: block; }
  .bv-ola { font-family: var(--font-brand); font-size: clamp(24px, 4vw, 40px); line-height: 1.2; animation: bv-sobe .8s ease .35s both; }
  .bv-loja { color: #a1a1aa; margin-top: 10px; font-size: 16px; animation: bv-sobe .8s ease .55s both; }
  .bv-estrela { position: absolute; opacity: 0; animation: bv-brilho 2.4s ease-in-out infinite; }
  @keyframes bv-surge { from { opacity: 0; transform: scale(.7) translateY(14px); } }
  @keyframes bv-sobe { from { opacity: 0; transform: translateY(14px); } }
  @keyframes bv-brilho { 0%, 100% { opacity: 0; transform: scale(.5) rotate(0); } 45% { opacity: 1; transform: scale(1) rotate(45deg); } }

  /* ---------- Banner das telas ---------- */
  .banner {
    position: relative; overflow: hidden; margin-bottom: 16px;
    background: radial-gradient(520px 260px at 85% 20%, rgba(255,255,255,.09), transparent 70%), #000;
    color: #fff; border-radius: var(--radius); padding: 26px 28px;
    display: grid; grid-template-columns: 1fr 220px; gap: 20px; align-items: center; min-height: 190px;
  }
  .banner h2 { font-family: var(--font-brand); font-weight: 400; font-size: clamp(18px, 2.2vw, 24px); line-height: 1.25; }
  .banner .b-sub { color: #a1a1aa; font-size: 14px; margin-top: 6px; max-width: 46ch; }
  .b-stats { display: flex; gap: 28px; flex-wrap: wrap; margin-top: 18px; }
  .b-stat { cursor: default; }
  .b-stat strong { display: block; font-size: 26px; font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .b-stat span { color: #a1a1aa; font-size: 12.5px; }
  .b-arte { position: relative; height: 150px; transition: transform .25s ease-out; }
  @media (max-width: 700px) {
    .banner { grid-template-columns: 1fr; padding: 22px; }
    .b-arte { position: absolute; right: -20px; top: 10px; width: 150px; height: 120px; opacity: .35; }
    .b-stats { gap: 20px; }
    .b-stat strong { font-size: 22px; }
  }

  /* Clientes: órbita */
  .orb-anel { position: absolute; inset: 10px 30px; border: 1px dashed rgba(255,255,255,.25); border-radius: 50%; animation: orb-gira 14s linear infinite; }
  .orb-anel i { position: absolute; width: 30px; height: 30px; border-radius: 50%; background: #fff; color: #000; font-size: 12px; font-weight: 700; display: grid; place-items: center; font-style: normal; }
  .orb-anel i:nth-child(1) { top: -15px; left: calc(50% - 15px); }
  .orb-anel i:nth-child(2) { bottom: -15px; left: calc(50% - 15px); background: #22c55e; color: #fff; }
  .orb-anel i:nth-child(3) { top: calc(50% - 15px); left: -15px; background: #3f3f46; color: #fff; }
  .orb-anel i:nth-child(4) { top: calc(50% - 15px); right: -15px; }
  .orb-anel i { animation: orb-contra 14s linear infinite; }
  .orb-centro { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: 54px; height: 54px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); display: grid; place-items: center; font-size: 22px; animation: bv-brilho 3s ease-in-out infinite; opacity: 1; }
  @keyframes orb-gira { to { transform: rotate(360deg); } }
  @keyframes orb-contra { to { transform: rotate(-360deg); } }

  /* Produtos: etiqueta balançando */
  .tag-fio { position: absolute; left: 50%; top: 0; width: 2px; height: 34px; background: rgba(255,255,255,.4); }
  .tag {
    position: absolute; left: calc(50% - 55px); top: 30px; width: 110px; height: 96px;
    background: #fff; color: #000; border-radius: 12px 12px 16px 16px;
    transform-origin: 50% -4px; animation: tag-balanca 3.2s ease-in-out infinite;
    display: grid; place-items: center; font-family: var(--font-brand); font-size: 13px;
  }
  .tag::before { content: ""; position: absolute; top: 8px; left: 50%; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: #000; }
  .tam { position: absolute; width: 30px; height: 30px; border-radius: 9px; border: 1px solid rgba(255,255,255,.35); display: grid; place-items: center; font-size: 12px; font-weight: 600; animation: tam-pula 2.4s ease-in-out infinite; }
  .tam.t1 { left: 4px; bottom: 6px; }
  .tam.t2 { right: 4px; bottom: 26px; animation-delay: .4s; }
  .tam.t3 { right: 34px; top: 4px; animation-delay: .8s; }
  @keyframes tag-balanca { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
  @keyframes tam-pula { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

  /* Vendas: recibo e moedas */
  .recibo {
    position: absolute; left: calc(50% - 50px); bottom: 0; width: 100px; height: 130px;
    background: #fff; border-radius: 8px 8px 0 0; padding: 14px 12px;
    animation: recibo-sai 3.6s ease-in-out infinite;
  }
  .recibo i { display: block; height: 6px; border-radius: 3px; background: #e4e4e7; margin-bottom: 8px; }
  .recibo i:nth-child(2) { width: 70%; }
  .recibo i:nth-child(3) { width: 85%; }
  .recibo b { display: block; margin-top: 12px; color: #16a34a; font-size: 22px; text-align: center; }
  .moeda-anim { position: absolute; width: 24px; height: 24px; border-radius: 50%; background: #fbbf24; color: #78350f; font-size: 12px; font-weight: 800; display: grid; place-items: center; top: -30px; animation: moeda-cai 2.4s ease-in infinite; }
  .moeda-anim.m1 { left: 12px; }
  .moeda-anim.m2 { right: 16px; animation-delay: .8s; }
  .moeda-anim.m3 { left: 46%; animation-delay: 1.6s; }
  @keyframes recibo-sai { 0% { transform: translateY(100%); } 25%, 80% { transform: translateY(0); } 100% { transform: translateY(100%); } }
  @keyframes moeda-cai { 0% { transform: translateY(0) rotate(0); opacity: 0; } 15% { opacity: 1; } 85% { opacity: 1; } 100% { transform: translateY(190px) rotate(320deg); opacity: 0; } }

  /* Orçamentos: balões */
  .balao { position: absolute; padding: 9px 12px; border-radius: 14px; font-size: 12px; line-height: 1.3; color: #000; opacity: 0; animation: balao-ciclo 6s ease infinite; white-space: nowrap; }
  .balao.b1 { left: 0; top: 6px; background: #fff; }
  .balao.b2 { right: 0; top: 56px; background: #d9fdd3; animation-delay: 1.2s; }
  .balao.b3 { left: 14px; top: 108px; background: #fff; animation-delay: 2.4s; }
  @keyframes balao-ciclo { 0% { opacity: 0; transform: translateY(8px) scale(.96); } 10%, 75% { opacity: 1; transform: none; } 90%, 100% { opacity: 0; transform: translateY(-6px); } }

  /* Fornecedores: caminhão */
  .estrada { position: absolute; left: 0; right: 0; bottom: 18px; height: 2px; background: repeating-linear-gradient(90deg, rgba(255,255,255,.45) 0 16px, transparent 16px 30px); animation: estrada-anda .8s linear infinite; }
  .caminhao { position: absolute; bottom: 24px; left: 0; width: 110px; height: 60px; animation: caminhao-vai 7s ease-in-out infinite; }
  .bau { position: absolute; left: 0; bottom: 12px; width: 70px; height: 46px; background: #fff; border-radius: 6px; display: grid; place-items: center; color: #000; font-family: var(--font-brand); font-size: 10px; }
  .cabine { position: absolute; left: 72px; bottom: 12px; width: 34px; height: 32px; background: #a1a1aa; border-radius: 4px 12px 4px 4px; }
  .roda { position: absolute; bottom: 0; width: 18px; height: 18px; border-radius: 50%; background: #000; border: 4px solid #fff; animation: roda-gira .6s linear infinite; }
  .roda.r1 { left: 10px; } .roda.r2 { left: 80px; }
  @keyframes estrada-anda { to { background-position: -30px 0; } }
  @keyframes caminhao-vai { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(100px); } }
  @keyframes roda-gira { to { transform: rotate(360deg); } }

  /* ---------- Comemoração ---------- */
  .festa { position: fixed; inset: 0; z-index: 350; pointer-events: none; display: grid; place-items: center; }
  .festa-check {
    width: 96px; height: 96px; border-radius: 50%; background: #000; color: #fff;
    display: grid; place-items: center; font-size: 46px; font-weight: 700;
    animation: festa-pop 1.1s cubic-bezier(.2,.8,.2,1) forwards;
  }
  .festa i { position: absolute; left: 50%; top: 50%; font-style: normal; font-size: 18px; color: #000; animation: festa-voa 1s ease-out forwards; }
  @keyframes festa-pop { 0% { transform: scale(.3); opacity: 0; } 25% { transform: scale(1.08); opacity: 1; } 70% { transform: scale(1); opacity: 1; } 100% { transform: scale(.9); opacity: 0; } }
  @keyframes festa-voa { from { transform: translate(-50%, -50%) scale(.4); opacity: 1; } to { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(1) rotate(180deg); opacity: 0; } }

  @media (prefers-reduced-motion: reduce) {
    .bv-simbolo, .bv-ola, .bv-loja, .bv-estrela, .orb-anel, .orb-anel i, .orb-centro, .tag, .tam,
    .recibo, .moeda-anim, .balao, .estrada, .caminhao, .roda, .festa-check, .festa i { animation: none !important; }
    .balao, .bv-estrela { opacity: 1; }
    .moeda-anim { display: none; }
  }
`;
document.head.appendChild(estiloVida);

// ---------- Boas-vindas ----------
async function mostrarBoasVindas() {
  try {
    if (sessionStorage.getItem("arya_boas_vindas") === "1") return;
    sessionStorage.setItem("arya_boas_vindas", "1");
  } catch (e) { /* segue mesmo sem sessionStorage */ }

  let nome = "";
  let loja = "";
  try {
    const cliente = await iniciarSupabase();
    const usuario = await cliente.auth.getUser();
    const perfil = await cliente.from("profiles")
      .select("full_name, companies(name)")
      .eq("id", usuario.data.user.id).maybeSingle();
    if (perfil.data) {
      nome = String(perfil.data.full_name || "").trim().split(" ")[0];
      loja = perfil.data.companies ? perfil.data.companies.name : "";
    }
  } catch (e) { console.error(e); }

  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

  const fundo = document.createElement("div");
  fundo.className = "bv-fundo";
  fundo.innerHTML = `
    <div>
      <div class="bv-simbolo">${ARYA_SIMBOLO}</div>
      <p class="bv-ola"></p>
      <p class="bv-loja"></p>
    </div>
    <span class="bv-estrela" style="top:22%; left:24%; font-size:18px;">✦</span>
    <span class="bv-estrela" style="top:30%; right:22%; font-size:12px; animation-delay:.6s;">✦</span>
    <span class="bv-estrela" style="bottom:26%; left:40%; font-size:14px; animation-delay:1.1s;">✦</span>
  `;
  fundo.querySelector(".bv-ola").textContent = saudacao + (nome ? ", " + nome : "") + ".";
  fundo.querySelector(".bv-loja").textContent = loja ? "Vamos fazer a " + loja + " crescer hoje." : "Vamos fazer sua empresa crescer hoje.";
  document.body.appendChild(fundo);

  function fechar() {
    fundo.classList.add("saindo");
    setTimeout(function () { fundo.remove(); }, 650);
  }
  fundo.addEventListener("click", fechar);
  setTimeout(fechar, ARYA_SEM_MOVIMENTO ? 900 : 2200);
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (sessao && (evento === "SIGNED_IN" || evento === "INITIAL_SESSION")) {
      setTimeout(mostrarBoasVindas, 0);
    }
    if (!sessao) {
      try { sessionStorage.removeItem("arya_boas_vindas"); } catch (e) {}
    }
  });
});

// ---------- Banners ----------
const BANNERS = {
  clientes: {
    titulo: "Quem compra com você.",
    sub: "Cada cliente com histórico, favoritos e WhatsApp a um toque.",
    arte: '<div class="orb-anel"><i>A</i><i>M</i><i>J</i><i>L</i></div><div class="orb-centro">✦</div>',
    stats: ["Clientes", "Novos este mês", "Com WhatsApp"]
  },
  produtos: {
    titulo: "Sua vitrine, organizada.",
    sub: "Preço, custo, grade de tamanhos e cores, e o estoque sempre certo.",
    arte: '<div class="tag-fio"></div><div class="tag">ARYA</div><span class="tam t1">P</span><span class="tam t2">M</span><span class="tam t3">G</span>',
    stats: ["Produtos", "Peças em estoque", "Esgotados"]
  },
  vendas: {
    titulo: "Cada venda conta.",
    sub: "Registre em segundos. O estoque e os relatórios se atualizam sozinhos.",
    arte: '<div class="recibo"><i></i><i></i><i></i><b>✓</b></div><span class="moeda-anim m1">$</span><span class="moeda-anim m2">$</span><span class="moeda-anim m3">$</span>',
    stats: ["Vendido hoje", "Últimos 7 dias", "Ticket médio (7 dias)"]
  },
  orcamentos: {
    titulo: "Negociação na palma da mão.",
    sub: "Monte, envie pelo WhatsApp e transforme em venda com um toque.",
    arte: '<div class="balao b1">Me passa um orçamento?</div><div class="balao b2">Segue: R$ 349,70 ✓✓</div><div class="balao b3">Fechado! 😍</div>',
    stats: ["Em aberto", "Aceitos", "Em negociação"]
  },
  fornecedores: {
    titulo: "Quem abastece a sua empresa.",
    sub: "Contatos e pedidos de reposição pelo WhatsApp, sem procurar número.",
    arte: '<div class="estrada"></div><div class="caminhao"><div class="bau">ARYA</div><div class="cabine"></div><span class="roda r1"></span><span class="roda r2"></span></div>',
    stats: ["Fornecedores"]
  }
};

function contarAte(el, valor, ehMoeda) {
  const final = ehMoeda ? moeda(valor) : Math.round(valor).toLocaleString("pt-BR");
  if (ARYA_SEM_MOVIMENTO || valor === 0) { el.textContent = final; return; }
  const inicio = performance.now();
  function passo(agora) {
    const p = Math.min(1, (agora - inicio) / 900);
    const v = valor * (1 - Math.pow(1 - p, 3));
    el.textContent = p < 1 ? (ehMoeda ? moeda(v) : Math.round(v).toLocaleString("pt-BR")) : final;
    if (p < 1) requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
}

Object.keys(BANNERS).forEach(function (view) {
  const tela = document.getElementById("view-" + view);
  if (!tela || document.getElementById("banner-" + view)) return;
  const b = BANNERS[view];
  const el = document.createElement("section");
  el.className = "banner";
  el.id = "banner-" + view;
  el.innerHTML =
    '<div><h2></h2><p class="b-sub"></p><div class="b-stats"></div></div>' +
    '<div class="b-arte" aria-hidden="true">' + b.arte + "</div>";
  el.querySelector("h2").textContent = b.titulo;
  el.querySelector(".b-sub").textContent = b.sub;
  const stats = el.querySelector(".b-stats");
  b.stats.forEach(function (rotulo) {
    const s = document.createElement("div");
    s.className = "b-stat";
    s.innerHTML = "<strong>—</strong><span></span>";
    s.querySelector("span").textContent = rotulo;
    stats.appendChild(s);
  });
  tela.insertBefore(el, tela.firstChild);

  // A arte acompanha o dedo/mouse
  const arte = el.querySelector(".b-arte");
  if (!ARYA_SEM_MOVIMENTO) {
    el.addEventListener("pointermove", function (e) {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      arte.style.transform = "translate(" + (x * 18) + "px," + (y * 12) + "px)";
    });
    el.addEventListener("pointerleave", function () { arte.style.transform = ""; });
  }
});

async function bnContar(consulta) {
  const r = await consulta;
  if (r.error) throw r.error;
  return r.count || 0;
}

async function carregarBanner(view) {
  const el = document.getElementById("banner-" + view);
  if (!el) return;
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const seteDias = new Date(hoje.getTime() - 6 * 86400000);
    let valores = [];
    let moedas = [];

    if (view === "clientes") {
      valores = await Promise.all([
        bnContar(cliente.from("customers").select("id", { count: "exact", head: true })),
        bnContar(cliente.from("customers").select("id", { count: "exact", head: true }).gte("created_at", mes.toISOString())),
        bnContar(cliente.from("customers").select("id", { count: "exact", head: true }).not("phone", "is", null))
      ]);
      moedas = [false, false, false];
    }
    if (view === "produtos") {
      const r = await cliente.from("products").select("stock_quantity");
      if (r.error) throw r.error;
      const lista = r.data || [];
      valores = [
        lista.length,
        lista.reduce(function (s, p) { return s + Number(p.stock_quantity || 0); }, 0),
        lista.filter(function (p) { return Number(p.stock_quantity) <= 0; }).length
      ];
      moedas = [false, false, false];
    }
    if (view === "vendas") {
      const r = await cliente.from("sales").select("total, created_at")
        .gte("created_at", seteDias.toISOString()).neq("status", "cancelled");
      if (r.error) throw r.error;
      const lista = r.data || [];
      const hojeTotal = lista.filter(function (v) { return new Date(v.created_at) >= hoje; })
        .reduce(function (s, v) { return s + Number(v.total); }, 0);
      const semana = lista.reduce(function (s, v) { return s + Number(v.total); }, 0);
      valores = [hojeTotal, semana, lista.length ? semana / lista.length : 0];
      moedas = [true, true, true];
    }
    if (view === "orcamentos") {
      const r = await cliente.from("quotes").select("status, total").in("status", ["open", "sent", "accepted"]);
      if (r.error) throw r.error;
      const lista = r.data || [];
      valores = [
        lista.filter(function (o) { return o.status !== "accepted"; }).length,
        lista.filter(function (o) { return o.status === "accepted"; }).length,
        lista.reduce(function (s, o) { return s + Number(o.total); }, 0)
      ];
      moedas = [false, false, true];
    }
    if (view === "fornecedores") {
      valores = [await bnContar(cliente.from("suppliers").select("id", { count: "exact", head: true }))];
      moedas = [false];
    }

    el.querySelectorAll(".b-stat strong").forEach(function (forte, i) {
      contarAte(forte, valores[i] || 0, moedas[i]);
    });
  } catch (e) {
    console.error("Banner " + view + ":", e);
  }
}

Object.keys(BANNERS).forEach(function (view) {
  document.querySelectorAll('[data-view="' + view + '"]').forEach(function (botao) {
    botao.addEventListener("click", function () { setTimeout(function () { carregarBanner(view); }, 150); });
  });
});

// ---------- Comemoração ----------
function celebrar() {
  if (ARYA_SEM_MOVIMENTO) return;
  const festa = document.createElement("div");
  festa.className = "festa";
  festa.innerHTML = '<div class="festa-check">✓</div>';
  for (let i = 0; i < 16; i++) {
    const estrela = document.createElement("i");
    const angulo = (Math.PI * 2 * i) / 16;
    const dist = 110 + Math.random() * 90;
    estrela.textContent = "✦";
    estrela.style.setProperty("--x", Math.cos(angulo) * dist + "px");
    estrela.style.setProperty("--y", Math.sin(angulo) * dist + "px");
    estrela.style.animationDelay = (Math.random() * 0.15) + "s";
    festa.appendChild(estrela);
  }
  document.body.appendChild(festa);
  setTimeout(function () { festa.remove(); }, 1300);
}

// Esta versão de avisar substitui a anterior: mostra o aviso e comemora as conquistas.
function avisar(mensagem) {
  toastEl.textContent = mensagem;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toastEl.classList.remove("show");
  }, 2600);
  if (/^(Venda registrada|Orçamento virou venda|Meta salva|Prêmio resgatado|Conta e empresa criadas)/.test(String(mensagem))) {
    celebrar();
  }
}
// FIM DA PARTE 28
// ===== PARTE 29: Vitrine de produtos, foto em tela cheia e fotos no banner =====
const SEM_MOV_29 = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const estiloVitrine = document.createElement("style");
estiloVitrine.textContent = `
  .vt-modos { display: inline-flex; gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2); border: 1px solid var(--border); margin: 4px 0 12px; }
  .vt-modos button { padding: 7px 16px; border-radius: 9px; font-size: 14px; font-weight: 500; color: var(--muted); }
  .vt-modos button.ativo { background: var(--surface); color: var(--text); box-shadow: var(--shadow-sm); }
  .vt-grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; margin-top: 6px; }
  .vt-grade[hidden] { display: none; }
  .vt-cena { perspective: 1000px; }
  .vt-cartao {
    position: relative; height: 330px; border-radius: 18px; cursor: pointer;
    transform-style: preserve-3d; transition: transform .6s cubic-bezier(.2,.8,.2,1);
  }
  .vt-cartao.virado { transform: rotateY(180deg) !important; }
  .vt-face {
    position: absolute; inset: 0; border-radius: 18px; overflow: hidden;
    -webkit-backface-visibility: hidden; backface-visibility: hidden;
    border: 1px solid var(--border); background: var(--surface);
    box-shadow: 0 18px 40px -28px rgba(0,0,0,.45);
  }
  .vt-foto { height: 236px; background: var(--surface-2); position: relative; overflow: hidden; }
  .vt-foto img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .5s ease; }
  .vt-cartao:hover .vt-foto img { transform: scale(1.06); }
  .vt-inicial {
    width: 100%; height: 100%; display: grid; place-items: center;
    background: radial-gradient(circle at 30% 20%, #3f3f46, #000 70%); color: #fff;
    font-family: var(--font-brand); font-size: 54px;
  }
  .vt-brilho { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at var(--bx, 50%) var(--by, 0%), rgba(255,255,255,.28), transparent 45%); opacity: 0; transition: opacity .3s ease; }
  .vt-cartao:hover .vt-brilho { opacity: 1; }
  .vt-selo { position: absolute; top: 10px; left: 10px; font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,.92); color: #000; }
  .vt-selo.alerta { background: #fff7ed; color: #c2410c; }
  .vt-info { padding: 12px 14px; }
  .vt-nome { font-weight: 600; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vt-preco { font-size: 18px; font-weight: 600; letter-spacing: -.02em; margin-top: 2px; }
  .vt-verso { transform: rotateY(180deg); padding: 18px; display: flex; flex-direction: column; gap: 10px; background: #000; color: #fff; border-color: #000; }
  .vt-verso .vt-nome { white-space: normal; font-size: 16px; }
  .vt-verso p { color: #a1a1aa; font-size: 13px; }
  .vt-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .vt-chips span { font-size: 12px; padding: 4px 9px; border-radius: 8px; border: 1px solid #3f3f46; }
  .vt-chips span.zero { color: #f97316; border-color: #7c2d12; }
  .vt-verso .vt-botoes { margin-top: auto; display: flex; gap: 6px; flex-wrap: wrap; }
  .vt-verso .btn { background: #fff; color: #000; border-color: #fff; }
  .vt-verso .btn-ghost { background: transparent; color: #fff; border-color: #3f3f46; box-shadow: none; }

  /* Foto em tela cheia */
  .lb-fundo { position: fixed; inset: 0; z-index: 380; background: rgba(0,0,0,.94); display: grid; grid-template-rows: auto 1fr auto; color: #fff; touch-action: none; }
  .lb-fundo[hidden] { display: none; }
  .lb-topo { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; padding-top: calc(14px + env(safe-area-inset-top)); }
  .lb-fechar, .lb-seta { width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,.12); color: #fff; font-size: 20px; display: grid; place-items: center; }
  .lb-palco { position: relative; overflow: hidden; display: grid; place-items: center; }
  .lb-palco img { max-width: 92vw; max-height: 72vh; object-fit: contain; border-radius: 12px; transition: transform .25s ease, opacity .25s ease; user-select: none; -webkit-user-drag: none; }
  .lb-seta { position: absolute; top: 50%; translate: 0 -50%; }
  .lb-seta.esq { left: 14px; } .lb-seta.dir { right: 14px; }
  .lb-legenda { text-align: center; padding: 14px 18px calc(18px + env(safe-area-inset-bottom)); }
  .lb-legenda strong { display: block; font-size: 17px; }
  .lb-legenda span { color: #a1a1aa; font-size: 14px; }
  @media (max-width: 700px) { .lb-seta { display: none; } }

  /* Polaroids no banner de Produtos */
  .pol { position: absolute; width: 92px; padding: 6px 6px 18px; background: #fff; border-radius: 6px; box-shadow: 0 14px 30px -12px rgba(0,0,0,.6); animation: pol-boia 5s ease-in-out infinite; }
  .pol img { width: 100%; height: 80px; object-fit: cover; border-radius: 3px; display: block; }
  .pol.p1 { left: 4px; top: 14px; rotate: -10deg; }
  .pol.p2 { left: 64px; top: 0; rotate: 6deg; animation-delay: -1.6s; z-index: 2; }
  .pol.p3 { right: 0; top: 40px; rotate: 12deg; animation-delay: -3.2s; }
  @keyframes pol-boia { 50% { translate: 0 -8px; } }

  @media (prefers-reduced-motion: reduce) {
    .vt-cartao, .vt-foto img, .lb-palco img { transition: none !important; }
    .pol { animation: none !important; }
  }
`;
document.head.appendChild(estiloVitrine);

// ---------- Botões Lista | Vitrine ----------
const vtModos = document.createElement("div");
vtModos.className = "vt-modos";
vtModos.setAttribute("role", "group");
vtModos.setAttribute("aria-label", "Modo de exibição");
vtModos.innerHTML = '<button type="button" data-modo="lista" class="ativo">Lista</button><button type="button" data-modo="vitrine">Vitrine</button>';
listaProdutosEl.before(vtModos);

const vtGrade = document.createElement("div");
vtGrade.className = "vt-grade";
vtGrade.hidden = true;
listaProdutosEl.after(vtGrade);

let vtModo = "lista";
try { if (localStorage.getItem("arya_modo_produtos") === "vitrine") vtModo = "vitrine"; } catch (e) {}

function vtAplicarModo() {
  vtModos.querySelectorAll("button").forEach(function (b) { b.classList.toggle("ativo", b.dataset.modo === vtModo); });
  const vitrine = vtModo === "vitrine";
  listaProdutosEl.hidden = vitrine;
  vtGrade.hidden = !vitrine;
  if (vitrine) desenharVitrine();
}
vtModos.querySelectorAll("button").forEach(function (b) {
  b.addEventListener("click", function () {
    vtModo = b.dataset.modo;
    try { localStorage.setItem("arya_modo_produtos", vtModo); } catch (e) {}
    vtAplicarModo();
  });
});

// Mesmos filtros da lista (pesquisa, categoria e estoque baixo)
function vtFiltrados() {
  const termo = prBuscaEl.value.trim().toLowerCase();
  const categoria = selFiltroCategoria.value;
  const soBaixo = chkFiltroBaixo.checked;
  return produtosCache.filter(function (p) {
    if (!p.name.toLowerCase().includes(termo)) return false;
    if (categoria === "__sem__" && p.category_id) return false;
    if (categoria && categoria !== "__sem__" && p.category_id !== categoria) return false;
    if (soBaixo && !estaComEstoqueBaixo(p)) return false;
    return true;
  });
}

function desenharVitrine() {
  vtGrade.innerHTML = "";
  const lista = vtFiltrados();
  if (lista.length === 0) {
    const vazio = document.createElement("div");
    vazio.className = "empty";
    vazio.style.gridColumn = "1 / -1";
    vazio.textContent = produtosCache.length ? "Nenhum produto com esses filtros." : "Nenhum produto cadastrado ainda.";
    vtGrade.appendChild(vazio);
    return;
  }

  lista.forEach(function (p) {
    const vars = (typeof gradeCache !== "undefined" && gradeCache[p.id]) || [];
    const cena = document.createElement("div");
    cena.className = "vt-cena";
    const cartao = document.createElement("div");
    cartao.className = "vt-cartao";
    cartao.tabIndex = 0;
    cartao.setAttribute("role", "button");
    cartao.setAttribute("aria-label", p.name + ", toque para ver detalhes");

    // Frente
    const frente = document.createElement("div");
    frente.className = "vt-face";
    const foto = document.createElement("div");
    foto.className = "vt-foto";
    if (p.image_url) {
      const img = document.createElement("img");
      img.src = p.image_url;
      img.alt = p.name;
      img.loading = "lazy";
      foto.appendChild(img);
    } else {
      const ini = document.createElement("div");
      ini.className = "vt-inicial";
      ini.textContent = p.name.trim().charAt(0).toUpperCase();
      foto.appendChild(ini);
    }
    const brilho = document.createElement("div");
    brilho.className = "vt-brilho";
    foto.appendChild(brilho);
    if (p.stock_quantity <= 0 || estaComEstoqueBaixo(p)) {
      const selo = document.createElement("span");
      selo.className = "vt-selo alerta";
      selo.textContent = p.stock_quantity <= 0 ? "Esgotado" : "Estoque baixo";
      foto.appendChild(selo);
    } else if (vars.length) {
      const selo = document.createElement("span");
      selo.className = "vt-selo";
      selo.textContent = vars.length + " variações";
      foto.appendChild(selo);
    }
    const info = document.createElement("div");
    info.className = "vt-info";
    const nome = document.createElement("p");
    nome.className = "vt-nome";
    nome.textContent = p.name;
    const preco = document.createElement("p");
    preco.className = "vt-preco";
    preco.textContent = moeda(p.sale_price);
    info.appendChild(nome);
    info.appendChild(preco);
    frente.appendChild(foto);
    frente.appendChild(info);

    // Verso
    const verso = document.createElement("div");
    verso.className = "vt-face vt-verso";
    const vNome = document.createElement("p");
    vNome.className = "vt-nome";
    vNome.textContent = p.name;
    const vDet = document.createElement("p");
    vDet.textContent = nomeCategoria(p.category_id) + " · Venda " + moeda(p.sale_price) + " · Estoque " + p.stock_quantity;
    verso.appendChild(vNome);
    verso.appendChild(vDet);
    if (vars.length) {
      const chips = document.createElement("div");
      chips.className = "vt-chips";
      vars.slice(0, 12).forEach(function (v) {
        const c = document.createElement("span");
        if (v.stock_quantity <= 0) c.className = "zero";
        c.textContent = rotuloVariacao(v) + " · " + v.stock_quantity;
        chips.appendChild(c);
      });
      verso.appendChild(chips);
    }
    const botoes = document.createElement("div");
    botoes.className = "vt-botoes";
    if (p.image_url) {
      botoes.appendChild(criarBotao("Ver foto", "btn btn-small", function (e) {
        e.stopPropagation();
        abrirFotoGrande(p.id);
      }));
    }
    botoes.appendChild(criarBotao("Grade", "btn btn-ghost btn-small", function (e) {
      e.stopPropagation();
      abrirGrade(p);
    }));
    botoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function (e) {
      e.stopPropagation();
      fecharGrade();
      fecharEstoque();
      fecharCategorias();
      abrirFormProduto(p);
    }));
    verso.appendChild(botoes);

    cartao.appendChild(frente);
    cartao.appendChild(verso);
    cena.appendChild(cartao);
    vtGrade.appendChild(cena);

    // Inclina em 3D acompanhando o dedo/mouse
    if (!SEM_MOV_29) {
      cartao.addEventListener("pointermove", function (e) {
        if (cartao.classList.contains("virado")) return;
        const r = cartao.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        cartao.style.transform = "rotateY(" + ((x - .5) * 18) + "deg) rotateX(" + ((.5 - y) * 14) + "deg)";
        brilho.style.setProperty("--bx", (x * 100) + "%");
        brilho.style.setProperty("--by", (y * 100) + "%");
      });
      cartao.addEventListener("pointerleave", function () {
        if (!cartao.classList.contains("virado")) cartao.style.transform = "";
      });
    }
    // Tocar vira o cartão
    function virar() {
      cartao.style.transform = "";
      cartao.classList.toggle("virado");
    }
    cartao.addEventListener("click", virar);
    cartao.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); virar(); }
    });
  });
}

// A vitrine e o banner se atualizam sempre que a lista de produtos muda
new MutationObserver(function () {
  if (vtModo === "vitrine") desenharVitrine();
  atualizarFotosBanner();
}).observe(listaProdutosEl, { childList: true });

// ---------- Foto em tela cheia ----------
const lbFundo = document.createElement("div");
lbFundo.className = "lb-fundo";
lbFundo.hidden = true;
lbFundo.setAttribute("role", "dialog");
lbFundo.setAttribute("aria-modal", "true");
lbFundo.setAttribute("aria-label", "Foto do produto");
lbFundo.innerHTML = `
  <div class="lb-topo"><span id="lbContador" style="color:#a1a1aa; font-size:14px;"></span><button class="lb-fechar" type="button" aria-label="Fechar">✕</button></div>
  <div class="lb-palco">
    <img id="lbImg" alt="" />
    <button class="lb-seta esq" type="button" aria-label="Foto anterior">‹</button>
    <button class="lb-seta dir" type="button" aria-label="Próxima foto">›</button>
  </div>
  <div class="lb-legenda"><strong id="lbNome"></strong><span id="lbPreco"></span></div>
`;
document.body.appendChild(lbFundo);

const lbImg = document.getElementById("lbImg");
let lbLista = [];
let lbIndice = 0;
let lbZoom = 1;
let lbPan = { x: 0, y: 0 };

function lbAplicarTransform() {
  lbImg.style.transform = "translate(" + lbPan.x + "px," + lbPan.y + "px) scale(" + lbZoom + ")";
}

function lbMostrar() {
  const p = lbLista[lbIndice];
  if (!p) return;
  lbZoom = 1;
  lbPan = { x: 0, y: 0 };
  lbAplicarTransform();
  lbImg.style.opacity = 0;
  setTimeout(function () {
    lbImg.src = p.image_url;
    lbImg.alt = p.name;
    lbImg.style.opacity = 1;
  }, 120);
  document.getElementById("lbNome").textContent = p.name;
  document.getElementById("lbPreco").textContent = moeda(p.sale_price) + " · estoque " + p.stock_quantity;
  document.getElementById("lbContador").textContent = (lbIndice + 1) + " de " + lbLista.length;
}

function abrirFotoGrande(productId) {
  lbLista = produtosCache.filter(function (p) { return p.image_url; });
  lbIndice = Math.max(0, lbLista.findIndex(function (p) { return p.id === productId; }));
  if (!lbLista.length) return;
  lbFundo.hidden = false;
  lbMostrar();
}
function fecharFotoGrande() { lbFundo.hidden = true; }
function lbPassar(direcao) {
  if (!lbLista.length) return;
  lbIndice = (lbIndice + direcao + lbLista.length) % lbLista.length;
  lbMostrar();
}

lbFundo.querySelector(".lb-fechar").addEventListener("click", fecharFotoGrande);
lbFundo.querySelector(".lb-seta.esq").addEventListener("click", function () { lbPassar(-1); });
lbFundo.querySelector(".lb-seta.dir").addEventListener("click", function () { lbPassar(1); });
lbFundo.addEventListener("click", function (e) {
  if (e.target === lbFundo || e.target.classList.contains("lb-palco")) fecharFotoGrande();
});
document.addEventListener("keydown", function (e) {
  if (lbFundo.hidden) return;
  if (e.key === "Escape") fecharFotoGrande();
  if (e.key === "ArrowLeft") lbPassar(-1);
  if (e.key === "ArrowRight") lbPassar(1);
});

// Toque duplo = zoom; arrastar = mover (com zoom) ou passar de foto (sem zoom)
let lbUltimoToque = 0;
let lbArraste = null;
lbImg.addEventListener("pointerdown", function (e) {
  const agora = Date.now();
  if (agora - lbUltimoToque < 300) {
    lbZoom = lbZoom > 1 ? 1 : 2.2;
    lbPan = { x: 0, y: 0 };
    lbAplicarTransform();
    lbUltimoToque = 0;
    return;
  }
  lbUltimoToque = agora;
  lbArraste = { x: e.clientX, y: e.clientY, panX: lbPan.x, panY: lbPan.y };
  lbImg.setPointerCapture(e.pointerId);
  lbImg.style.transition = "none";
});
lbImg.addEventListener("pointermove", function (e) {
  if (!lbArraste) return;
  const dx = e.clientX - lbArraste.x;
  const dy = e.clientY - lbArraste.y;
  if (lbZoom > 1) {
    lbPan = { x: lbArraste.panX + dx, y: lbArraste.panY + dy };
  } else {
    lbPan = { x: dx, y: 0 };
  }
  lbAplicarTransform();
});
lbImg.addEventListener("pointerup", function (e) {
  if (!lbArraste) return;
  const dx = e.clientX - lbArraste.x;
  lbImg.style.transition = "";
  lbArraste = null;
  if (lbZoom === 1) {
    lbPan = { x: 0, y: 0 };
    lbAplicarTransform();
    if (Math.abs(dx) > 60) lbPassar(dx < 0 ? 1 : -1);
  }
});

// Tocar na miniatura da lista também abre a foto grande
listaProdutosEl.addEventListener("click", function (e) {
  const img = e.target.closest("img");
  if (!img) return;
  const p = produtosCache.find(function (x) { return x.image_url === img.getAttribute("src"); });
  if (p) abrirFotoGrande(p.id);
});

// ---------- Fotos reais no banner de Produtos ----------
function atualizarFotosBanner() {
  const banner = document.getElementById("banner-produtos");
  if (!banner) return;
  const arte = banner.querySelector(".b-arte");
  const comFoto = produtosCache.filter(function (p) { return p.image_url; }).slice(0, 3);
  if (comFoto.length === 0 || arte.dataset.fotos === comFoto.map(function (p) { return p.id; }).join(",")) return;
  arte.dataset.fotos = comFoto.map(function (p) { return p.id; }).join(",");
  arte.innerHTML = "";
  comFoto.forEach(function (p, i) {
    const pol = document.createElement("div");
    pol.className = "pol p" + (i + 1);
    const img = document.createElement("img");
    img.src = p.image_url;
    img.alt = "";
    pol.appendChild(img);
    arte.appendChild(pol);
  });
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      fecharFotoGrande();
      vtGrade.innerHTML = "";
    }
  });
});

vtAplicarModo();
// FIM DA PARTE 29
// ===== PARTE 30: Dashboard interativo (abertura, vitrine e gráfico) =====
const SEM_MOV_30 = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const estiloDash = document.createElement("style");
estiloDash.textContent = `
  .dh {
    position: relative; overflow: hidden; margin-bottom: 16px; border-radius: var(--radius);
    background: radial-gradient(560px 300px at 88% 10%, rgba(255,255,255,.10), transparent 70%), #000;
    color: #fff; padding: 28px; display: grid; grid-template-columns: 1fr 260px; gap: 20px; align-items: center;
    min-height: 220px;
  }
  .dh h2 { font-family: var(--font-brand); font-weight: 400; font-size: clamp(20px, 2.6vw, 30px); line-height: 1.2; }
  .dh-hoje { margin-top: 16px; }
  .dh-hoje span { color: #a1a1aa; font-size: 13px; }
  .dh-hoje strong { display: block; font-size: clamp(30px, 4vw, 42px); font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .dh-dica {
    margin-top: 16px; display: inline-flex; align-items: center; gap: 10px; max-width: 100%;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14);
    border-radius: 999px; padding: 9px 16px; font-size: 14px; text-align: left; color: #fff;
    transition: opacity .35s ease, transform .35s ease, background .2s ease;
  }
  .dh-dica:hover { background: rgba(255,255,255,.14); }
  .dh-dica.trocando { opacity: 0; transform: translateY(6px); }
  .dh-arte { position: relative; height: 180px; transition: transform .25s ease-out; }
  .dh-arte .dh-simbolo { position: absolute; inset: 20px 0; color: #fff; animation: dh-flutua 6s ease-in-out infinite; }
  .dh-arte .dh-simbolo svg { width: 100%; height: 100%; display: block; }
  .dh-arte .dh-estrela { position: absolute; opacity: 0; animation: dh-brilho 3.2s ease-in-out infinite; }
  @keyframes dh-flutua { 50% { translate: 0 -8px; } }
  @keyframes dh-brilho { 0%, 100% { opacity: 0; transform: scale(.5) rotate(0); } 45% { opacity: 1; transform: scale(1) rotate(45deg); } }
  @media (max-width: 700px) {
    .dh { grid-template-columns: 1fr; padding: 22px; }
    .dh-arte { position: absolute; right: -30px; top: 6px; width: 170px; height: 120px; opacity: .25; }
  }

  /* Vitrine dos mais vendidos */
  .vv-card-topo { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
  .vv-setas { display: flex; gap: 6px; }
  .vv-setas button { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); font-size: 18px; }
  .vv-trilho { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; scrollbar-width: none; }
  .vv-trilho::-webkit-scrollbar { display: none; }
  .vv-item { flex: 0 0 180px; scroll-snap-align: start; border: 1px solid var(--border); border-radius: 16px; overflow: hidden; background: var(--surface); cursor: pointer; transition: transform .2s ease, box-shadow .2s ease; }
  .vv-item:hover { transform: translateY(-4px); box-shadow: 0 18px 36px -24px rgba(0,0,0,.5); }
  .vv-foto { height: 180px; background: var(--surface-2); overflow: hidden; }
  .vv-foto img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .5s ease; }
  .vv-item:hover .vv-foto img { transform: scale(1.07); }
  .vv-texto { padding: 10px 12px; }
  .vv-texto strong { display: block; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vv-texto span { font-size: 12.5px; color: var(--muted); }
  .vv-pos { position: absolute; }

  /* Gráfico que responde ao toque */
  .db-col { cursor: pointer; position: relative; }
  .db-col.sel .db-barra { background: #16a34a; }
  .db-dica {
    position: absolute; bottom: calc(100% + 6px); left: 50%; translate: -50% 0; z-index: 3;
    background: #000; color: #fff; font-size: 12px; padding: 6px 10px; border-radius: 9px; white-space: nowrap;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .dh-arte .dh-simbolo, .dh-arte .dh-estrela { animation: none !important; }
    .dh-arte .dh-estrela { opacity: .7; }
    .vv-item, .vv-foto img, .dh-dica { transition: none !important; }
  }
`;
document.head.appendChild(estiloDash);

const viewDash = document.getElementById("view-dashboard");

// ---------- Banner de abertura ----------
const dh = document.createElement("section");
dh.className = "dh";
dh.id = "dashHero";
dh.innerHTML = `
  <div>
    <h2 id="dhOla">Olá!</h2>
    <div class="dh-hoje"><span>Vendido hoje</span><strong id="dhHoje">R$ 0,00</strong><span id="dhHojeQtd"></span></div>
    <button class="dh-dica" id="dhDica" type="button"><span>✦</span><span id="dhDicaTexto">Carregando as dicas do Pulso...</span></button>
  </div>
  <div class="dh-arte" id="dhArte" aria-hidden="true">
    <div class="dh-simbolo">${ARYA_SIMBOLO}</div>
    <span class="dh-estrela" style="top:6px; right:30px; font-size:18px;">✦</span>
    <span class="dh-estrela" style="bottom:10px; left:20px; font-size:12px; animation-delay:1.2s;">✦</span>
    <span class="dh-estrela" style="top:50%; right:0; font-size:10px; animation-delay:2.1s;">✦</span>
  </div>
`;
viewDash.insertBefore(dh, viewDash.firstChild);

const dhArte = document.getElementById("dhArte");
if (!SEM_MOV_30) {
  dh.addEventListener("pointermove", function (e) {
    const r = dh.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5;
    const y = (e.clientY - r.top) / r.height - .5;
    dhArte.style.transform = "translate(" + (x * 24) + "px," + (y * 16) + "px) rotate(" + (x * 6) + "deg)";
  });
  dh.addEventListener("pointerleave", function () { dhArte.style.transform = ""; });
}

let dhDicas = [];
let dhIndice = 0;
let dhIntervalo = null;

function dhMostrarDica() {
  const el = document.getElementById("dhDica");
  const texto = document.getElementById("dhDicaTexto");
  if (!dhDicas.length) return;
  el.classList.add("trocando");
  setTimeout(function () {
    texto.textContent = dhDicas[dhIndice % dhDicas.length].texto;
    el.classList.remove("trocando");
  }, 350);
}
document.getElementById("dhDica").addEventListener("click", function () {
  const dica = dhDicas[dhIndice % dhDicas.length];
  if (!dica || !dica.view) return;
  const botao = document.querySelector('.nav [data-view="' + dica.view + '"]');
  if (botao) botao.click();
});

// ---------- Vitrine dos mais vendidos ----------
const vvCard = document.createElement("article");
vvCard.className = "card";
vvCard.id = "cardVitrineDash";
vvCard.style.marginBottom = "16px";
vvCard.hidden = true;
vvCard.innerHTML = `
  <div class="vv-card-topo">
    <h2 id="vvTitulo">Mais vendidos · 30 dias</h2>
    <div class="vv-setas"><button type="button" id="vvEsq" aria-label="Anterior">‹</button><button type="button" id="vvDir" aria-label="Próximo">›</button></div>
  </div>
  <div class="vv-trilho" id="vvTrilho"></div>
`;
const gradeDash = viewDash.querySelector(".grid-4");
if (gradeDash) gradeDash.after(vvCard);
else viewDash.appendChild(vvCard);

const vvTrilho = document.getElementById("vvTrilho");
let vvPausa = false;
let vvAuto = null;
function vvPassar(direcao) {
  const passo = 194;
  const fim = vvTrilho.scrollWidth - vvTrilho.clientWidth - 4;
  if (direcao > 0 && vvTrilho.scrollLeft >= fim) vvTrilho.scrollTo({ left: 0, behavior: "smooth" });
  else vvTrilho.scrollBy({ left: passo * direcao, behavior: "smooth" });
}
document.getElementById("vvEsq").addEventListener("click", function () { vvPassar(-1); });
document.getElementById("vvDir").addEventListener("click", function () { vvPassar(1); });
["pointerdown", "touchstart", "mouseenter"].forEach(function (ev) {
  vvTrilho.addEventListener(ev, function () { vvPausa = true; }, { passive: true });
});
vvTrilho.addEventListener("mouseleave", function () { vvPausa = false; });
vvTrilho.addEventListener("touchend", function () { setTimeout(function () { vvPausa = false; }, 4000); }, { passive: true });

function vvAbrirFoto(lista, indice) {
  if (typeof lbFundo === "undefined") return;
  lbLista = lista;
  lbIndice = indice;
  lbFundo.hidden = false;
  lbMostrar();
}

// ---------- Carregar tudo ----------
let dashInterTimer = null;
async function carregarDashInterativo() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const usuario = await cliente.auth.getUser();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const trintaDias = new Date(hoje.getTime() - 29 * 86400000);
    const empresaId = await obterEmpresaId();

    const r = await Promise.all([
      cliente.from("profiles").select("full_name").eq("id", usuario.data.user.id).maybeSingle(),
      cliente.from("sales").select("id, total, created_at").gte("created_at", trintaDias.toISOString()).neq("status", "cancelled"),
      cliente.from("products").select("id, name, sale_price, stock_quantity, min_stock, image_url, created_at"),
      cliente.from("quotes").select("status, total").eq("status", "accepted"),
      cliente.from("companies").select("settings").eq("id", empresaId).maybeSingle()
    ]);
    r.forEach(function (x) { if (x.error) throw x.error; });

    const nome = r[0].data && r[0].data.full_name ? String(r[0].data.full_name).trim().split(" ")[0] : "";
    const vendas = r[1].data || [];
    const produtos = r[2].data || [];
    const aceitos = r[3].data || [];
    const settings = (r[4].data && r[4].data.settings) || {};

    // Saudação e vendido hoje
    const hora = new Date().getHours();
    document.getElementById("dhOla").textContent =
      (hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite") + (nome ? ", " + nome : "") + ".";
    const deHoje = vendas.filter(function (v) { return new Date(v.created_at) >= hoje; });
    const totalHoje = deHoje.reduce(function (s, v) { return s + Number(v.total); }, 0);
    const elHoje = document.getElementById("dhHoje");
    if (typeof contarAte === "function") contarAte(elHoje, totalHoje, true);
    else elHoje.textContent = moeda(totalHoje);
    document.getElementById("dhHojeQtd").textContent =
      deHoje.length === 1 ? "1 venda hoje" : deHoje.length + " vendas hoje";

    // Dicas com números reais
    dhDicas = [];
    const baixos = produtos.filter(function (p) { return p.min_stock > 0 && p.stock_quantity <= p.min_stock; });
    if (baixos.length) dhDicas.push({ texto: baixos.length + " produto(s) com estoque baixo. Toque para ver.", view: "produtos" });
    if (aceitos.length) {
      const soma = aceitos.reduce(function (s, o) { return s + Number(o.total); }, 0);
      dhDicas.push({ texto: aceitos.length + " orçamento(s) aceito(s): " + moeda(soma) + " esperando virar venda.", view: "orcamentos" });
    }
    const meta = Number(settings.meta_mensal || 0);
    if (meta > 0) {
      const doMes = vendas.filter(function (v) { return new Date(v.created_at) >= inicioMes; })
        .reduce(function (s, v) { return s + Number(v.total); }, 0);
      dhDicas.push({ texto: doMes >= meta
        ? "Meta do mês batida! Você já vendeu " + moeda(doMes) + "."
        : "Faltam " + moeda(meta - doMes) + " para a meta do mês.", view: null });
    }
    dhDicas.push({ texto: "Veja todas as recomendações do ARYA Pulso.", view: "intelligence" });
    dhIndice = 0;
    dhMostrarDica();
    clearInterval(dhIntervalo);
    if (!SEM_MOV_30 && dhDicas.length > 1) {
      dhIntervalo = setInterval(function () { dhIndice += 1; dhMostrarDica(); }, 4500);
    }

    // Vitrine: mais vendidos com foto (ou os mais recentes com foto)
    const qtdPorProduto = {};
    if (vendas.length) {
      const ids = vendas.map(function (v) { return v.id; });
      for (let i = 0; i < ids.length; i += 150) {
        const it = await cliente.from("sale_items").select("product_id, quantity").in("sale_id", ids.slice(i, i + 150));
        if (it.error) throw it.error;
        (it.data || []).forEach(function (x) {
          if (x.product_id) qtdPorProduto[x.product_id] = (qtdPorProduto[x.product_id] || 0) + x.quantity;
        });
      }
    }
    const comFoto = produtos.filter(function (p) { return p.image_url; });
    let lista = comFoto.filter(function (p) { return qtdPorProduto[p.id]; })
      .sort(function (a, b) { return qtdPorProduto[b.id] - qtdPorProduto[a.id]; });
    let titulo = "Mais vendidos · 30 dias";
    if (lista.length === 0) {
      lista = comFoto.slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
      titulo = "Sua vitrine";
    }
    lista = lista.slice(0, 12);

    vvTrilho.innerHTML = "";
    if (lista.length === 0) {
      vvCard.hidden = true;
    } else {
      document.getElementById("vvTitulo").textContent = titulo;
      lista.forEach(function (p, i) {
        const item = document.createElement("div");
        item.className = "vv-item";
        item.setAttribute("role", "button");
        item.tabIndex = 0;
        item.setAttribute("aria-label", "Ver foto de " + p.name);
        const foto = document.createElement("div");
        foto.className = "vv-foto";
        const img = document.createElement("img");
        img.src = p.image_url;
        img.alt = p.name;
        img.loading = "lazy";
        foto.appendChild(img);
        const texto = document.createElement("div");
        texto.className = "vv-texto";
        const n = document.createElement("strong");
        n.textContent = p.name;
        const s = document.createElement("span");
        s.textContent = qtdPorProduto[p.id]
          ? qtdPorProduto[p.id] + " vendido(s) · " + moeda(p.sale_price)
          : moeda(p.sale_price) + " · estoque " + p.stock_quantity;
        texto.appendChild(n);
        texto.appendChild(s);
        item.appendChild(foto);
        item.appendChild(texto);
        item.addEventListener("click", function () { vvAbrirFoto(lista, i); });
        item.addEventListener("keydown", function (e) { if (e.key === "Enter") vvAbrirFoto(lista, i); });
        vvTrilho.appendChild(item);
      });
      vvCard.hidden = false;
      clearInterval(vvAuto);
      if (!SEM_MOV_30 && lista.length > 2) {
        vvAuto = setInterval(function () { if (!vvPausa && !vvCard.hidden) vvPassar(1); }, 3200);
      }
    }
  } catch (e) {
    console.error("Dashboard interativo:", e);
  }
}

function agendarDashInterativo() {
  clearTimeout(dashInterTimer);
  dashInterTimer = setTimeout(carregarDashInterativo, 350);
}

// ---------- Gráfico que responde ao toque ----------
// Esta versão substitui a anterior: guarda o valor exato de cada dia na barra.
function dbDesenharGrafico(vendas) {
  const grafico = document.getElementById("dbGrafico");
  grafico.innerHTML = "";

  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    dias.push({ data: d, chave: chaveDia(d), total: 0 });
  }
  vendas.forEach(function (v) {
    const chave = chaveDia(new Date(v.created_at));
    const dia = dias.find(function (x) { return x.chave === chave; });
    if (dia) dia.total += Number(v.total);
  });

  const maximo = Math.max.apply(null, dias.map(function (d) { return d.total; }));
  const somaSemana = dias.reduce(function (s, d) { return s + d.total; }, 0);
  dbTexto("dbSemanaTotal", "Total da semana: " + moeda(somaSemana));

  dias.forEach(function (d, i) {
    const col = document.createElement("div");
    col.className = "db-col" + (i === 6 ? " db-hoje" : "");
    col.dataset.valor = d.total;
    col.dataset.dia = i === 6 ? "Hoje" : d.data.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });

    const valor = document.createElement("span");
    valor.className = "db-valor";
    valor.textContent = d.total > 0 ? moedaCurta(d.total) : "";

    const barra = document.createElement("div");
    barra.className = "db-barra" + (d.total > 0 ? "" : " vazia");
    barra.style.height = (maximo > 0 ? Math.max(3, Math.round(140 * d.total / maximo)) : 3) + "px";

    const dia = document.createElement("span");
    dia.className = "db-dia";
    dia.textContent = i === 6 ? "Hoje" : d.data.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

    col.appendChild(valor);
    col.appendChild(barra);
    col.appendChild(dia);
    grafico.appendChild(col);
  });
}

document.getElementById("dbGrafico").addEventListener("click", function (e) {
  const col = e.target.closest(".db-col");
  if (!col) return;
  const jaSelecionada = col.classList.contains("sel");
  this.querySelectorAll(".db-col").forEach(function (c) {
    c.classList.remove("sel");
    const antiga = c.querySelector(".db-dica");
    if (antiga) antiga.remove();
  });
  if (jaSelecionada) return;
  col.classList.add("sel");
  const dica = document.createElement("span");
  dica.className = "db-dica";
  dica.textContent = col.dataset.dia + " · " + moeda(Number(col.dataset.valor || 0));
  col.appendChild(dica);
});

document.querySelectorAll('[data-view="dashboard"]').forEach(function (botao) {
  botao.addEventListener("click", agendarDashInterativo);
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (sessao) {
      agendarDashInterativo();
    } else {
      clearInterval(dhIntervalo);
      clearInterval(vvAuto);
      vvCard.hidden = true;
      vvTrilho.innerHTML = "";
    }
  });
});
// FIM DA PARTE 30
// ===== PARTE 32: Dashboard completo (pagamentos, comparação e atividade de hoje) =====
const estilo32 = document.createElement("style");
estilo32.textContent = `
  .d32-linha { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .d32-rosca { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
  .d32-centro { position: relative; width: 180px; height: 180px; flex-shrink: 0; }
  .d32-centro svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .d32-centro circle { fill: none; stroke-width: 22; cursor: pointer; transition: stroke-dasharray .9s cubic-bezier(.2,.8,.2,1), opacity .2s ease; }
  .d32-txt { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; pointer-events: none; }
  .d32-txt strong { display: block; font-size: 18px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .d32-txt span { display: block; max-width: 116px; margin: 0 auto; font-size: 11.5px; line-height: 1.3; color: var(--muted); }
  .d32-legenda { display: grid; gap: 4px; flex: 1; min-width: 190px; }
  .d32-leg { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 10px; text-align: left; width: 100%; font-size: 14px; }
  .d32-leg:hover, .d32-leg.ativo { background: var(--surface-2); }
  .d32-leg i { width: 12px; height: 12px; border-radius: 4px; flex-shrink: 0; }
  .d32-leg b { margin-left: auto; font-variant-numeric: tabular-nums; }
  .d32-comp { display: grid; gap: 20px; }
  .d32-comp-topo { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; font-weight: 500; }
  .d32-var { font-weight: 600; font-size: 13px; color: var(--muted); }
  .d32-var.sobe { color: var(--success); }
  .d32-var.desce { color: var(--danger); }
  .d32-barras { display: grid; gap: 6px; margin-top: 8px; }
  .d32-b { display: grid; grid-template-columns: 90px 1fr auto; gap: 10px; align-items: center; font-size: 12px; color: var(--muted); }
  .d32-b .t { height: 10px; border-radius: 999px; background: var(--surface-2); overflow: hidden; }
  .d32-b .t i { display: block; height: 100%; width: 0; border-radius: 999px; background: var(--text); transition: width .9s cubic-bezier(.2,.8,.2,1); }
  .d32-b.antes .t i { background: var(--border-strong); }
  .d32-b .v { font-variant-numeric: tabular-nums; color: var(--text); min-width: 86px; text-align: right; }
  .d32-ev { display: grid; grid-template-columns: 52px 30px 1fr auto; gap: 10px; align-items: center; padding: 11px 0; border-bottom: 1px solid var(--border); animation: d32-entra .4s ease backwards; }
  .d32-ev:last-child { border-bottom: 0; }
  .d32-hora { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .d32-ic { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; background: var(--surface-2); color: var(--text); }
  .d32-ic.venda { background: #000; color: #fff; }
  .d32-ic.ok { background: #dcfce7; color: #15803d; }
  .d32-ic.canc { background: #fee2e2; color: #b91c1c; }
  .d32-ev p { font-size: 14px; font-weight: 500; }
  .d32-ev small { display: block; font-size: 12px; color: var(--muted); font-weight: 400; }
  .d32-ev b { font-variant-numeric: tabular-nums; font-size: 14px; }
  .d32-ev b.riscado { text-decoration: line-through; color: var(--muted); }
  @keyframes d32-entra { from { opacity: 0; transform: translateY(8px); } }
  @media (max-width: 900px) { .d32-linha { grid-template-columns: 1fr; } }
  @media (max-width: 520px) {
    .d32-rosca { justify-content: center; }
    .d32-ev { grid-template-columns: 44px 30px 1fr; }
    .d32-ev b { grid-column: 3; }
  }
  @media (prefers-reduced-motion: reduce) {
    .d32-centro circle, .d32-b .t i { transition: none; }
    .d32-ev { animation: none; }
  }
`;
document.head.appendChild(estilo32);

const d32Linha = document.createElement("div");
d32Linha.className = "d32-linha";
d32Linha.innerHTML = `
  <article class="card">
    <div class="card-head"><h2>Formas de pagamento</h2><span class="item-sub">Este mês</span></div>
    <div class="d32-rosca">
      <div class="d32-centro">
        <svg viewBox="0 0 200 200" id="d32Svg" role="img" aria-label="Gráfico das formas de pagamento"></svg>
        <div class="d32-txt"><div><strong id="d32Centro">—</strong><span id="d32CentroSub">no mês</span></div></div>
      </div>
      <div class="d32-legenda" id="d32Legenda"></div>
    </div>
  </article>
  <article class="card">
    <div class="card-head"><h2>Este mês x mês passado</h2><span class="item-sub" id="d32CompSub"></span></div>
    <div class="d32-comp" id="d32Comp"></div>
  </article>
`;
const d32Tempo = document.createElement("article");
d32Tempo.className = "card";
d32Tempo.style.marginBottom = "16px";
d32Tempo.innerHTML = `
  <div class="card-head"><h2 id="d32TempoTitulo">Hoje na empresa</h2><span class="item-sub" id="d32TempoSub"></span></div>
  <div id="d32Lista"></div>
`;
const d32Ancora = document.getElementById("dbGrafico").closest(".card");
d32Ancora.after(d32Linha);
d32Linha.after(d32Tempo);

const D32_CORES = ["#0a0a0a", "#16a34a", "#71717a", "#a1a1aa", "#d4d4d8"];
const D32_RAIO = 78;
const D32_VOLTA = 2 * Math.PI * D32_RAIO;
let d32Fatias = [];
let d32TotalMes = 0;
let d32Selecionada = null;
let d32Timer = null;

function d32Escrever(el, valor, ehMoeda) {
  if (typeof contarAte === "function") contarAte(el, valor, ehMoeda);
  else el.textContent = ehMoeda ? moeda(valor) : String(valor);
}

function d32Selecionar(chave) {
  d32Selecionada = d32Selecionada === chave ? null : chave;
  document.querySelectorAll("#d32Svg circle[data-chave]").forEach(function (c) {
    c.style.opacity = d32Selecionada && c.dataset.chave !== d32Selecionada ? ".25" : "1";
  });
  document.querySelectorAll(".d32-leg").forEach(function (l) {
    l.classList.toggle("ativo", l.dataset.chave === d32Selecionada);
  });
  const centro = document.getElementById("d32Centro");
  const sub = document.getElementById("d32CentroSub");
  const f = d32Fatias.find(function (x) { return x.chave === d32Selecionada; });
  if (f) {
    centro.textContent = moeda(f.valor);
    sub.textContent = (nomesPagamento[f.chave] || f.chave) + " · " + Math.round(100 * f.valor / d32TotalMes) + "%";
  } else {
    centro.textContent = moeda(d32TotalMes);
    sub.textContent = "no mês";
  }
}

function d32DesenharRosca(vendasMes) {
  const svg = document.getElementById("d32Svg");
  const legenda = document.getElementById("d32Legenda");
  svg.innerHTML = "";
  legenda.innerHTML = "";
  d32Selecionada = null;

  const porPag = {};
  vendasMes.forEach(function (v) {
    porPag[v.payment_method] = (porPag[v.payment_method] || 0) + Number(v.total);
  });
  d32TotalMes = vendasMes.reduce(function (s, v) { return s + Number(v.total); }, 0);
  d32Fatias = Object.keys(porPag)
    .map(function (k) { return { chave: k, valor: porPag[k] }; })
    .sort(function (a, b) { return b.valor - a.valor; });

  const ns = "http://www.w3.org/2000/svg";
  const fundo = document.createElementNS(ns, "circle");
  fundo.setAttribute("cx", "100"); fundo.setAttribute("cy", "100"); fundo.setAttribute("r", String(D32_RAIO));
  fundo.style.stroke = "var(--surface-2)";
  svg.appendChild(fundo);

  if (d32TotalMes <= 0) {
    document.getElementById("d32Centro").textContent = "R$ 0,00";
    document.getElementById("d32CentroSub").textContent = "sem vendas no mês";
    const vazio = document.createElement("p");
    vazio.className = "item-sub";
    vazio.textContent = "Registre vendas para ver como seus clientes pagam.";
    legenda.appendChild(vazio);
    return;
  }

  let deslocamento = 0;
  const espaco = d32Fatias.length > 1 ? 3 : 0;
  d32Fatias.forEach(function (f, i) {
    const cor = D32_CORES[i % D32_CORES.length];
    const tamanho = Math.max(0, D32_VOLTA * f.valor / d32TotalMes - espaco);
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "100"); c.setAttribute("cy", "100"); c.setAttribute("r", String(D32_RAIO));
    c.dataset.chave = f.chave;
    c.style.stroke = cor;
    c.style.strokeDasharray = "0 " + D32_VOLTA;
    c.style.strokeDashoffset = String(-deslocamento);
    c.addEventListener("click", function () { d32Selecionar(f.chave); });
    svg.appendChild(c);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { c.style.strokeDasharray = tamanho + " " + (D32_VOLTA - tamanho); });
    });
    deslocamento += tamanho + espaco;

    const item = document.createElement("button");
    item.type = "button";
    item.className = "d32-leg";
    item.dataset.chave = f.chave;
    const quadrado = document.createElement("i");
    quadrado.style.background = cor;
    const nome = document.createElement("span");
    nome.textContent = (nomesPagamento[f.chave] || f.chave) + " · " + Math.round(100 * f.valor / d32TotalMes) + "%";
    const valor = document.createElement("b");
    valor.textContent = moeda(f.valor);
    item.appendChild(quadrado);
    item.appendChild(nome);
    item.appendChild(valor);
    item.addEventListener("click", function () { d32Selecionar(f.chave); });
    legenda.appendChild(item);
  });

  document.getElementById("d32CentroSub").textContent = "no mês";
  d32Escrever(document.getElementById("d32Centro"), d32TotalMes, true);
}

function d32Variacao(agora, antes) {
  if (antes <= 0) return agora > 0 ? { texto: "novo", classe: "sobe" } : { texto: "—", classe: "" };
  const pct = Math.round(100 * (agora - antes) / antes);
  if (pct === 0) return { texto: "igual", classe: "" };
  return { texto: (pct > 0 ? "▲ " : "▼ ") + Math.abs(pct) + "%", classe: pct > 0 ? "sobe" : "desce" };
}

function d32DesenharComparacao(mes, passado, diaLimite) {
  const area = document.getElementById("d32Comp");
  area.innerHTML = "";
  document.getElementById("d32CompSub").textContent = "Até o dia " + diaLimite + " de cada mês";

  function soma(lista) { return lista.reduce(function (s, v) { return s + Number(v.total); }, 0); }
  const fatA = soma(mes), fatB = soma(passado);
  const linhas = [
    { nome: "Faturamento", a: fatA, b: fatB, moeda: true },
    { nome: "Vendas", a: mes.length, b: passado.length, moeda: false },
    { nome: "Ticket médio", a: mes.length ? fatA / mes.length : 0, b: passado.length ? fatB / passado.length : 0, moeda: true }
  ];

  linhas.forEach(function (l) {
    const bloco = document.createElement("div");
    const topo = document.createElement("div");
    topo.className = "d32-comp-topo";
    const nome = document.createElement("span");
    nome.textContent = l.nome;
    const variacao = d32Variacao(l.a, l.b);
    const v = document.createElement("span");
    v.className = "d32-var " + variacao.classe;
    v.textContent = variacao.texto;
    topo.appendChild(nome);
    topo.appendChild(v);
    bloco.appendChild(topo);

    const barras = document.createElement("div");
    barras.className = "d32-barras";
    const maior = Math.max(l.a, l.b, 0.0001);
    [["Este mês", l.a, ""], ["Mês passado", l.b, " antes"]].forEach(function (par) {
      const linha = document.createElement("div");
      linha.className = "d32-b" + par[2];
      const rot = document.createElement("span");
      rot.textContent = par[0];
      const trilho = document.createElement("div");
      trilho.className = "t";
      const cheio = document.createElement("i");
      trilho.appendChild(cheio);
      const val = document.createElement("span");
      val.className = "v";
      val.textContent = l.moeda ? moeda(par[1]) : String(par[1]);
      linha.appendChild(rot);
      linha.appendChild(trilho);
      linha.appendChild(val);
      barras.appendChild(linha);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { cheio.style.width = Math.round(100 * par[1] / maior) + "%"; });
      });
    });
    bloco.appendChild(barras);
    area.appendChild(bloco);
  });
}

function d32Evento(lista, quando, icone, classe, titulo, detalhe, valor, riscado) {
  lista.push({ quando: new Date(quando), icone: icone, classe: classe, titulo: titulo, detalhe: detalhe, valor: valor, riscado: riscado });
}

function d32DesenharTempo(eventos, soHoje) {
  const area = document.getElementById("d32Lista");
  area.innerHTML = "";
  document.getElementById("d32TempoTitulo").textContent = soHoje ? "Hoje na empresa" : "Últimas atividades";
  document.getElementById("d32TempoSub").textContent = soHoje
    ? eventos.length + (eventos.length === 1 ? " acontecimento" : " acontecimentos")
    : "Nada hoje ainda. Veja os últimos 7 dias.";

  if (eventos.length === 0) {
    const vazio = document.createElement("div");
    vazio.className = "empty";
    vazio.textContent = "✦ Nenhuma atividade nos últimos 7 dias. Registre uma venda para começar.";
    area.appendChild(vazio);
    return;
  }

  eventos.slice(0, 10).forEach(function (e, i) {
    const linha = document.createElement("div");
    linha.className = "d32-ev";
    linha.style.animationDelay = (i * 0.05) + "s";

    const hora = document.createElement("span");
    hora.className = "d32-hora";
    hora.textContent = soHoje
      ? e.quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : e.quando.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

    const ic = document.createElement("span");
    ic.className = "d32-ic " + e.classe;
    ic.textContent = e.icone;

    const texto = document.createElement("p");
    texto.textContent = e.titulo;
    const sub = document.createElement("small");
    sub.textContent = e.detalhe;
    texto.appendChild(sub);

    linha.appendChild(hora);
    linha.appendChild(ic);
    linha.appendChild(texto);
    if (e.valor !== null) {
      const v = document.createElement("b");
      if (e.riscado) v.className = "riscado";
      v.textContent = moeda(e.valor);
      linha.appendChild(v);
    }
    area.appendChild(linha);
  });
}

async function carregarDashboardCompleto() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const agora = new Date();
    const hoje = new Date(agora); hoje.setHours(0, 0, 0, 0);
    const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
    const inicioPassado = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
    const diasPassado = new Date(agora.getFullYear(), agora.getMonth(), 0).getDate();
    const diaLimite = Math.min(agora.getDate(), diasPassado);
    const fimPassado = new Date(agora.getFullYear(), agora.getMonth() - 1, diaLimite,
      agora.getHours(), agora.getMinutes(), agora.getSeconds());
    const seteDias = new Date(hoje.getTime() - 6 * 86400000);
    const desde = inicioPassado < seteDias ? inicioPassado : seteDias;

    const r = await Promise.all([
      cliente.from("sales").select("id, customer_id, total, payment_method, status, created_at")
        .gte("created_at", desde.toISOString()).order("created_at", { ascending: false }),
      cliente.from("customers").select("id, name, created_at"),
      cliente.from("quotes").select("id, customer_id, status, total, created_at, updated_at")
        .gte("updated_at", seteDias.toISOString())
    ]);
    r.forEach(function (x) { if (x.error) throw x.error; });

    const vendas = r[0].data || [];
    const clientes = r[1].data || [];
    const orcamentos = r[2].data || [];
    const nomes = {};
    clientes.forEach(function (c) { nomes[c.id] = c.name; });
    function nomeCli(id) { return id && nomes[id] ? nomes[id] : "Sem cliente"; }

    const validas = vendas.filter(function (v) { return v.status !== "cancelled"; });
    const doMes = validas.filter(function (v) { return new Date(v.created_at) >= inicioMes; });
    const doPassado = validas.filter(function (v) {
      const d = new Date(v.created_at);
      return d >= inicioPassado && d <= fimPassado;
    });

    d32DesenharRosca(doMes);
    d32DesenharComparacao(doMes, doPassado, diaLimite);

    // Linha do tempo
    const eventos = [];
    vendas.forEach(function (v) {
      if (new Date(v.created_at) < seteDias) return;
      if (v.status === "cancelled") {
        d32Evento(eventos, v.created_at, "✕", "canc", "Venda cancelada", nomeCli(v.customer_id), Number(v.total), true);
      } else {
        d32Evento(eventos, v.created_at, "$", "venda", "Venda · " + nomeCli(v.customer_id),
          nomesPagamento[v.payment_method] || v.payment_method, Number(v.total), false);
      }
    });
    orcamentos.forEach(function (o) {
      if (o.status === "converted") {
        d32Evento(eventos, o.updated_at, "✓", "ok", "Orçamento virou venda", nomeCli(o.customer_id), Number(o.total), false);
      } else if (o.status === "accepted") {
        d32Evento(eventos, o.updated_at, "✓", "ok", "Orçamento aceito", nomeCli(o.customer_id), Number(o.total), false);
      } else if (o.status === "rejected") {
        d32Evento(eventos, o.updated_at, "✕", "canc", "Orçamento recusado", nomeCli(o.customer_id), Number(o.total), true);
      } else if (new Date(o.created_at) >= seteDias) {
        d32Evento(eventos, o.created_at, "◇", "", o.status === "sent" ? "Orçamento enviado" : "Orçamento criado",
          nomeCli(o.customer_id), Number(o.total), false);
      }
    });
    clientes.forEach(function (c) {
      if (new Date(c.created_at) >= seteDias) {
        d32Evento(eventos, c.created_at, "+", "", "Novo cliente", c.name, null, false);
      }
    });
    eventos.sort(function (a, b) { return b.quando - a.quando; });

    const deHoje = eventos.filter(function (e) { return e.quando >= hoje; });
    d32DesenharTempo(deHoje.length ? deHoje : eventos, deHoje.length > 0);
  } catch (e) {
    console.error("Dashboard completo:", e);
  }
}

function agendarDashboardCompleto() {
  clearTimeout(d32Timer);
  d32Timer = setTimeout(carregarDashboardCompleto, 450);
}

document.querySelectorAll('[data-view="dashboard"]').forEach(function (botao) {
  botao.addEventListener("click", agendarDashboardCompleto);
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (sessao) {
      agendarDashboardCompleto();
    } else {
      clearTimeout(d32Timer);
      document.getElementById("d32Svg").innerHTML = "";
      document.getElementById("d32Legenda").innerHTML = "";
      document.getElementById("d32Comp").innerHTML = "";
      document.getElementById("d32Lista").innerHTML = "";
    }
  });
});
// FIM DA PARTE 32
// ===== PARTE 33: Ficha do cliente (avatar, etiquetas, WhatsApp e gráfico de compras) =====
const estilo33 = document.createElement("style");
estilo33.textContent = `
  .c33-linha { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1; }
  .c33-av {
    width: 44px; height: 44px; flex-shrink: 0; border-radius: 50%; color: #fff;
    display: grid; place-items: center; font-weight: 600; font-size: 15px; letter-spacing: .02em;
  }
  .c33-av.grande { width: 64px; height: 64px; font-size: 22px; }
  .c33-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
  .c33-tag { font-size: 11px; font-weight: 600; border-radius: 999px; padding: 2px 9px; border: 1px solid var(--border); color: var(--muted); }
  .c33-tag.vip { background: #000; color: #fff; border-color: #000; }
  .c33-tag.fiel { background: #dcfce7; color: #15803d; border-color: #bbf7d0; }
  .c33-tag.novo { background: #dbeafe; color: #1d4ed8; border-color: #bfdbfe; }
  .c33-tag.sumido { background: #fff7ed; color: #c2410c; border-color: #fed7aa; }
  .c33-resumo { font-size: 12.5px; color: var(--muted); margin-top: 3px; }
  a.c33-zap { text-decoration: none; }
  .c33-topo { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
  .c33-topo h3 { margin: 0; font-size: 20px; letter-spacing: -.01em; }
  .c33-topo .c33-acoes { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
  .c33-graf-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; margin-top: 12px; }
  .c33-graf { display: flex; align-items: flex-end; gap: 10px; height: 130px; margin-top: 10px; }
  .c33-col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; cursor: pointer; }
  .c33-barra { width: 100%; max-width: 44px; min-height: 3px; border-radius: 7px 7px 3px 3px; background: var(--text); transform-origin: bottom; animation: c33-cresce .7s cubic-bezier(.2,.8,.2,1) backwards; }
  .c33-barra.vazia { background: var(--border); }
  .c33-col.sel .c33-barra { background: #16a34a; }
  .c33-val { font-size: 11px; font-weight: 600; color: var(--muted); min-height: 14px; white-space: nowrap; }
  .c33-mes { font-size: 12px; color: var(--muted); text-transform: capitalize; }
  @keyframes c33-cresce { from { transform: scaleY(0); } }
  @media (prefers-reduced-motion: reduce) { .c33-barra { animation: none; } }
`;
document.head.appendChild(estilo33);

const C33_CORES = ["#0a0a0a", "#3f3f46", "#16a34a", "#2563eb", "#7c3aed", "#d97706", "#db2777", "#0891b2"];
let c33Stats = {};

function c33Cor(texto) {
  let h = 0;
  String(texto || "").split("").forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
  return C33_CORES[h % C33_CORES.length];
}

function c33Iniciais(nome) {
  const partes = String(nome || "?").trim().split(/\s+/);
  const a = partes[0] ? partes[0].charAt(0) : "?";
  const b = partes.length > 1 ? partes[partes.length - 1].charAt(0) : "";
  return (a + b).toUpperCase();
}

function c33Avatar(c, grande) {
  const av = document.createElement("div");
  av.className = "c33-av" + (grande ? " grande" : "");
  av.style.background = c33Cor(c.id || c.name);
  av.textContent = c33Iniciais(c.name);
  av.setAttribute("aria-hidden", "true");
  return av;
}

function c33Dias(data) {
  const d = new Date(data); d.setHours(0, 0, 0, 0);
  const h = new Date(); h.setHours(0, 0, 0, 0);
  return Math.round((h - d) / 86400000);
}

function c33Etiquetas(c) {
  const s = c33Stats[c.id];
  const tags = [];
  if (s && s.vip) tags.push(["VIP", "vip"]);
  else if (s && s.qtd >= 3) tags.push(["Fiel", "fiel"]);
  if (c33Dias(c.created_at) <= 30 && (!s || s.qtd <= 1)) tags.push(["Novo", "novo"]);
  if (s && s.qtd > 0 && c33Dias(s.ultima) > 60) tags.push(["Sumido", "sumido"]);
  if (!s && c33Dias(c.created_at) > 30) tags.push(["Sem compras", ""]);
  return tags.slice(0, 2);
}

function c33Tags(c) {
  const area = document.createElement("div");
  area.className = "c33-tags";
  c33Etiquetas(c).forEach(function (t) {
    const s = document.createElement("span");
    s.className = "c33-tag " + t[1];
    s.textContent = t[0];
    area.appendChild(s);
  });
  return area;
}

function c33Whats(c) {
  let d = String(c.phone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (d.length < 12) return null;
  const loja = document.querySelector(".sidebar-foot").textContent.trim();
  const msg = "Oi, " + String(c.name).trim().split(" ")[0] + "! Tudo bem? Aqui é da " + loja + ".";
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(msg);
}

function c33BotaoZap(c, classe) {
  const link = c33Whats(c);
  if (!link) return null;
  const a = document.createElement("a");
  a.className = classe + " c33-zap";
  a.href = link;
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "WhatsApp";
  return a;
}

// Esta versão de carregarClientes substitui a anterior: também calcula as compras de cada cliente.
async function carregarClientes() {
  mostrarMensagemLista("Carregando clientes...");
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) {
      mostrarMensagemLista("Entre na sua conta para ver os clientes.");
      return;
    }
    const umAno = new Date(Date.now() - 365 * 86400000);
    const r = await Promise.all([
      cliente.from("customers").select("id, name, phone, email, notes, created_at").order("created_at", { ascending: false }),
      cliente.from("sales").select("customer_id, total, created_at")
        .not("customer_id", "is", null).neq("status", "cancelled").gte("created_at", umAno.toISOString())
    ]);
    r.forEach(function (x) { if (x.error) throw x.error; });

    const stats = {};
    (r[1].data || []).forEach(function (v) {
      const s = stats[v.customer_id] || (stats[v.customer_id] = { qtd: 0, total: 0, ultima: v.created_at });
      s.qtd += 1;
      s.total += Number(v.total);
      if (new Date(v.created_at) > new Date(s.ultima)) s.ultima = v.created_at;
    });
    // VIP: os 10% que mais gastaram (pelo menos 1), com 2 compras ou mais
    const ranking = Object.keys(stats).filter(function (id) { return stats[id].qtd >= 2; })
      .sort(function (a, b) { return stats[b].total - stats[a].total; });
    ranking.slice(0, Math.max(1, Math.ceil(ranking.length * 0.1))).forEach(function (id) { stats[id].vip = true; });

    c33Stats = stats;
    clientesCache = r[0].data || [];
    confirmandoId = null;
    desenharClientes();
  } catch (e) {
    console.error(e);
    mostrarMensagemLista("Não foi possível carregar os clientes: " + (e.message || e));
  }
}

// Esta versão de desenharClientes substitui a anterior.
function desenharClientes() {
  const termo = clBuscaEl.value.trim().toLowerCase();
  const filtrados = clientesCache.filter(function (c) {
    return c.name.toLowerCase().includes(termo);
  });

  if (filtrados.length === 0) {
    mostrarMensagemLista(clientesCache.length === 0
      ? "Nenhum cliente cadastrado ainda."
      : "Nenhum cliente encontrado para essa pesquisa.");
    return;
  }

  listaClientesEl.innerHTML = "";
  filtrados.forEach(function (c) {
    const s = c33Stats[c.id];
    const linha = document.createElement("div");
    linha.className = "list-item";

    const esquerda = document.createElement("div");
    esquerda.className = "c33-linha";
    esquerda.appendChild(c33Avatar(c, false));
    const info = document.createElement("div");
    info.style.minWidth = "0";
    const nome = document.createElement("p");
    nome.className = "item-title";
    nome.textContent = c.name;
    const contato = document.createElement("p");
    contato.className = "item-sub";
    const partes = [c.phone, c.email].filter(Boolean);
    contato.textContent = partes.length ? partes.join(" · ") : "Sem contato";
    const resumo = document.createElement("p");
    resumo.className = "c33-resumo";
    resumo.textContent = s
      ? moeda(s.total) + " em " + s.qtd + (s.qtd === 1 ? " compra" : " compras") +
        " · última " + (c33Dias(s.ultima) === 0 ? "hoje" : "há " + c33Dias(s.ultima) + " dia(s)")
      : "Nenhuma compra no último ano";
    info.appendChild(nome);
    info.appendChild(contato);
    info.appendChild(c33Tags(c));
    info.appendChild(resumo);
    esquerda.appendChild(info);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    if (confirmandoId === c.id) {
      const pergunta = document.createElement("span");
      pergunta.className = "item-sub";
      pergunta.textContent = "Excluir?";
      acoes.appendChild(pergunta);
      acoes.appendChild(criarBotao("Sim, excluir", "btn btn-danger btn-small", function () { excluirCliente(c.id); }));
      acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        desenharClientes();
      }));
    } else {
      const zap = c33BotaoZap(c, "btn btn-ghost btn-small");
      if (zap) acoes.appendChild(zap);
      acoes.appendChild(criarBotao("Ficha", "btn btn-small", function () {
        confirmandoId = null;
        abrirFicha(c);
      }));
      acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
        confirmandoId = null;
        fecharHistorico();
        abrirFormulario(c);
      }));
      acoes.appendChild(criarBotao("Excluir", "btn btn-ghost btn-small", function () {
        confirmandoId = c.id;
        desenharClientes();
      }));
    }

    linha.appendChild(esquerda);
    linha.appendChild(acoes);
    listaClientesEl.appendChild(linha);
  });
}

// ---------- Ficha (o painel de histórico ganha topo e gráfico) ----------
const c33Topo = document.createElement("div");
c33Topo.className = "c33-topo";
const hiCabecalho = document.getElementById("hiTitulo").closest(".card-head");
hiCabecalho.after(c33Topo);
document.getElementById("hiTitulo").textContent = "Ficha do cliente";

const c33GrafCard = document.createElement("div");
c33GrafCard.className = "c33-graf-card";
c33GrafCard.innerHTML = '<p class="label">Compras nos últimos 6 meses</p><div class="c33-graf" id="c33Graf"></div>';
document.querySelector("#painelHistorico .hi-stats").after(c33GrafCard);

async function abrirFicha(c) {
  abrirHistorico(c);
  document.getElementById("hiTitulo").textContent = "Ficha do cliente";

  c33Topo.innerHTML = "";
  c33Topo.appendChild(c33Avatar(c, true));
  const textos = document.createElement("div");
  const h = document.createElement("h3");
  h.textContent = c.name;
  const sub = document.createElement("p");
  sub.className = "item-sub";
  sub.textContent = "Cliente desde " + new Date(c.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) +
    ([c.phone, c.email].filter(Boolean).length ? " · " + [c.phone, c.email].filter(Boolean).join(" · ") : "");
  textos.appendChild(h);
  textos.appendChild(sub);
  textos.appendChild(c33Tags(c));
  c33Topo.appendChild(textos);
  const acoes = document.createElement("div");
  acoes.className = "c33-acoes";
  const zap = c33BotaoZap(c, "btn btn-small");
  if (zap) acoes.appendChild(zap);
  acoes.appendChild(criarBotao("Editar", "btn btn-ghost btn-small", function () {
    fecharHistorico();
    abrirFormulario(c);
  }));
  c33Topo.appendChild(acoes);

  // Gráfico de compras por mês
  const graf = document.getElementById("c33Graf");
  graf.innerHTML = "";
  try {
    const cliente = await iniciarSupabase();
    const agora = new Date();
    const inicio = new Date(agora.getFullYear(), agora.getMonth() - 5, 1);
    const r = await cliente.from("sales").select("total, created_at")
      .eq("customer_id", c.id).neq("status", "cancelled").gte("created_at", inicio.toISOString());
    if (r.error) throw r.error;

    const meses = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      meses.push({ ano: d.getFullYear(), mes: d.getMonth(), rotulo: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), total: 0 });
    }
    (r.data || []).forEach(function (v) {
      const d = new Date(v.created_at);
      const m = meses.find(function (x) { return x.ano === d.getFullYear() && x.mes === d.getMonth(); });
      if (m) m.total += Number(v.total);
    });
    const maximo = Math.max.apply(null, meses.map(function (m) { return m.total; }).concat([0]));

    meses.forEach(function (m, i) {
      const col = document.createElement("div");
      col.className = "c33-col";
      col.title = m.rotulo + ": " + moeda(m.total);
      const val = document.createElement("span");
      val.className = "c33-val";
      val.textContent = m.total > 0 ? moedaCurta(m.total) : "";
      const barra = document.createElement("div");
      barra.className = "c33-barra" + (m.total > 0 ? "" : " vazia");
      barra.style.height = (maximo > 0 ? Math.max(3, Math.round(90 * m.total / maximo)) : 3) + "px";
      barra.style.animationDelay = (i * 0.06) + "s";
      const rot = document.createElement("span");
      rot.className = "c33-mes";
      rot.textContent = m.rotulo;
      col.appendChild(val);
      col.appendChild(barra);
      col.appendChild(rot);
      col.addEventListener("click", function () {
        graf.querySelectorAll(".c33-col").forEach(function (x) { x.classList.remove("sel"); });
        col.classList.add("sel");
        val.textContent = moeda(m.total);
      });
      graf.appendChild(col);
    });
  } catch (e) {
    console.error("Ficha do cliente:", e);
  }
}
// FIM DA PARTE 33
// ===== PARTE 33b: Ajustes de layout no celular =====
const estilo33b = document.createElement("style");
estilo33b.textContent = `
  @media (max-width: 640px) {
    #listaClientes .list-item,
    #listaProdutos .list-item,
    #listaVendas .list-item,
    #listaOrcamentos .list-item,
    #listaFornecedores .list-item {
      flex-direction: column; align-items: stretch; gap: 12px;
    }
    #listaClientes .item-actions,
    #listaProdutos .item-actions,
    #listaVendas .item-actions,
    #listaOrcamentos .item-actions,
    #listaFornecedores .item-actions {
      justify-content: flex-start;
    }
    #listaClientes .item-actions { padding-left: 58px; }
    .c33-linha { width: 100%; }
  }
  @media (max-width: 700px) {
    .banner > div:first-child { position: relative; z-index: 2; }
    .banner .b-arte { z-index: 1; opacity: .18 !important; top: auto; bottom: -6px; right: -26px; }
    .banner .b-sub { max-width: 30ch; }
  }
`;
document.head.appendChild(estilo33b);
// FIM DA PARTE 33b
// ===== PARTE 34: Caixa do dia e recibo da venda =====
const estilo34 = document.createElement("style");
estilo34.textContent = `
  .cx-topo { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
  .cx-dia { display: flex; align-items: center; gap: 8px; }
  .cx-dia button.seta { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); font-size: 18px; }
  .cx-dia button.seta:disabled { opacity: .35; cursor: default; }
  .cx-dia strong { min-width: 150px; text-align: center; font-size: 15px; text-transform: capitalize; }
  .cx-principal { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 12px; margin-bottom: 12px; }
  .cx-bloco { border: 1px solid var(--border); border-radius: 14px; padding: 16px; background: var(--surface); }
  .cx-bloco.escuro { background: #000; color: #fff; border-color: #000; }
  .cx-bloco.escuro .label { color: #a1a1aa; }
  .cx-bloco .cx-num { font-size: 26px; font-weight: 600; letter-spacing: -.03em; margin-top: 6px; font-variant-numeric: tabular-nums; }
  .cx-bloco .hint { margin-top: 2px; }
  .cx-pags { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
  .cx-pag { border: 1px solid var(--border); border-radius: 12px; padding: 12px; background: var(--bg); }
  .cx-pag.zero { opacity: .5; }
  .cx-pag p { font-size: 12.5px; color: var(--muted); }
  .cx-pag strong { display: block; font-size: 17px; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .cx-pag small { font-size: 12px; color: var(--muted); }
  .cx-rodape { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 14px; }

  .rc-fundo { position: fixed; inset: 0; z-index: 360; background: rgba(10,10,10,.55); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); display: grid; place-items: center; padding: 20px; overflow-y: auto; }
  .rc-fundo[hidden] { display: none; }
  .rc-caixa { width: 100%; max-width: 380px; animation: rc-sobe .35s cubic-bezier(.2,.8,.2,1); }
  .rc-papel {
    background: #fff; color: #000; border-radius: 18px 18px 6px 6px; padding: 28px 24px 22px; position: relative;
    box-shadow: 0 30px 70px -30px rgba(0,0,0,.7);
    -webkit-mask: radial-gradient(circle 7px at 50% 100%, transparent 98%, #000) bottom / 18px 100% repeat-x;
            mask: radial-gradient(circle 7px at 50% 100%, transparent 98%, #000) bottom / 18px 100% repeat-x;
    padding-bottom: 34px;
  }
  .rc-marca { text-align: center; }
  .rc-marca svg { width: 46px; height: auto; color: #000; display: block; margin: 0 auto 8px; }
  .rc-loja { font-family: var(--font-brand); font-size: 15px; letter-spacing: .08em; }
  .rc-sub { font-size: 12px; color: #71717a; margin-top: 4px; }
  .rc-check { width: 46px; height: 46px; border-radius: 50%; background: #16a34a; color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 700; margin: 16px auto 6px; animation: rc-pop .5s ease .15s backwards; }
  .rc-valor { text-align: center; font-size: 30px; font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .rc-linha-pont { border-top: 2px dashed #e4e4e7; margin: 16px 0; }
  .rc-item { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; padding: 4px 0; }
  .rc-item span:first-child { color: #3f3f46; }
  .rc-item b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rc-item.total { font-size: 16px; padding-top: 8px; }
  .rc-aviso { text-align: center; font-size: 11px; color: #a1a1aa; margin-top: 14px; }
  .rc-obrigado { text-align: center; font-size: 13px; margin-top: 12px; }
  .rc-acoes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
  .rc-acoes .btn { width: 100%; }
  .rc-acoes .rc-zap { grid-column: 1 / -1; text-decoration: none; }
  .rc-acoes .btn-ghost { background: #fff; }
  @keyframes rc-sobe { from { opacity: 0; transform: translateY(24px) scale(.98); } }
  @keyframes rc-pop { from { transform: scale(.3); opacity: 0; } }
  @media (max-width: 900px) { .cx-pags { grid-template-columns: repeat(3, 1fr); } }
  @media (max-width: 640px) {
    .cx-principal { grid-template-columns: 1fr 1fr; }
    .cx-principal .cx-bloco.escuro { grid-column: 1 / -1; }
    .cx-pags { grid-template-columns: 1fr 1fr; }
    .cx-dia strong { min-width: 120px; }
  }
  @media (prefers-reduced-motion: reduce) { .rc-caixa, .rc-check { animation: none; } }
  @media print {
    body > *:not(.rc-fundo) { display: none !important; }
    .rc-fundo { position: static; background: none; padding: 0; -webkit-backdrop-filter: none; backdrop-filter: none; }
    .rc-papel { box-shadow: none; -webkit-mask: none; mask: none; }
    .rc-acoes { display: none !important; }
  }
`;
document.head.appendChild(estilo34);

// ---------- Caixa do dia ----------
const cxCard = document.createElement("article");
cxCard.className = "card";
cxCard.id = "cardCaixa";
cxCard.style.marginBottom = "16px";
cxCard.innerHTML = `
  <div class="cx-topo">
    <h2>Caixa do dia</h2>
    <div class="cx-dia">
      <button class="seta" type="button" id="cxAntes" aria-label="Dia anterior">‹</button>
      <strong id="cxData">Hoje</strong>
      <button class="seta" type="button" id="cxDepois" aria-label="Próximo dia">›</button>
    </div>
  </div>
  <div class="cx-principal">
    <div class="cx-bloco escuro"><p class="label">Total vendido</p><p class="cx-num" id="cxTotal">R$ 0,00</p><p class="hint" id="cxQtd">0 vendas</p></div>
    <div class="cx-bloco"><p class="label">Descontos</p><p class="cx-num" id="cxDesc">R$ 0,00</p><p class="hint">concedidos</p></div>
    <div class="cx-bloco"><p class="label">Cancelamentos</p><p class="cx-num" id="cxCanc">0</p><p class="hint" id="cxCancValor">R$ 0,00</p></div>
  </div>
  <div class="cx-pags" id="cxPags"></div>
  <div class="cx-rodape">
    <p class="item-sub" id="cxDinheiro"></p>
    <a class="btn btn-ghost btn-small" id="cxResumo" href="#" target="_blank" rel="noopener" style="text-decoration:none;">Enviar fechamento no WhatsApp</a>
  </div>
`;
const vdCardPrincipal = document.querySelector("#view-vendas > article.card.wide") || document.querySelector("#view-vendas .card");
vdCardPrincipal.before(cxCard);

let cxDia = new Date(); cxDia.setHours(0, 0, 0, 0);
let cxTimer = null;

function cxMesmoDia(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

function cxRotulo(d) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const ontem = new Date(hoje.getTime() - 86400000);
  if (cxMesmoDia(d, hoje)) return "Hoje";
  if (cxMesmoDia(d, ontem)) return "Ontem";
  return d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "");
}

async function carregarCaixa() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;

    const fim = new Date(cxDia.getTime() + 86400000);
    const r = await cliente.from("sales").select("total, discount, payment_method, status")
      .gte("created_at", cxDia.toISOString()).lt("created_at", fim.toISOString());
    if (r.error) throw r.error;
    const todas = r.data || [];
    const validas = todas.filter(function (v) { return v.status !== "cancelled"; });
    const canceladas = todas.filter(function (v) { return v.status === "cancelled"; });
    const total = validas.reduce(function (s, v) { return s + Number(v.total); }, 0);
    const desc = validas.reduce(function (s, v) { return s + Number(v.discount || 0); }, 0);

    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    document.getElementById("cxData").textContent = cxRotulo(cxDia);
    document.getElementById("cxDepois").disabled = cxMesmoDia(cxDia, hoje);
    const elTotal = document.getElementById("cxTotal");
    if (typeof contarAte === "function") contarAte(elTotal, total, true); else elTotal.textContent = moeda(total);
    document.getElementById("cxQtd").textContent = validas.length === 1 ? "1 venda" : validas.length + " vendas";
    document.getElementById("cxDesc").textContent = moeda(desc);
    document.getElementById("cxCanc").textContent = String(canceladas.length);
    document.getElementById("cxCancValor").textContent = moeda(canceladas.reduce(function (s, v) { return s + Number(v.total); }, 0));

    const porPag = {};
    validas.forEach(function (v) {
      const p = porPag[v.payment_method] || (porPag[v.payment_method] = { valor: 0, qtd: 0 });
      p.valor += Number(v.total);
      p.qtd += 1;
    });
    const area = document.getElementById("cxPags");
    area.innerHTML = "";
    ["pix", "dinheiro", "cartao_credito", "cartao_debito", "outro"].forEach(function (k) {
      const p = porPag[k] || { valor: 0, qtd: 0 };
      const bloco = document.createElement("div");
      bloco.className = "cx-pag" + (p.qtd ? "" : " zero");
      const nome = document.createElement("p");
      nome.textContent = nomesPagamento[k];
      const valor = document.createElement("strong");
      valor.textContent = moeda(p.valor);
      const qtd = document.createElement("small");
      qtd.textContent = p.qtd === 1 ? "1 venda" : p.qtd + " vendas";
      bloco.appendChild(nome);
      bloco.appendChild(valor);
      bloco.appendChild(qtd);
      area.appendChild(bloco);
    });

    const dinheiro = porPag.dinheiro ? porPag.dinheiro.valor : 0;
    document.getElementById("cxDinheiro").textContent = dinheiro > 0
      ? "✦ Confira na gaveta: " + moeda(dinheiro) + " em dinheiro."
      : "Nenhuma venda em dinheiro neste dia.";

    const loja = document.querySelector(".sidebar-foot").textContent.trim();
    const linhas = [
      "*Fechamento de caixa · " + loja + "*",
      cxDia.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }),
      "",
      "Total vendido: *" + moeda(total) + "* (" + validas.length + " vendas)"
    ];
    ["pix", "dinheiro", "cartao_credito", "cartao_debito", "outro"].forEach(function (k) {
      if (porPag[k]) linhas.push("• " + nomesPagamento[k] + ": " + moeda(porPag[k].valor));
    });
    if (desc > 0) linhas.push("Descontos: " + moeda(desc));
    if (canceladas.length) linhas.push("Cancelamentos: " + canceladas.length);
    linhas.push("", "Enviado pela ARYA ✦");
    document.getElementById("cxResumo").href = "https://wa.me/?text=" + encodeURIComponent(linhas.join("\n"));
  } catch (e) {
    console.error("Caixa do dia:", e);
  }
}

function agendarCaixa() {
  clearTimeout(cxTimer);
  cxTimer = setTimeout(carregarCaixa, 250);
}

document.getElementById("cxAntes").addEventListener("click", function () {
  cxDia = new Date(cxDia.getTime() - 86400000);
  agendarCaixa();
});
document.getElementById("cxDepois").addEventListener("click", function () {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  if (cxMesmoDia(cxDia, hoje)) return;
  cxDia = new Date(cxDia.getTime() + 86400000);
  agendarCaixa();
});

// Toda vez que as vendas recarregam (nova venda, cancelamento), o caixa também atualiza
const carregarVendasOriginal = carregarVendas;
carregarVendas = async function () {
  await carregarVendasOriginal();
  agendarCaixa();
};
document.querySelectorAll('[data-view="vendas"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    cxDia = new Date(); cxDia.setHours(0, 0, 0, 0);
    agendarCaixa();
  });
});

// ---------- Recibo ----------
const rcFundo = document.createElement("div");
rcFundo.className = "rc-fundo";
rcFundo.hidden = true;
rcFundo.setAttribute("role", "dialog");
rcFundo.setAttribute("aria-modal", "true");
rcFundo.setAttribute("aria-label", "Recibo da venda");
document.body.appendChild(rcFundo);

function fecharRecibo() { rcFundo.hidden = true; rcFundo.innerHTML = ""; }
rcFundo.addEventListener("click", function (e) { if (e.target === rcFundo) fecharRecibo(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !rcFundo.hidden) fecharRecibo(); });

function rcLinha(pai, esquerda, direita, classe) {
  const l = document.createElement("div");
  l.className = "rc-item" + (classe ? " " + classe : "");
  const a = document.createElement("span");
  a.textContent = esquerda;
  const b = document.createElement("b");
  b.textContent = direita;
  l.appendChild(a);
  l.appendChild(b);
  pai.appendChild(l);
}

async function abrirRecibo(v) {
  const loja = document.querySelector(".sidebar-foot").textContent.trim();
  const itens = vdItensPorVenda[v.id] || [];
  const quando = new Date(v.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const nomeCliente = v.customer_id && vdBuscarCliente(v.customer_id) ? vdBuscarCliente(v.customer_id).name : "";

  rcFundo.innerHTML = "";
  const caixa = document.createElement("div");
  caixa.className = "rc-caixa";
  const papel = document.createElement("div");
  papel.className = "rc-papel";

  const marca = document.createElement("div");
  marca.className = "rc-marca";
  marca.innerHTML = ARYA_SIMBOLO;
  const nomeLoja = document.createElement("p");
  nomeLoja.className = "rc-loja";
  nomeLoja.textContent = loja;
  const sub = document.createElement("p");
  sub.className = "rc-sub";
  sub.textContent = "Comprovante de compra · " + quando;
  marca.appendChild(nomeLoja);
  marca.appendChild(sub);
  papel.appendChild(marca);

  const check = document.createElement("div");
  check.className = "rc-check";
  check.textContent = "✓";
  papel.appendChild(check);
  const valor = document.createElement("p");
  valor.className = "rc-valor";
  valor.textContent = moeda(v.total);
  papel.appendChild(valor);

  papel.appendChild(Object.assign(document.createElement("div"), { className: "rc-linha-pont" }));
  itens.forEach(function (i) {
    rcLinha(papel, i.quantity + "× " + i.product_name, moeda(i.total));
  });
  papel.appendChild(Object.assign(document.createElement("div"), { className: "rc-linha-pont" }));
  rcLinha(papel, "Subtotal", moeda(v.subtotal));
  if (Number(v.discount) > 0) rcLinha(papel, "Desconto", "− " + moeda(v.discount));
  rcLinha(papel, "Total", moeda(v.total), "total");
  rcLinha(papel, "Pagamento", nomesPagamento[v.payment_method] || v.payment_method);
  if (nomeCliente) rcLinha(papel, "Cliente", nomeCliente);

  const obrigado = document.createElement("p");
  obrigado.className = "rc-obrigado";
  obrigado.textContent = "Obrigado pela preferência! ✦";
  papel.appendChild(obrigado);
  const aviso = document.createElement("p");
  aviso.className = "rc-aviso";
  aviso.textContent = "Este comprovante não é documento fiscal.";
  papel.appendChild(aviso);
  caixa.appendChild(papel);

  // Texto para o WhatsApp
  const texto = ["*" + loja + "*", "Comprovante de compra · " + quando, ""];
  itens.forEach(function (i) { texto.push("• " + i.quantity + "x " + i.product_name + " — " + moeda(i.total)); });
  texto.push("");
  if (Number(v.discount) > 0) {
    texto.push("Subtotal: " + moeda(v.subtotal));
    texto.push("Desconto: " + moeda(v.discount));
  }
  texto.push("*Total: " + moeda(v.total) + "*");
  texto.push("Pagamento: " + (nomesPagamento[v.payment_method] || v.payment_method));
  texto.push("", "Obrigado pela preferência! ✦", "_Este comprovante não é documento fiscal._");

  let telefone = "";
  if (v.customer_id) {
    try {
      const cliente = await iniciarSupabase();
      const r = await cliente.from("customers").select("phone").eq("id", v.customer_id).maybeSingle();
      if (!r.error && r.data) telefone = String(r.data.phone || "").replace(/\D/g, "");
    } catch (e) { console.error(e); }
  }
  if (telefone.length === 10 || telefone.length === 11) telefone = "55" + telefone;
  const link = "https://wa.me/" + (telefone.length >= 12 ? telefone : "") + "?text=" + encodeURIComponent(texto.join("\n"));

  const acoes = document.createElement("div");
  acoes.className = "rc-acoes";
  const zap = document.createElement("a");
  zap.className = "btn rc-zap";
  zap.href = link;
  zap.target = "_blank";
  zap.rel = "noopener";
  zap.textContent = telefone.length >= 12 ? "Enviar para " + (nomeCliente.split(" ")[0] || "o cliente") + " no WhatsApp" : "Enviar no WhatsApp";
  acoes.appendChild(zap);
  acoes.appendChild(criarBotao("Imprimir", "btn btn-ghost", function () { window.print(); }));
  acoes.appendChild(criarBotao("Fechar", "btn btn-ghost", fecharRecibo));
  caixa.appendChild(acoes);

  rcFundo.appendChild(caixa);
  rcFundo.hidden = false;
}

// Esta versão de desenharVendas substitui a anterior: cada venda ganha o botão Recibo.
function desenharVendas() {
  if (vdVendas.length === 0) {
    vdMensagem(listaVendasEl, "Nenhuma venda registrada ainda.");
    return;
  }

  listaVendasEl.innerHTML = "";
  vdVendas.forEach(function (v) {
    const cancelada = v.status === "cancelled";
    const linha = document.createElement("div");
    linha.className = "list-item";
    if (cancelada) linha.style.opacity = "0.55";

    const info = document.createElement("div");
    const titulo = document.createElement("p");
    titulo.className = "item-title";
    titulo.textContent = moeda(v.total) + (cancelada ? " · Cancelada" : "");
    if (cancelada) titulo.style.textDecoration = "line-through";

    const sub = document.createElement("p");
    sub.className = "item-sub";
    const data = new Date(v.created_at).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    const c = v.customer_id ? vdBuscarCliente(v.customer_id) : null;
    sub.textContent = data + " · " + (c ? c.name : "Sem cliente") + " · " +
      (nomesPagamento[v.payment_method] || v.payment_method);

    const itens = document.createElement("p");
    itens.className = "item-sub";
    const lista = vdItensPorVenda[v.id] || [];
    itens.textContent = lista.length
      ? lista.map(function (i) { return i.quantity + "× " + i.product_name; }).join(", ")
      : "Sem itens";

    info.appendChild(titulo);
    info.appendChild(sub);
    info.appendChild(itens);

    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    if (!cancelada) {
      if (vdConfirmandoCancelId === v.id) {
        const pergunta = document.createElement("span");
        pergunta.className = "item-sub";
        pergunta.textContent = "Cancelar? O estoque volta.";
        acoes.appendChild(pergunta);
        acoes.appendChild(criarBotao("Sim, cancelar", "btn btn-danger btn-small", function () { vdCancelar(v.id); }));
        acoes.appendChild(criarBotao("Voltar", "btn btn-ghost btn-small", function () {
          vdConfirmandoCancelId = null;
          desenharVendas();
        }));
      } else {
        acoes.appendChild(criarBotao("Recibo", "btn btn-small", function () { abrirRecibo(v); }));
        acoes.appendChild(criarBotao("Cancelar venda", "btn btn-ghost btn-small", function () {
          vdConfirmandoCancelId = v.id;
          desenharVendas();
        }));
      }
    }

    linha.appendChild(info);
    linha.appendChild(acoes);
    listaVendasEl.appendChild(linha);
  });
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      clearTimeout(cxTimer);
      fecharRecibo();h
    }
  });
});
// FIM DA PARTE 34
// ===== PARTE 35: Pulso · Nota de saúde da loja e Pergunte ao Pulso =====
const estilo35 = document.createElement("style");
estilo35.textContent = `
  .sd-card { background: #000; color: #fff; border-radius: var(--radius); padding: 28px; margin-bottom: 16px;
    display: grid; grid-template-columns: 300px 1fr; gap: 32px; align-items: center;
    background: radial-gradient(500px 260px at 15% 0%, rgba(255,255,255,.10), transparent 70%), #000; }
  .sd-medidor { text-align: center; }
  .sd-arco { position: relative; max-width: 280px; margin: 0 auto; }
  .sd-medidor svg { width: 100%; max-width: 280px; display: block; margin: 0 auto; }
  .sd-medidor path { fill: none; stroke-width: 18; stroke-linecap: round; }
  .sd-trilho { stroke: #27272a; }
  .sd-cheio { stroke: #fff; stroke-dasharray: 314.16; stroke-dashoffset: 314.16; transition: stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1), stroke .4s ease; }
  .sd-nota { position: absolute; left: 0; right: 0; bottom: 0; }
  .sd-nota span { display: block; margin-top: 2px; }
  .sd-nota strong { display: block; font-size: 54px; font-weight: 600; letter-spacing: -.04em; line-height: 1; font-variant-numeric: tabular-nums; }
  .sd-nota span { color: #a1a1aa; font-size: 13px; }
  .sd-rotulo { margin-top: 14px; font-family: var(--font-brand); font-size: 14px; letter-spacing: .06em; }
  .sd-pilares { display: grid; gap: 6px; }
  .sd-pilar { width: 100%; text-align: left; color: #fff; padding: 10px 12px; border-radius: 12px; transition: background .2s ease; }
  .sd-pilar:hover, .sd-pilar.aberto { background: rgba(255,255,255,.07); }
  .sd-pilar-topo { display: flex; justify-content: space-between; gap: 10px; font-size: 14px; font-weight: 500; }
  .sd-pilar-topo b { font-variant-numeric: tabular-nums; color: #a1a1aa; font-weight: 500; }
  .sd-barra { height: 6px; border-radius: 999px; background: #27272a; margin-top: 8px; overflow: hidden; }
  .sd-barra i { display: block; height: 100%; width: 0; border-radius: 999px; background: #fff; transition: width 1.1s cubic-bezier(.2,.8,.2,1); }
  .sd-dica { display: none; font-size: 13px; color: #d4d4d8; margin-top: 8px; line-height: 1.45; }
  .sd-pilar.aberto .sd-dica { display: block; }

  .pp-card { margin-bottom: 16px; }
  .pp-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  .pp-chip { padding: 9px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 14px; font-weight: 500; transition: background .15s ease, border-color .15s ease; }
  .pp-chip:hover { border-color: var(--border-strong); }
  .pp-chip.ativo { background: #000; color: #fff; border-color: #000; }
  .pp-conversa { display: grid; gap: 10px; margin-top: 16px; }
  .pp-bolha { max-width: 640px; padding: 13px 16px; border-radius: 18px; font-size: 14.5px; line-height: 1.5; animation: pp-entra .35s ease backwards; }
  .pp-bolha.voce { justify-self: end; background: #000; color: #fff; border-bottom-right-radius: 6px; }
  .pp-bolha.pulso { justify-self: start; background: var(--surface-2); border-bottom-left-radius: 6px; }
  .pp-bolha.pulso b { font-weight: 600; }
  .pp-bolha ul { margin: 8px 0 0 18px; }
  .pp-digitando { display: inline-flex; gap: 4px; padding: 14px 16px; background: var(--surface-2); border-radius: 18px; justify-self: start; }
  .pp-digitando i { width: 6px; height: 6px; border-radius: 50%; background: var(--muted); animation: pp-pula 1s infinite; }
  .pp-digitando i:nth-child(2) { animation-delay: .15s; } .pp-digitando i:nth-child(3) { animation-delay: .3s; }
  @keyframes pp-entra { from { opacity: 0; transform: translateY(8px); } }
  @keyframes pp-pula { 50% { transform: translateY(-4px); } }
  @media (max-width: 860px) { .sd-card { grid-template-columns: 1fr; gap: 18px; } }
  @media (prefers-reduced-motion: reduce) {
    .sd-cheio, .sd-barra i { transition: none; }
    .pp-bolha, .pp-digitando i { animation: none; }
  }
`;
document.head.appendChild(estilo35);

const sdCard = document.createElement("section");
sdCard.className = "sd-card";
sdCard.innerHTML = `
  <div class="sd-medidor">
    <div class="sd-arco">
      <svg viewBox="0 0 240 130" aria-hidden="true">
        <path class="sd-trilho" d="M20 120 A100 100 0 0 1 220 120" />
        <path class="sd-cheio" id="sdArco" d="M20 120 A100 100 0 0 1 220 120" />
      </svg>
      <div class="sd-nota"><strong id="sdNota">—</strong><span>de 100</span></div>
    </div>
    <p class="sd-rotulo" id="sdRotulo">Saúde da empresa</p>
  </div>
  <div>
    <p class="item-sub" style="color:#a1a1aa; margin-bottom:10px;">A nota soma 5 pilares, cada um de 0 a 20. Toque num pilar para ver como melhorar.</p>
    <div class="sd-pilares" id="sdPilares"></div>
  </div>
`;
const ppCardPulso = document.createElement("article");
ppCardPulso.className = "card pp-card";
ppCardPulso.innerHTML = `
  <div class="card-head" style="margin-bottom:10px;"><h2>✦ Pergunte ao Pulso</h2><span class="item-sub">Respostas com os números da sua empresa</span></div>
  <div class="pp-chips" id="ppChips"></div>
  <div class="pp-conversa" id="ppConversa"></div>
`;
const puListaEl = document.getElementById("puLista");
puListaEl.before(sdCard);
puListaEl.before(ppCardPulso);

let pu35Dados = null;
const PU35_DIA = 86400000;

async function pu35Itens(cliente, ids) {
  let todos = [];
  for (let i = 0; i < ids.length; i += 150) {
    const r = await cliente.from("sale_items").select("sale_id, product_name, quantity, total, unit_cost").in("sale_id", ids.slice(i, i + 150));
    if (r.error) throw r.error;
    todos = todos.concat(r.data || []);
  }
  return todos;
}

async function pu35Carregar() {
  const cliente = await iniciarSupabase();
  const desde = new Date(Date.now() - 90 * PU35_DIA);
  const r = await Promise.all([
    cliente.from("sales").select("id, total, status, created_at, customer_id").gte("created_at", desde.toISOString()),
    cliente.from("products").select("name, stock_quantity, min_stock, sale_price, cost_price"),
    cliente.from("customers").select("id, name"),
    cliente.from("quotes").select("status, total, updated_at")
  ]);
  r.forEach(function (x) { if (x.error) throw x.error; });
  const vendas = (r[0].data || []).filter(function (v) { return v.status !== "cancelled"; });
  const itens = vendas.length ? await pu35Itens(cliente, vendas.map(function (v) { return v.id; })) : [];
  const porVenda = {};
  vendas.forEach(function (v) { porVenda[v.id] = v; });
  itens.forEach(function (i) { i.data = porVenda[i.sale_id] ? new Date(porVenda[i.sale_id].created_at) : null; });
  const nomes = {};
  (r[2].data || []).forEach(function (c) { nomes[c.id] = c.name; });
  return { vendas: vendas, itens: itens, produtos: r[1].data || [], nomes: nomes, orcamentos: r[3].data || [] };
}

function pu35Entre(lista, ini, fim) {
  return lista.filter(function (v) { const d = new Date(v.created_at); return d >= ini && d < fim; });
}
function pu35Soma(lista) { return lista.reduce(function (s, v) { return s + Number(v.total); }, 0); }
function pu35Limitar(x, a, b) { return Math.max(a, Math.min(b, x)); }

function pu35Pilares(d) {
  const agora = new Date();
  const ult30 = pu35Entre(d.vendas, new Date(agora - 30 * PU35_DIA), agora);
  const ant30 = pu35Entre(d.vendas, new Date(agora - 60 * PU35_DIA), new Date(agora - 30 * PU35_DIA));
  const fat30 = pu35Soma(ult30), fatAnt = pu35Soma(ant30);

  // 1) Vendas
  let pVendas, dVendas;
  if (fat30 <= 0) { pVendas = 0; dVendas = "Nenhuma venda nos últimos 30 dias. Registre as vendas da empresa para o Pulso começar a enxergar."; }
  else if (fatAnt <= 0) { pVendas = 16; dVendas = "Você faturou " + moeda(fat30) + " em 30 dias. Ainda não há o mês anterior para comparar."; }
  else {
    const pct = (fat30 - fatAnt) / fatAnt * 100;
    pVendas = Math.round(2 + (pu35Limitar(pct, -50, 30) + 50) / 80 * 18);
    dVendas = (pct >= 0 ? "As vendas subiram " : "As vendas caíram ") + Math.abs(Math.round(pct)) + "% em relação aos 30 dias anteriores." +
      (pct < 0 ? " Que tal uma campanha para clientes que sumiram, no Cresce?" : " Continue assim!");
  }

  // 2) Estoque
  const comControle = d.produtos;
  const baixos = comControle.filter(function (p) { return p.stock_quantity <= 0 || (p.min_stock > 0 && p.stock_quantity <= p.min_stock); });
  let pEstoque, dEstoque;
  if (!comControle.length) { pEstoque = 0; dEstoque = "Cadastre os seus produtos para a ARYA controlar o estoque."; }
  else {
    pEstoque = Math.round(20 * (1 - baixos.length / comControle.length));
    dEstoque = baixos.length
      ? baixos.length + " de " + comControle.length + " produto(s) estão zerados ou no limite. Peça reposição antes de perder vendas."
      : "Nenhum produto zerado ou no limite. Estoque em dia!";
  }

  // 3) Margem
  const itens30 = d.itens.filter(function (i) { return i.data && i.data >= new Date(agora - 30 * PU35_DIA); });
  let receita = itens30.reduce(function (s, i) { return s + Number(i.total); }, 0);
  let custo = itens30.reduce(function (s, i) { return s + Number(i.unit_cost || 0) * i.quantity; }, 0);
  let base = "nas vendas dos últimos 30 dias";
  if (receita <= 0) {
    const ps = d.produtos.filter(function (p) { return Number(p.sale_price) > 0; });
    receita = ps.reduce(function (s, p) { return s + Number(p.sale_price); }, 0);
    custo = ps.reduce(function (s, p) { return s + Number(p.cost_price); }, 0);
    base = "nos preços cadastrados";
  }
  let pMargem, dMargem;
  if (receita <= 0) { pMargem = 0; dMargem = "Cadastre preço de custo e de venda para a ARYA calcular a sua margem."; }
  else {
    const m = (receita - custo) / receita;
    pMargem = Math.round(pu35Limitar(m / 0.5, 0, 1) * 20);
    dMargem = "Sua margem média é de " + Math.round(m * 100) + "% " + base + "." +
      (m < 0.3 ? " Revise preços ou negocie um custo melhor com o fornecedor." : " Boa margem!");
  }

  // 4) Clientes
  let pClientes, dClientes;
  if (!ult30.length) { pClientes = 0; dClientes = "Sem vendas nos últimos 30 dias para avaliar os clientes."; }
  else {
    const ident = ult30.filter(function (v) { return v.customer_id; }).length / ult30.length;
    const compras = {};
    d.vendas.forEach(function (v) { if (v.customer_id) compras[v.customer_id] = (compras[v.customer_id] || 0) + 1; });
    const ids = Object.keys(compras);
    const recompra = ids.length ? ids.filter(function (id) { return compras[id] >= 2; }).length / ids.length : 0;
    pClientes = Math.round(10 * ident + 10 * Math.min(1, recompra / 0.4));
    dClientes = Math.round(ident * 100) + "% das vendas têm o cliente identificado e " + Math.round(recompra * 100) +
      "% dos clientes voltaram a comprar em 90 dias." + (ident < 0.7 ? " Escolha o cliente na venda: é assim que a ARYA lembra dele depois." : "");
  }

  // 5) Orçamentos
  const conv = d.orcamentos.filter(function (o) { return o.status === "converted"; }).length;
  const rec = d.orcamentos.filter(function (o) { return o.status === "rejected"; }).length;
  const aceitosParados = d.orcamentos.filter(function (o) { return o.status === "accepted"; }).length;
  let pOrc, dOrc;
  if (conv + rec >= 3) {
    const taxa = conv / (conv + rec);
    pOrc = Math.round(20 * taxa);
    dOrc = Math.round(taxa * 100) + "% dos orçamentos finalizados viraram venda.";
  } else {
    pOrc = 12;
    dOrc = "Ainda há poucos orçamentos para avaliar. Mande orçamentos pelo WhatsApp direto da ARYA.";
  }
  if (aceitosParados) {
    pOrc = Math.max(0, pOrc - 3 * aceitosParados);
    dOrc += " " + aceitosParados + " orçamento(s) aceito(s) ainda não viraram venda.";
  }

  return [
    { nome: "Vendas", nota: pVendas, dica: dVendas },
    { nome: "Estoque", nota: pEstoque, dica: dEstoque },
    { nome: "Margem", nota: pMargem, dica: dMargem },
    { nome: "Clientes", nota: pClientes, dica: dClientes },
    { nome: "Orçamentos", nota: pOrc, dica: dOrc }
  ];
}

function pu35Desenhar(pilares) {
  const nota = pilares.reduce(function (s, p) { return s + p.nota; }, 0);
  const arco = document.getElementById("sdArco");
  arco.style.strokeDashoffset = "314.16";
  arco.style.stroke = nota < 40 ? "#f87171" : nota < 70 ? "#fbbf24" : "#ffffff";
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { arco.style.strokeDashoffset = String(314.16 * (1 - nota / 100)); });
  });
  const el = document.getElementById("sdNota");
  if (typeof contarAte === "function") contarAte(el, nota, false); else el.textContent = String(nota);
  document.getElementById("sdRotulo").textContent =
    nota >= 90 ? "✦ Excelente" : nota >= 70 ? "Saudável" : nota >= 40 ? "No caminho" : "Precisa de atenção";

  const area = document.getElementById("sdPilares");
  area.innerHTML = "";
  pilares.forEach(function (p) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sd-pilar";
    const topo = document.createElement("div");
    topo.className = "sd-pilar-topo";
    const n = document.createElement("span");
    n.textContent = p.nome;
    const v = document.createElement("b");
    v.textContent = p.nota + " / 20";
    topo.appendChild(n);
    topo.appendChild(v);
    const barra = document.createElement("div");
    barra.className = "sd-barra";
    const cheio = document.createElement("i");
    barra.appendChild(cheio);
    const dica = document.createElement("p");
    dica.className = "sd-dica";
    dica.textContent = p.dica;
    b.appendChild(topo);
    b.appendChild(barra);
    b.appendChild(dica);
    b.addEventListener("click", function () { b.classList.toggle("aberto"); });
    area.appendChild(b);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { cheio.style.width = (p.nota / 20 * 100) + "%"; });
    });
  });
}

// ---------- Pergunte ao Pulso ----------
const PU35_PERGUNTAS = [
  ["lucro", "Quanto lucrei este mês?"],
  ["repor", "O que devo repor?"],
  ["clientes", "Quem são meus melhores clientes?"],
  ["produto", "Qual meu produto mais vendido?"],
  ["dia", "Qual é o meu melhor dia?"],
  ["semana", "Como foi esta semana?"]
];

function pu35Responder(chave, d) {
  const agora = new Date();
  if (chave === "lucro") {
    const ini = new Date(agora.getFullYear(), agora.getMonth(), 1);
    const doMes = pu35Entre(d.vendas, ini, new Date(agora.getTime() + 1000));
    const fat = pu35Soma(doMes);
    const ids = {};
    doMes.forEach(function (v) { ids[v.id] = true; });
    const custo = d.itens.filter(function (i) { return ids[i.sale_id]; })
      .reduce(function (s, i) { return s + Number(i.unit_cost || 0) * i.quantity; }, 0);
    if (fat <= 0) return "Ainda não há vendas registradas neste mês.";
    const lucro = fat - custo;
    return "Neste mês você faturou <b>" + moeda(fat) + "</b> em " + doMes.length + " venda(s). Descontando o custo dos produtos, o lucro bruto foi de <b>" +
      moeda(lucro) + "</b>, uma margem de " + Math.round(lucro / fat * 100) + "%. <br><small>O lucro bruto não desconta aluguel, salários e taxas.</small>";
  }
  if (chave === "repor") {
    const baixos = d.produtos.filter(function (p) { return p.stock_quantity <= 0 || (p.min_stock > 0 && p.stock_quantity <= p.min_stock); })
      .sort(function (a, b) { return a.stock_quantity - b.stock_quantity; });
    if (!baixos.length) return "✦ Nenhum produto está zerado ou no limite agora. Seu estoque está em dia!";
    return "Estes produtos precisam de reposição:<ul>" + baixos.slice(0, 6).map(function (p) {
      return "<li><b>" + pu35Esc(p.name) + "</b>: " + (p.stock_quantity <= 0 ? "zerado" : p.stock_quantity + " em estoque, mínimo " + p.min_stock) + "</li>";
    }).join("") + "</ul>";
  }
  if (chave === "clientes") {
    const tot = {};
    d.vendas.forEach(function (v) { if (v.customer_id) tot[v.customer_id] = (tot[v.customer_id] || 0) + Number(v.total); });
    const top = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }).slice(0, 3);
    if (!top.length) return "Ainda não há vendas com cliente escolhido. Na próxima venda, selecione o cliente para a ARYA aprender quem compra mais.";
    return "Seus clientes que mais compraram nos últimos 90 dias:<ul>" + top.map(function (id, i) {
      return "<li>" + (i + 1) + ". <b>" + pu35Esc(d.nomes[id] || "Cliente") + "</b>: " + moeda(tot[id]) + "</li>";
    }).join("") + "</ul>Que tal um mimo para eles no ARYA Cresce?";
  }
  if (chave === "produto") {
    const lim = new Date(agora - 30 * PU35_DIA);
    const qtd = {};
    d.itens.forEach(function (i) { if (i.data && i.data >= lim) qtd[i.product_name] = (qtd[i.product_name] || 0) + i.quantity; });
    const top = Object.keys(qtd).sort(function (a, b) { return qtd[b] - qtd[a]; }).slice(0, 3);
    if (!top.length) return "Ainda não há vendas nos últimos 30 dias.";
    return "Nos últimos 30 dias, o mais vendido foi <b>" + pu35Esc(top[0]) + "</b>, com " + qtd[top[0]] + " unidade(s)." +
      (top.length > 1 ? "<ul>" + top.slice(1).map(function (n, i) { return "<li>" + (i + 2) + ". " + pu35Esc(n) + ": " + qtd[n] + " un.</li>"; }).join("") + "</ul>" : "");
  }
  if (chave === "dia") {
    if (d.vendas.length < 5) return "Preciso de pelo menos 5 vendas nos últimos 90 dias para descobrir o seu melhor dia. Hoje há " + d.vendas.length + ".";
    const nomes = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
    const soma = [0, 0, 0, 0, 0, 0, 0];
    d.vendas.forEach(function (v) { soma[new Date(v.created_at).getDay()] += Number(v.total); });
    const melhor = soma.indexOf(Math.max.apply(null, soma));
    const total = soma.reduce(function (a, b) { return a + b; }, 0);
    return "Seu melhor dia é <b>" + nomes[melhor] + "</b>: " + moeda(soma[melhor]) + " nos últimos 90 dias, " +
      Math.round(soma[melhor] / total * 100) + "% do faturamento. Programe posts e promoções para a véspera.";
  }
  if (chave === "semana") {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const ini = new Date(hoje.getTime() - 6 * PU35_DIA);
    const esta = pu35Entre(d.vendas, ini, new Date(agora.getTime() + 1000));
    const antes = pu35Entre(d.vendas, new Date(ini.getTime() - 7 * PU35_DIA), ini);
    const a = pu35Soma(esta), b = pu35Soma(antes);
    let txt = "Nos últimos 7 dias você vendeu <b>" + moeda(a) + "</b> em " + esta.length + " venda(s).";
    if (b > 0) {
      const pct = Math.round((a - b) / b * 100);
      txt += " Isso é " + Math.abs(pct) + "% " + (pct >= 0 ? "a mais" : "a menos") + " que nos 7 dias anteriores (" + moeda(b) + ").";
    } else {
      txt += " Não houve vendas nos 7 dias anteriores para comparar.";
    }
    return txt;
  }
  return "";
}

function pu35Esc(t) {
  return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}

function pu35Perguntar(chave, texto, botao) {
  document.querySelectorAll(".pp-chip").forEach(function (c) { c.classList.toggle("ativo", c === botao); });
  const conversa = document.getElementById("ppConversa");
  conversa.innerHTML = "";
  const voce = document.createElement("div");
  voce.className = "pp-bolha voce";
  voce.textContent = texto;
  conversa.appendChild(voce);
  const digitando = document.createElement("div");
  digitando.className = "pp-digitando";
  digitando.innerHTML = "<i></i><i></i><i></i>";
  conversa.appendChild(digitando);

  const pronto = pu35Dados ? Promise.resolve(pu35Dados) : pu35Carregar().then(function (d) { pu35Dados = d; return d; });
  Promise.all([pronto, new Promise(function (r) { setTimeout(r, 700); })]).then(function (res) {
    digitando.remove();
    const resp = document.createElement("div");
    resp.className = "pp-bolha pulso";
    resp.innerHTML = pu35Responder(chave, res[0]);
    conversa.appendChild(resp);
  }).catch(function (e) {
    console.error(e);
    digitando.remove();
    const resp = document.createElement("div");
    resp.className = "pp-bolha pulso";
    resp.textContent = "Não consegui buscar os dados agora. Tente de novo em instantes.";
    conversa.appendChild(resp);
  });
}

PU35_PERGUNTAS.forEach(function (p) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "pp-chip";
  chip.textContent = p[1];
  chip.addEventListener("click", function () { pu35Perguntar(p[0], p[1], chip); });
  document.getElementById("ppChips").appendChild(chip);
});

async function carregarSaude() {
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return;
    pu35Dados = await pu35Carregar();
    pu35Desenhar(pu35Pilares(pu35Dados));
  } catch (e) {
    console.error("Saúde da empresa:", e);
  }
}

document.querySelectorAll('[data-view="intelligence"]').forEach(function (botao) {
  botao.addEventListener("click", function () {
    document.getElementById("ppConversa").innerHTML = "";
    document.querySelectorAll(".pp-chip").forEach(function (c) { c.classList.remove("ativo"); });
    carregarSaude();
  });
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      pu35Dados = null;
      document.getElementById("ppConversa").innerHTML = "";
      document.getElementById("sdPilares").innerHTML = "";
      document.getElementById("sdNota").textContent = "—";
    }
  });
});
// FIM DA PARTE 35
// ===== PARTE 36: Caixa rápido (vender em poucos toques + código de barras) =====
const estilo36 = document.createElement("style");
estilo36.textContent = `
  .cr-abrir { gap: 6px; }
  .cr-fundo { position: fixed; inset: 0; z-index: 150; background: var(--bg); display: flex; flex-direction: column;
    animation: cr-entra .3s cubic-bezier(.2,.8,.2,1); }
  .cr-fundo[hidden] { display: none; }
  @keyframes cr-entra { from { opacity: 0; transform: translateY(14px); } }
  .cr-topo { display: flex; align-items: center; gap: 14px; padding: 14px 20px; padding-top: max(14px, env(safe-area-inset-top));
    background: #000; color: #fff; }
  .cr-marca { font-family: var(--font-brand); font-size: 14px; letter-spacing: .06em; display: flex; align-items: center; gap: 8px; }
  .cr-marca i { font-style: normal; display: inline-block; animation: cr-gira 6s linear infinite; }
  @keyframes cr-gira { to { transform: rotate(360deg); } }
  .cr-hoje { margin-left: auto; font-size: 13px; color: #a1a1aa; font-variant-numeric: tabular-nums; }
  .cr-hoje b { color: #fff; font-weight: 600; }
  .cr-fechar { width: 38px; height: 38px; border-radius: 50%; background: rgba(255,255,255,.1); color: #fff; font-size: 16px; flex: none; }
  .cr-fechar:hover { background: rgba(255,255,255,.2); }

  .cr-corpo { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 380px; }
  .cr-produtos { min-height: 0; overflow-y: auto; padding: 18px 20px 30px; }
  .cr-busca { display: flex; gap: 8px; position: sticky; top: 0; z-index: 2; background: var(--bg); padding-bottom: 12px; }
  .cr-busca input { flex: 1; min-width: 0; height: 50px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface);
    padding: 0 16px; font: inherit; font-size: 16px; }
  .cr-busca input:focus { outline: none; border-color: #000; box-shadow: 0 0 0 4px rgba(10,10,10,.08); }
  .cr-cam { height: 50px; padding: 0 16px; border-radius: 14px; background: #000; color: #fff; font-weight: 500; white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; }
  .cr-aviso { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; background: var(--surface-2);
    font-size: 14px; margin-bottom: 12px; animation: cr-entra .25s ease; }
  .cr-aviso[hidden] { display: none; }
  .cr-aviso.forte { background: #000; color: #fff; }
  .cr-aviso button { padding: 7px 12px; border-radius: 999px; border: 1px solid currentColor; font-size: 13px; font-weight: 500; }
  .cr-secao { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; color: var(--muted); margin: 6px 2px 10px; }
  .cr-grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
  .cr-tile { position: relative; text-align: left; display: flex; flex-direction: column; justify-content: flex-start; align-items: stretch; padding: 0; font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; overflow: hidden;
    transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease; }
  .cr-tile:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); }
  .cr-tile:active { transform: scale(.97); }
  .cr-tile.pulou { animation: cr-pulo .4s ease; }
  @keyframes cr-pulo { 40% { transform: scale(.94); } 70% { transform: scale(1.03); } }
  .cr-tile[disabled] { opacity: .45; }
  .cr-foto { aspect-ratio: 1 / 1; background: var(--surface-2); display: grid; place-items: center; overflow: hidden; }
  .cr-foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cr-foto span { font-family: var(--font-brand); font-size: 22px; color: var(--muted); }
  .cr-info { padding: 10px 12px 12px; flex: 1; }
  .cr-nome { font-size: 14px; font-weight: 500; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 36px; }
  .cr-preco { font-size: 15px; font-weight: 600; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .cr-est { font-size: 12px; color: var(--muted); }
  .cr-qtd { position: absolute; top: 8px; right: 8px; min-width: 28px; height: 28px; padding: 0 8px; border-radius: 999px; background: #000; color: #fff;
    font-size: 13px; font-weight: 600; display: grid; place-items: center; box-shadow: 0 4px 12px rgba(0,0,0,.25); }
  .cr-selo { position: absolute; top: 8px; left: 8px; padding: 4px 9px; border-radius: 999px; background: rgba(255,255,255,.92); font-size: 11px; font-weight: 600; }
  .cr-vazio { padding: 40px 10px; text-align: center; color: var(--muted); }

  .cr-carrinho { min-height: 0; border-left: 1px solid var(--border); background: var(--surface); display: flex; flex-direction: column; position: relative; }
  .cr-barra { display: none; }
  .cr-painel { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 18px 18px 18px; padding-bottom: max(18px, env(safe-area-inset-bottom)); }
  .cr-painel-topo { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .cr-painel-topo h3 { font-size: 16px; }
  .cr-link { font-size: 13px; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; }
  .cr-itens { flex: 1; min-height: 80px; overflow-y: auto; margin: 0 -6px; }
  .cr-item { display: flex; align-items: center; gap: 10px; padding: 10px 6px; border-bottom: 1px solid var(--border); animation: cr-entra .25s ease; }
  .cr-item-info { flex: 1; min-width: 0; }
  .cr-item-nome { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cr-item-sub { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .cr-passo { display: flex; align-items: center; border: 1px solid var(--border); border-radius: 999px; }
  .cr-passo button { width: 34px; height: 34px; font-size: 17px; border-radius: 50%; }
  .cr-passo span { min-width: 22px; text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; }
  .cr-carrinho-vazio { padding: 34px 10px; text-align: center; color: var(--muted); font-size: 14px; display: grid; gap: 12px; justify-items: center; }
  .cr-carrinho-vazio .estrela { font-size: 26px; color: var(--text); }
  .cr-campos { display: grid; gap: 10px; padding-top: 12px; }
  .cr-campos select, .cr-linha input { height: 44px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); padding: 0 12px; font: inherit; font-size: 15px; width: 100%; }
  .cr-pags { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .cr-pag { height: 40px; border-radius: 10px; border: 1px solid var(--border); font-size: 13px; font-weight: 500; }
  .cr-pag.ativo { background: #000; color: #fff; border-color: #000; }
  .cr-linha { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--muted); }
  .cr-linha input { width: 130px; margin-left: auto; text-align: right; }
  .cr-total { display: flex; justify-content: space-between; align-items: baseline; padding: 14px 2px 10px; }
  .cr-total span { color: var(--muted); font-size: 14px; }
  .cr-total strong { font-size: 30px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .cr-erro { color: var(--danger); font-size: 13px; min-height: 0; }
  .cr-erro:empty { display: none; }
  .cr-cobrar { height: 58px; border-radius: 16px; background: #000; color: #fff; font-size: 17px; font-weight: 600; margin-top: 6px; transition: transform .15s ease, opacity .2s ease; }
  .cr-cobrar:active { transform: scale(.98); }
  .cr-cobrar[disabled] { opacity: .35; }

  .cr-ok { position: absolute; inset: 0; background: #000; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px; padding: 24px; text-align: center; z-index: 3; animation: cr-entra .3s ease; }
  .cr-ok[hidden] { display: none; }
  .cr-ok-check { width: 84px; height: 84px; border-radius: 50%; border: 2px solid #fff; display: grid; place-items: center; font-size: 38px;
    animation: cr-check .5s cubic-bezier(.2,1.4,.4,1); }
  @keyframes cr-check { from { transform: scale(.3); opacity: 0; } }
  .cr-ok h3 { font-family: var(--font-brand); font-size: 15px; letter-spacing: .06em; margin-top: 8px; }
  .cr-ok strong { font-size: 40px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .cr-ok p { color: #a1a1aa; font-size: 14px; }
  .cr-ok-acoes { display: grid; gap: 8px; width: 100%; max-width: 280px; margin-top: 16px; }
  .cr-ok-acoes button { height: 50px; border-radius: 14px; font-weight: 600; font-size: 15px; }
  .cr-ok-acoes .claro { background: #fff; color: #000; }
  .cr-ok-acoes .escuro { border: 1px solid rgba(255,255,255,.3); color: #fff; }

  .cr-folha-fundo { position: fixed; inset: 0; z-index: 170; background: rgba(10,10,10,.5); display: flex; align-items: flex-end; justify-content: center; }
  .cr-folha-fundo[hidden] { display: none; }
  .cr-folha { width: 100%; max-width: 520px; background: var(--surface); border-radius: 22px 22px 0 0; padding: 20px; padding-bottom: max(20px, env(safe-area-inset-bottom));
    animation: cr-sobe .3s cubic-bezier(.2,.8,.2,1); }
  @keyframes cr-sobe { from { transform: translateY(100%); } }
  .cr-folha h3 { font-size: 17px; }
  .cr-folha .item-sub { margin: 2px 0 14px; }
  .cr-vars { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
  .cr-vars button { padding: 12px 10px; border-radius: 12px; border: 1px solid var(--border); text-align: center; font-weight: 500; font-size: 14px; }
  .cr-vars button small { display: block; color: var(--muted); font-weight: 400; font-size: 12px; margin-top: 2px; }
  .cr-vars button:hover { border-color: #000; }
  .cr-vars button[disabled] { opacity: .4; text-decoration: line-through; }

  .cr-cam-fundo { position: fixed; inset: 0; z-index: 180; background: #000; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; color: #fff; padding: 20px; }
  .cr-cam-fundo[hidden] { display: none; }
  .cr-cam-video { position: relative; width: 100%; max-width: 520px; aspect-ratio: 4 / 3; border-radius: 22px; overflow: hidden; background: #111; }
  .cr-cam-video video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cr-mira { position: absolute; left: 10%; right: 10%; top: 32%; bottom: 32%; border: 2px solid #fff; border-radius: 14px; box-shadow: 0 0 0 999px rgba(0,0,0,.35); }
  .cr-mira::after { content: ""; position: absolute; left: 6%; right: 6%; top: 50%; height: 2px; background: #fff; opacity: .8; animation: cr-laser 1.6s ease-in-out infinite; }
  @keyframes cr-laser { 50% { transform: translateY(-26px); } }
  .cr-cam-fundo p { color: #d4d4d8; font-size: 14px; text-align: center; max-width: 420px; }
  .cr-cam-fundo button { height: 48px; padding: 0 26px; border-radius: 999px; background: #fff; color: #000; font-weight: 600; }

  @media (max-width: 860px) {
    .cr-corpo { grid-template-columns: 1fr; }
    .cr-produtos { padding: 14px 14px 110px; }
    .cr-grade { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
    .cr-cam span { display: none; }
    .cr-carrinho { position: fixed; left: 0; right: 0; bottom: 0; border-left: 0; background: transparent; z-index: 4; pointer-events: none; }
    .cr-barra { pointer-events: auto; display: flex; align-items: center; gap: 10px; margin: 0 12px 12px; margin-bottom: max(12px, env(safe-area-inset-bottom));
      height: 60px; padding: 0 20px; border-radius: 18px; background: #000; color: #fff; font-size: 15px; box-shadow: 0 12px 30px rgba(0,0,0,.3); }
    .cr-barra b { margin-left: auto; font-size: 17px; font-variant-numeric: tabular-nums; }
    .cr-barra.pulou { animation: cr-pulo .4s ease; }
    .cr-painel { display: none; }
    .cr-carrinho.aberto { top: 0; background: rgba(10,10,10,.5); pointer-events: auto; display: flex; flex-direction: column; justify-content: flex-end; }
    .cr-carrinho.aberto .cr-barra { display: none; }
    .cr-carrinho.aberto .cr-painel { display: flex; background: var(--surface); border-radius: 22px 22px 0 0; max-height: 92%; animation: cr-sobe .3s cubic-bezier(.2,.8,.2,1); }
    .cr-ok { position: fixed; z-index: 175; pointer-events: auto; }
    .cr-hoje { display: none; }
    .cr-fechar { margin-left: auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    .cr-fundo, .cr-tile.pulou, .cr-barra.pulou, .cr-ok, .cr-ok-check, .cr-item, .cr-folha, .cr-mira::after, .cr-marca i { animation: none; }
  }
`;
document.head.appendChild(estilo36);

const crFundo = document.createElement("div");
crFundo.className = "cr-fundo";
crFundo.hidden = true;
crFundo.innerHTML = `
  <header class="cr-topo">
    <div class="cr-marca"><i>✦</i> CAIXA RÁPIDO</div>
    <div class="cr-hoje" id="crHoje"></div>
    <button class="cr-fechar" id="crFechar" type="button" aria-label="Fechar caixa rápido">✕</button>
  </header>
  <div class="cr-corpo">
    <section class="cr-produtos">
      <div class="cr-busca">
        <input id="crBusca" type="search" placeholder="Buscar produto ou bipar o código" autocomplete="off" enterkeyhint="go" />
        <button class="cr-cam" id="crCamera" type="button" aria-label="Ler código de barras com a câmera">▥ <span>Ler código</span></button>
      </div>
      <div class="cr-aviso" id="crAviso" hidden></div>
      <p class="cr-secao" id="crSecao">Mais vendidos primeiro</p>
      <div class="cr-grade" id="crGrade"></div>
    </section>
    <aside class="cr-carrinho" id="crCarrinho">
      <button class="cr-barra" id="crBarra" type="button"><span id="crBarraQtd">Carrinho vazio</span><b id="crBarraTotal">R$ 0,00</b></button>
      <div class="cr-painel">
        <div class="cr-painel-topo"><h3>Venda atual</h3><button class="cr-link" id="crLimpar" type="button">Limpar</button></div>
        <div class="cr-itens" id="crItens"></div>
        <div class="cr-campos">
          <select id="crCliente" aria-label="Cliente"><option value="">Sem cliente</option></select>
          <div class="cr-pags" id="crPags"></div>
          <label class="cr-linha">Desconto (R$)<input id="crDesconto" inputmode="decimal" placeholder="0,00" /></label>
        </div>
        <div class="cr-total"><span>Total</span><strong id="crTotal">R$ 0,00</strong></div>
        <p class="cr-erro" id="crErro"></p>
        <button class="cr-cobrar" id="crCobrar" type="button" disabled>Cobrar</button>
      </div>
      <div class="cr-ok" id="crOk" hidden>
        <div class="cr-ok-check">✓</div>
        <h3>VENDA REGISTRADA</h3>
        <strong id="crOkValor">R$ 0,00</strong>
        <p id="crOkSub"></p>
        <div class="cr-ok-acoes">
          <button class="claro" id="crOkNova" type="button">Próxima venda</button>
          <button class="escuro" id="crOkRecibo" type="button">Ver recibo</button>
        </div>
      </div>
    </aside>
  </div>
  <div class="cr-folha-fundo" id="crVarFundo" hidden>
    <div class="cr-folha" role="dialog" aria-modal="true" aria-labelledby="crVarTitulo">
      <h3 id="crVarTitulo">Escolha a variação</h3>
      <p class="item-sub" id="crVarSub"></p>
      <div class="cr-vars" id="crVars"></div>
      <button class="btn btn-ghost" id="crVarCancelar" type="button" style="width:100%; margin-top:14px;">Cancelar</button>
    </div>
  </div>
  <div class="cr-cam-fundo" id="crCamFundo" hidden>
    <div class="cr-cam-video"><video id="crVideo" playsinline muted autoplay></video><div class="cr-mira"></div></div>
    <p id="crCamTexto">Aponte a câmera para o código de barras da etiqueta.</p>
    <button id="crCamFechar" type="button">Fechar câmera</button>
  </div>
`;
document.body.appendChild(crFundo);

const crBotaoAbrir = document.createElement("button");
crBotaoAbrir.type = "button";
crBotaoAbrir.className = "btn btn-ghost cr-abrir";
crBotaoAbrir.textContent = "✦ Caixa rápido";
document.getElementById("btnNovaVenda").before(crBotaoAbrir);
crBotaoAbrir.parentElement.style.gap = "8px";

let crProdutos = [];
let crClientes = [];
let crCarrinhoItens = [];   // { product_id, variant_id, quantity }
let crPagamento = "pix";
let crTemCodigo = true;     // a coluna "barcode" já existe no banco?
let crVinculando = null;    // código esperando para ser ligado a um produto
let crUltimaVenda = null;
let crUltimoId = null;
let crHojeTotal = 0, crHojeQtd = 0;
let crCamControle = null;
let crCamLendo = false;

const crEl = function (id) { return document.getElementById(id); };

function crIniciais(nome) {
  return String(nome || "?").trim().split(/\s+/).slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase();
}
function crProduto(id) { return crProdutos.find(function (p) { return p.id === id; }); }
function crTemVariacoes(p) { return variacoesDe(p.id).length > 0; }
function crEstoqueDe(pid, vid) {
  if (vid) { const v = buscarVariacao(pid, vid); return v ? Number(v.stock_quantity) : 0; }
  const p = crProduto(pid);
  if (!p) return 0;
  if (crTemVariacoes(p)) return variacoesDe(p.id).reduce(function (s, v) { return s + Number(v.stock_quantity); }, 0);
  return Number(p.stock_quantity);
}
function crNoCarrinho(pid, vid) {
  return crCarrinhoItens.filter(function (x) { return x.product_id === pid && (vid === undefined || mesmoItem(x, pid, vid)); })
    .reduce(function (s, x) { return s + x.quantity; }, 0);
}

async function crCarregar() {
  const cliente = await iniciarSupabase();
  let prod = await cliente.from("products").select("id, name, sale_price, stock_quantity, image_url, barcode").order("name", { ascending: true });
  if (prod.error) {
    crTemCodigo = false;
    prod = await cliente.from("products").select("id, name, sale_price, stock_quantity, image_url").order("name", { ascending: true });
  } else {
    crTemCodigo = true;
  }
  if (prod.error) throw prod.error;

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const desde = new Date(Date.now() - 30 * 86400000);
  const r = await Promise.all([
    cliente.from("customers").select("id, name").order("name", { ascending: true }),
    cliente.from("sales").select("id, total, status, created_at").gte("created_at", desde.toISOString()),
    carregarGrade()
  ]);
  if (r[0].error) throw r[0].error;
  if (r[1].error) throw r[1].error;

  const vendas = (r[1].data || []).filter(function (v) { return v.status !== "cancelled"; });
  const deHoje = vendas.filter(function (v) { return new Date(v.created_at) >= hoje; });
  crHojeQtd = deHoje.length;
  crHojeTotal = deHoje.reduce(function (s, v) { return s + Number(v.total); }, 0);

  // Ranking dos mais vendidos (30 dias)
  const contagem = {};
  const ids = vendas.map(function (v) { return v.id; });
  for (let i = 0; i < ids.length; i += 150) {
    const it = await cliente.from("sale_items").select("product_name, quantity").in("sale_id", ids.slice(i, i + 150));
    if (it.error) break;
    (it.data || []).forEach(function (x) { contagem[x.product_name] = (contagem[x.product_name] || 0) + Number(x.quantity); });
  }
  crProdutos = (prod.data || []).map(function (p) { p.vendidos = contagem[p.name] || 0; return p; });
  crProdutos.sort(function (a, b) { return b.vendidos - a.vendidos || a.name.localeCompare(b.name, "pt-BR"); });
  crClientes = r[0].data || [];

  const sel = crEl("crCliente");
  const atual = sel.value;
  sel.innerHTML = '<option value="">Sem cliente</option>';
  crClientes.forEach(function (c) {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    sel.appendChild(o);
  });
  sel.value = atual;
  crAtualizarHoje();
}

function crAtualizarHoje() {
  crEl("crHoje").innerHTML = "Hoje: <b>" + moeda(crHojeTotal) + "</b> · " + crHojeQtd + " venda" + (crHojeQtd === 1 ? "" : "s");
}

function crFiltrados() {
  const termo = crEl("crBusca").value.trim().toLowerCase();
  if (!termo) return crProdutos;
  return crProdutos.filter(function (p) {
    if (p.name.toLowerCase().includes(termo)) return true;
    if (p.barcode && String(p.barcode).toLowerCase() === termo) return true;
    return variacoesDe(p.id).some(function (v) { return v.sku && String(v.sku).toLowerCase() === termo; });
  });
}

function crDesenharGrade() {
  const grade = crEl("crGrade");
  const lista = crFiltrados();
  const termo = crEl("crBusca").value.trim();
  crEl("crSecao").textContent = crVinculando ? "Toque no produto que tem este código"
    : termo ? lista.length + " resultado(s)" : "Mais vendidos primeiro";
  grade.innerHTML = "";
  if (!crProdutos.length) {
    grade.innerHTML = '<p class="cr-vazio">Nenhum produto cadastrado ainda. Cadastre em Produtos para vender aqui.</p>';
    return;
  }
  if (!lista.length) {
    grade.innerHTML = '<p class="cr-vazio">Nenhum produto encontrado.</p>';
    return;
  }
  lista.forEach(function (p, i) {
    const est = crEstoqueDe(p.id);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cr-tile";
    b.dataset.id = p.id;
    b.disabled = !crVinculando && est <= 0;

    const foto = document.createElement("div");
    foto.className = "cr-foto";
    if (p.image_url) {
      const img = document.createElement("img");
      img.src = p.image_url;
      img.alt = "";
      img.loading = "lazy";
      foto.appendChild(img);
    } else {
      const s = document.createElement("span");
      s.textContent = crIniciais(p.name);
      foto.appendChild(s);
    }
    const info = document.createElement("div");
    info.className = "cr-info";
    const nome = document.createElement("p");
    nome.className = "cr-nome";
    nome.textContent = p.name;
    const preco = document.createElement("p");
    preco.className = "cr-preco";
    preco.textContent = moeda(p.sale_price);
    const e = document.createElement("p");
    e.className = "cr-est";
    e.textContent = crVinculando ? "Vincular código" : est <= 0 ? "Esgotado" : est + " em estoque" + (crTemVariacoes(p) ? " · " + variacoesDe(p.id).length + " variações" : "");
    info.appendChild(nome);
    info.appendChild(preco);
    info.appendChild(e);
    b.appendChild(foto);
    b.appendChild(info);

    if (!termo && !crVinculando && i < 3 && p.vendidos > 0) {
      const selo = document.createElement("span");
      selo.className = "cr-selo";
      selo.textContent = "✦ Top " + (i + 1);
      b.appendChild(selo);
    }
    const q = crNoCarrinho(p.id);
    if (q > 0) {
      const qe = document.createElement("span");
      qe.className = "cr-qtd";
      qe.textContent = q;
      b.appendChild(qe);
    }
    b.addEventListener("click", function () { crTocarProduto(p, b); });
    grade.appendChild(b);
  });
}

function crTocarProduto(p, tile) {
  if (crVinculando) { crVincular(p); return; }
  if (crTemVariacoes(p)) { crAbrirVariacoes(p); return; }
  crAdicionar(p.id, null, tile);
}

function crAdicionar(pid, vid, tile) {
  const p = crProduto(pid);
  if (!p) return;
  crEl("crOk").hidden = true;
  const est = crEstoqueDe(pid, vid);
  const jaTem = crNoCarrinho(pid, vid || null);
  if (jaTem + 1 > est) {
    crMostrarAviso("Só há " + est + " em estoque de " + nomeComVariacao(p.name, vid ? rotuloVariacao(buscarVariacao(pid, vid)) : "") + ".");
    return;
  }
  const item = crCarrinhoItens.find(function (x) { return mesmoItem(x, pid, vid); });
  if (item) item.quantity += 1;
  else crCarrinhoItens.push({ product_id: pid, variant_id: vid || null, quantity: 1 });
  if (navigator.vibrate) { try { navigator.vibrate(25); } catch (e) {} }
  crDesenharCarrinho();
  crDesenharGrade();
  const novo = tile ? crEl("crGrade").querySelector('[data-id="' + pid + '"]') : null;
  if (novo) { novo.classList.add("pulou"); }
  const barra = crEl("crBarra");
  barra.classList.remove("pulou"); void barra.offsetWidth; barra.classList.add("pulou");
}

function crMudarQtd(item, delta) {
  if (delta > 0 && crNoCarrinho(item.product_id, item.variant_id) + 1 > crEstoqueDe(item.product_id, item.variant_id)) {
    crMostrarAviso("Não há mais unidades em estoque deste item.");
    return;
  }
  item.quantity += delta;
  if (item.quantity <= 0) crCarrinhoItens = crCarrinhoItens.filter(function (x) { return x !== item; });
  crDesenharCarrinho();
  crDesenharGrade();
}

function crSubtotal() {
  return crCarrinhoItens.reduce(function (s, x) {
    const p = crProduto(x.product_id);
    return s + (p ? Number(p.sale_price) * x.quantity : 0);
  }, 0);
}
function crDesconto() {
  const t = crEl("crDesconto").value.trim();
  if (!t) return 0;
  return lerNumero(t);
}

function crDesenharCarrinho() {
  const area = crEl("crItens");
  area.innerHTML = "";
  if (!crCarrinhoItens.length) {
    const vazio = document.createElement("div");
    vazio.className = "cr-carrinho-vazio";
    vazio.innerHTML = '<span class="estrela">✦</span><span>Toque num produto ou bipe o código para começar.</span>';
    if (crUltimaVenda) {
      vazio.appendChild(criarBotao("↻ Repetir última venda", "btn btn-ghost btn-small", crRepetir));
    }
    area.appendChild(vazio);
  }
  crCarrinhoItens.forEach(function (x) {
    const p = crProduto(x.product_id);
    if (!p) return;
    const v = x.variant_id ? buscarVariacao(x.product_id, x.variant_id) : null;
    const linha = document.createElement("div");
    linha.className = "cr-item";
    const info = document.createElement("div");
    info.className = "cr-item-info";
    const n = document.createElement("p");
    n.className = "cr-item-nome";
    n.textContent = nomeComVariacao(p.name, v ? rotuloVariacao(v) : "");
    const s = document.createElement("p");
    s.className = "cr-item-sub";
    s.textContent = moeda(p.sale_price) + " · " + moeda(Number(p.sale_price) * x.quantity);
    info.appendChild(n);
    info.appendChild(s);
    const passo = document.createElement("div");
    passo.className = "cr-passo";
    const menos = criarBotao(x.quantity === 1 ? "×" : "−", "", function () { crMudarQtd(x, -1); });
    menos.setAttribute("aria-label", "Diminuir");
    const q = document.createElement("span");
    q.textContent = x.quantity;
    const mais = criarBotao("+", "", function () { crMudarQtd(x, 1); });
    mais.setAttribute("aria-label", "Aumentar");
    passo.appendChild(menos);
    passo.appendChild(q);
    passo.appendChild(mais);
    linha.appendChild(info);
    linha.appendChild(passo);
    area.appendChild(linha);
  });
  crAtualizarTotal();
}

function crAtualizarTotal() {
  const sub = crSubtotal();
  const d = crDesconto();
  const total = Math.max(0, sub - (Number.isNaN(d) ? 0 : d));
  const qtd = crCarrinhoItens.reduce(function (s, x) { return s + x.quantity; }, 0);
  crEl("crTotal").textContent = moeda(total);
  crEl("crBarraTotal").textContent = moeda(total);
  crEl("crBarraQtd").textContent = qtd ? qtd + " ite" + (qtd === 1 ? "m" : "ns") + " · ver venda" : "Carrinho vazio";
  const cobrar = crEl("crCobrar");
  cobrar.disabled = !qtd;
  cobrar.textContent = qtd ? "Cobrar " + moeda(total) + " · " + nomesPagamento[crPagamento] : "Cobrar";
  crEl("crErro").textContent = "";
}

function crDesenharPagamentos() {
  const area = crEl("crPags");
  area.innerHTML = "";
  [["pix", "Pix"], ["dinheiro", "Dinheiro"], ["cartao_credito", "Crédito"], ["cartao_debito", "Débito"], ["outro", "Outro"]].forEach(function (par) {
    const b = criarBotao(par[1], "cr-pag" + (par[0] === crPagamento ? " ativo" : ""), function () {
      crPagamento = par[0];
      crDesenharPagamentos();
      crAtualizarTotal();
    });
    area.appendChild(b);
  });
}

function crMostrarAviso(texto, botoes, forte) {
  const a = crEl("crAviso");
  a.innerHTML = "";
  a.className = "cr-aviso" + (forte ? " forte" : "");
  const t = document.createElement("span");
  t.textContent = texto;
  a.appendChild(t);
  (botoes || []).forEach(function (b) { a.appendChild(criarBotao(b[0], "", b[1])); });
  a.hidden = false;
  clearTimeout(crMostrarAviso.timer);
  if (!botoes) crMostrarAviso.timer = setTimeout(function () { a.hidden = true; }, 3500);
}
function crEsconderAviso() { crEl("crAviso").hidden = true; }

// ---------- Variações (tamanho / cor) ----------
function crAbrirVariacoes(p) {
  crEl("crVarTitulo").textContent = p.name;
  crEl("crVarSub").textContent = "Escolha o tamanho / cor · " + moeda(p.sale_price);
  const area = crEl("crVars");
  area.innerHTML = "";
  variacoesDe(p.id).forEach(function (v) {
    const livre = Number(v.stock_quantity) - crNoCarrinho(p.id, v.id);
    const b = document.createElement("button");
    b.type = "button";
    b.disabled = livre <= 0;
    b.textContent = rotuloVariacao(v) || "Padrão";
    const s = document.createElement("small");
    s.textContent = livre <= 0 ? "esgotado" : livre + (livre === 1 ? " disponível" : " disponíveis");
    b.appendChild(s);
    b.addEventListener("click", function () {
      crEl("crVarFundo").hidden = true;
      crAdicionar(p.id, v.id, true);
    });
    area.appendChild(b);
  });
  crEl("crVarFundo").hidden = false;
}
crEl("crVarCancelar").addEventListener("click", function () { crEl("crVarFundo").hidden = true; });
crEl("crVarFundo").addEventListener("click", function (e) { if (e.target === crEl("crVarFundo")) crEl("crVarFundo").hidden = true; });

// ---------- Código de barras ----------
function crBuscarCodigo(codigo) {
  const c = String(codigo || "").trim();
  if (!c) return;
  const baixo = c.toLowerCase();
  for (const p of crProdutos) {
    const v = variacoesDe(p.id).find(function (x) { return x.sku && String(x.sku).toLowerCase() === baixo; });
    if (v) { crLimparBusca(); crAdicionar(p.id, v.id, true); return; }
  }
  const p = crProdutos.find(function (x) { return x.barcode && String(x.barcode).toLowerCase() === baixo; });
  if (p) { crLimparBusca(); crTocarProduto(p, true); return; }

  const lista = crFiltrados();
  if (lista.length === 1) { crLimparBusca(); crTocarProduto(lista[0], true); return; }
  if (lista.length > 1) return;

  // Código desconhecido: oferece vincular a um produto
  crLimparBusca();
  crMostrarAviso("O código " + c + " ainda não está cadastrado.", [
    ["Vincular a um produto", function () { crComecarVinculo(c); }],
    ["Ignorar", crEsconderAviso]
  ], true);
}

function crComecarVinculo(c) {
  if (!crTemCodigo) {
    crMostrarAviso("Para vincular códigos, rode primeiro o comando SQL da Parte 36 no Supabase.", [["Ok", crEsconderAviso]]);
    return;
  }
  crVinculando = c;
  crMostrarAviso("Toque no produto que tem o código " + c + ".", [["Cancelar", function () { crVinculando = null; crEsconderAviso(); crDesenharGrade(); }]], true);
  crDesenharGrade();
}

async function crVincular(p) {
  const codigo = crVinculando;
  crVinculando = null;
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.from("products").update({ barcode: codigo }).eq("id", p.id);
    if (r.error) throw r.error;
    crProdutos.forEach(function (x) { if (x.barcode === codigo) x.barcode = null; });
    p.barcode = codigo;
    crMostrarAviso("✦ Pronto! O código ficou ligado a " + p.name + ". Da próxima vez é só bipar.");
    crDesenharGrade();
    crTocarProduto(p, true);
  } catch (e) {
    console.error(e);
    crMostrarAviso("Não consegui salvar o código: " + (e.message || e), [["Ok", crEsconderAviso]]);
    crDesenharGrade();
  }
}

function crLimparBusca() {
  crEl("crBusca").value = "";
  crDesenharGrade();
}

crEl("crBusca").addEventListener("input", function () {
  if (!crVinculando) crEsconderAviso();
  crDesenharGrade();
});
crEl("crBusca").addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    crBuscarCodigo(crEl("crBusca").value);
  }
});

async function crAbrirCamera() {
  crEl("crCamTexto").textContent = "Abrindo a câmera...";
  crEl("crCamFundo").hidden = false;
  crCamLendo = false;
  try {
    const m = await import("https://esm.sh/@zxing/browser@0.1.5");
    const leitor = new m.BrowserMultiFormatReader();
    crEl("crCamTexto").textContent = "Aponte a câmera para o código de barras da etiqueta.";
    crCamControle = await leitor.decodeFromConstraints(
      { video: { facingMode: "environment" } },
      crEl("crVideo"),
      function (resultado) {
        if (!resultado || crCamLendo) return;
        crCamLendo = true;
        if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
        crFecharCamera();
        crBuscarCodigo(resultado.getText());
      }
    );
  } catch (e) {
    console.error("Câmera:", e);
    crEl("crCamTexto").textContent = "Não consegui abrir a câmera. Confira se o navegador tem permissão para usar a câmera e tente de novo.";
  }
}
function crFecharCamera() {
  if (crCamControle) { try { crCamControle.stop(); } catch (e) {} crCamControle = null; }
  const v = crEl("crVideo");
  if (v.srcObject) { v.srcObject.getTracks().forEach(function (t) { t.stop(); }); v.srcObject = null; }
  crEl("crCamFundo").hidden = true;
}
crEl("crCamera").addEventListener("click", crAbrirCamera);
crEl("crCamFechar").addEventListener("click", crFecharCamera);

// ---------- Cobrar ----------
async function crCobrar() {
  const erro = crEl("crErro");
  erro.textContent = "";
  if (!crCarrinhoItens.length) return;
  const desconto = crDesconto();
  if (Number.isNaN(desconto)) { erro.textContent = "Desconto inválido. Use números, como 10,00."; return; }
  const sub = crSubtotal();
  if (desconto > sub) { erro.textContent = "O desconto não pode ser maior que o valor da venda."; return; }

  const botao = crEl("crCobrar");
  botao.disabled = true;
  botao.textContent = "Registrando...";
  const itens = crCarrinhoItens.map(function (x) { return { product_id: x.product_id, variant_id: x.variant_id, quantity: x.quantity }; });
  const pagamento = crPagamento;
  const total = sub - desconto;
  try {
    const cliente = await iniciarSupabase();
    const resp = await cliente.rpc("create_sale", {
      p_items: itens.map(function (x) {
        const item = { product_id: x.product_id, quantity: x.quantity };
        if (x.variant_id) item.variant_id = x.variant_id;
        return item;
      }),
      p_payment_method: pagamento,
      p_customer_id: crEl("crCliente").value || null,
      p_discount: desconto,
      p_notes: null
    });
    if (resp.error) throw resp.error;
    const d = resp.data;
    crUltimoId = typeof d === "string" || typeof d === "number" ? d : d && (d.id || d.sale_id) ? (d.id || d.sale_id) : null;
    crUltimaVenda = itens;

    // Baixa o estoque na tela na hora (o banco já baixou de verdade)
    itens.forEach(function (x) {
      if (x.variant_id) { const v = buscarVariacao(x.product_id, x.variant_id); if (v) v.stock_quantity -= x.quantity; }
      else { const p = crProduto(x.product_id); if (p) p.stock_quantity -= x.quantity; }
      const p = crProduto(x.product_id);
      if (p) p.vendidos += x.quantity;
    });
    crHojeTotal += total;
    crHojeQtd += 1;
    crAtualizarHoje();

    crEl("crOkValor").textContent = moeda(total);
    crEl("crOkSub").textContent = nomesPagamento[pagamento] + " · " + itens.reduce(function (s, x) { return s + x.quantity; }, 0) + " item(ns)";
    crEl("crCarrinho").classList.remove("aberto");
    crEl("crOk").hidden = false;
    crCarrinhoItens = [];
    crEl("crDesconto").value = "";
    crEl("crCliente").value = "";
    crDesenharCarrinho();
    crDesenharGrade();
    if (typeof carregarVendas === "function") carregarVendas();
  } catch (e) {
    console.error(e);
    erro.textContent = e && e.message ? e.message : String(e);
  } finally {
    crAtualizarTotal();
  }
}
crEl("crCobrar").addEventListener("click", crCobrar);

function crRepetir() {
  if (!crUltimaVenda) return;
  crCarrinhoItens = [];
  let faltou = false;
  crUltimaVenda.forEach(function (x) {
    const livre = crEstoqueDe(x.product_id, x.variant_id);
    const q = Math.min(x.quantity, livre);
    if (q < x.quantity) faltou = true;
    if (q > 0 && crProduto(x.product_id)) crCarrinhoItens.push({ product_id: x.product_id, variant_id: x.variant_id, quantity: q });
  });
  if (faltou) crMostrarAviso("Alguns itens da última venda não têm estoque suficiente e ficaram de fora.");
  crDesenharCarrinho();
  crDesenharGrade();
}

crEl("crOkNova").addEventListener("click", function () {
  crEl("crOk").hidden = true;
  if (window.matchMedia("(pointer: fine)").matches) crEl("crBusca").focus();
});
crEl("crOkRecibo").addEventListener("click", async function () {
  const b = crEl("crOkRecibo");
  b.textContent = "Abrindo...";
  try {
    if (typeof carregarVendas === "function") await carregarVendas();
    const v = (crUltimoId && vdVendas.find(function (x) { return String(x.id) === String(crUltimoId); })) || vdVendas[0];
    if (v && typeof abrirRecibo === "function") abrirRecibo(v);
  } finally {
    b.textContent = "Ver recibo";
  }
});

crEl("crLimpar").addEventListener("click", function () {
  crCarrinhoItens = [];
  crDesenharCarrinho();
  crDesenharGrade();
});
crEl("crDesconto").addEventListener("input", crAtualizarTotal);
crEl("crBarra").addEventListener("click", function () { crEl("crCarrinho").classList.add("aberto"); });
crEl("crCarrinho").addEventListener("click", function (e) {
  if (e.target === crEl("crCarrinho")) crEl("crCarrinho").classList.remove("aberto");
});

// ---------- Abrir e fechar ----------
async function abrirCaixaRapido() {
  crFundo.hidden = false;
  document.body.style.overflow = "hidden";
  crEl("crOk").hidden = true;
  crEsconderAviso();
  crEl("crGrade").innerHTML = '<p class="cr-vazio">Carregando produtos...</p>';
  crDesenharPagamentos();
  crDesenharCarrinho();
  try {
    await crCarregar();
    crDesenharGrade();
    crDesenharCarrinho();
    if (window.matchMedia("(pointer: fine)").matches) crEl("crBusca").focus();
  } catch (e) {
    console.error(e);
    crEl("crGrade").innerHTML = "";
    const p = document.createElement("p");
    p.className = "cr-vazio";
    p.textContent = "Não foi possível carregar os produtos: " + (e.message || e);
    crEl("crGrade").appendChild(p);
  }
}
function fecharCaixaRapido() {
  crFecharCamera();
  crFundo.hidden = true;
  crEl("crCarrinho").classList.remove("aberto");
  crEl("crVarFundo").hidden = true;
  crVinculando = null;
  document.body.style.overflow = "";
}
crBotaoAbrir.addEventListener("click", abrirCaixaRapido);
crEl("crFechar").addEventListener("click", fecharCaixaRapido);
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape" || crFundo.hidden) return;
  if (!crEl("crCamFundo").hidden) crFecharCamera();
  else if (!crEl("crVarFundo").hidden) crEl("crVarFundo").hidden = true;
  else if (crEl("crCarrinho").classList.contains("aberto")) crEl("crCarrinho").classList.remove("aberto");
  else if (typeof rcFundo !== "undefined" && !rcFundo.hidden) return;
  else fecharCaixaRapido();
});

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      fecharCaixaRapido();
      crCarrinhoItens = [];
      crUltimaVenda = null;
      crProdutos = [];
    }
  });
});
// FIM DA PARTE 36
// ===== PARTE 37: ARYA Connect · loja virtual vendendo junto com a física =====
const estilo37 = document.createElement("style");
estilo37.textContent = `
  .cn-hero { position: relative; overflow: hidden; background: #000; color: #fff; border-radius: var(--radius); padding: 30px 28px; margin-bottom: 16px;
    background: radial-gradient(520px 260px at 90% 0%, rgba(255,255,255,.12), transparent 70%), #000; }
  .cn-selo { font-family: var(--font-brand); font-size: 12px; letter-spacing: .14em; color: #a1a1aa; }
  .cn-hero h2 { font-size: 26px; letter-spacing: -.02em; margin: 10px 0 6px; max-width: 560px; line-height: 1.2; }
  .cn-hero > p { color: #a1a1aa; max-width: 560px; font-size: 14.5px; line-height: 1.5; }
  .cn-fluxo { display: flex; align-items: center; gap: 10px; margin-top: 22px; flex-wrap: wrap; }
  .cn-no { padding: 9px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.22); font-size: 13px; font-weight: 500; white-space: nowrap; }
  .cn-no.arya { background: #fff; color: #000; border-color: #fff; }
  .cn-seta { flex: 1; min-width: 30px; max-width: 90px; height: 2px; background: rgba(255,255,255,.18); position: relative; overflow: hidden; border-radius: 2px; }
  .cn-seta::after { content: ""; position: absolute; top: 0; left: -40%; width: 40%; height: 100%; background: #fff; animation: cn-corre 1.8s linear infinite; }
  .cn-seta.b::after { animation-delay: .9s; }
  @keyframes cn-corre { to { left: 100%; } }
  .cn-numeros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 24px; }
  .cn-numero { background: rgba(255,255,255,.06); border-radius: 14px; padding: 14px; }
  .cn-numero span { display: block; font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; }
  .cn-numero strong { display: block; font-size: 22px; margin-top: 4px; font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
  .cn-abas { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
  .cn-aba { padding: 9px 14px; border-radius: 999px; border: 1px solid var(--border); font-size: 14px; font-weight: 500; }
  .cn-aba.ativo { background: #000; color: #fff; border-color: #000; }
  .cn-link { display: flex; gap: 8px; align-items: stretch; }
  .cn-link code { flex: 1; min-width: 0; padding: 12px 14px; border-radius: 12px; background: var(--surface-2); font-size: 12.5px; overflow-wrap: anywhere; line-height: 1.45; }
  .cn-passos { margin: 16px 0 0 20px; display: grid; gap: 8px; font-size: 14px; line-height: 1.5; }
  .cn-passos b { font-weight: 600; }
  .cn-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 18px; align-items: center; }
  .cn-status { font-size: 13px; color: var(--muted); }
  .cn-pedido { border-bottom: 1px solid var(--border); padding: 14px 4px; }
  .cn-pedido-topo { display: flex; align-items: center; gap: 12px; }
  .cn-plat { width: 40px; height: 40px; border-radius: 12px; background: var(--surface-2); display: grid; place-items: center; font-size: 12px; font-weight: 700; flex: none; }
  .cn-pedido-info { flex: 1; min-width: 0; }
  .cn-pedido-valor { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cn-chip { display: inline-block; margin-top: 4px; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: var(--surface-2); color: var(--muted); }
  .cn-chip.ok { background: #000; color: #fff; }
  .cn-chip.alerta { background: #fef3c7; color: #92400e; }
  .cn-chip.erro { background: #fee2e2; color: #991b1b; }
  .cn-detalhe { margin: 12px 0 0 52px; display: grid; gap: 10px; }
  .cn-item-link { display: grid; gap: 6px; padding: 12px; border-radius: 12px; background: var(--surface-2); font-size: 14px; }
  .cn-item-link select { height: 42px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); padding: 0 10px; font: inherit; font-size: 14px; width: 100%; }
  .cn-detalhe .item-actions { justify-content: flex-start; flex-wrap: wrap; }
  .nav-item .cn-badge, .tab .cn-badge, .mais-item .cn-badge { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #000; color: #fff; font-size: 11px; font-weight: 700; margin-left: auto; font-style: normal; }
  .tab { position: relative; }
  .tab .cn-badge { position: absolute; top: 0; right: 18%; margin: 0; }
  .mais-item .cn-badge { margin-left: auto; }
  .cn-badge[hidden] { display: none; }
  @media (max-width: 860px) {
    .cn-hero { padding: 24px 20px; }
    .cn-hero h2 { font-size: 22px; }
    .cn-numero strong { font-size: 18px; }
    .cn-detalhe { margin-left: 0; }
    .cn-link { flex-direction: column; }
  }
  @media (prefers-reduced-motion: reduce) { .cn-seta::after { animation: none; } }
`;
document.head.appendChild(estilo37);

// ---------- Tela e menu ----------
titulos.connect = "ARYA Connect";
const cnView = document.createElement("section");
cnView.className = "view";
cnView.id = "view-connect";
cnView.innerHTML = `
  <div class="cn-hero">
    <p class="cn-selo">✦ ARYA CONNECT</p>
    <h2>Seu e-commerce vendendo junto com o ponto físico.</h2>
    <p>Cada pedido pago no site vira venda na ARYA sozinho: baixa o estoque, cadastra o cliente e entra no Caixa e no Pulso. Sem digitar nada.</p>
    <div class="cn-fluxo"><span class="cn-no">Pedido no site</span><span class="cn-seta"></span><span class="cn-no arya">✦ ARYA</span><span class="cn-seta b"></span><span class="cn-no">Venda + estoque</span></div>
    <div class="cn-numeros">
      <div class="cn-numero"><span>Pedidos (30 dias)</span><strong id="cnNumPedidos">—</strong></div>
      <div class="cn-numero"><span>Viraram venda</span><strong id="cnNumVendas">—</strong></div>
      <div class="cn-numero"><span>Vendido online</span><strong id="cnNumValor">—</strong></div>
    </div>
  </div>
  <article class="card" style="margin-bottom:16px;">
    <div class="card-head"><h2>Conectar o e-commerce</h2></div>
    <div class="cn-abas" id="cnAbas"></div>
    <p class="item-sub" style="margin-bottom:8px;">Seu link de conexão (é secreto, como uma senha):</p>
    <div class="cn-link"><code id="cnLink">Carregando...</code><button class="btn" id="cnCopiar" type="button">Copiar link</button></div>
    <ol class="cn-passos" id="cnPassos"></ol>
    <div class="cn-acoes">
      <button class="btn btn-ghost" id="cnTestar" type="button">✦ Testar conexão</button>
      <button class="btn btn-ghost btn-small" id="cnNovoLink" type="button">Gerar novo link</button>
      <span class="cn-status" id="cnStatus"></span>
    </div>
  </article>
  <article class="card wide">
    <div class="card-head"><h2>Pedidos online</h2><button class="btn btn-ghost btn-small" id="cnAtualizar" type="button">Atualizar</button></div>
    <div id="cnLista"></div>
  </article>
`;
document.querySelector("main.main").appendChild(cnView);

function cnCriarBadge() {
  const b = document.createElement("i");
  b.className = "cn-badge";
  b.hidden = true;
  return b;
}
const cnNavDesk = document.querySelector("#navDesktop .nav-item.soon");
if (cnNavDesk) {
  cnNavDesk.disabled = false;
  cnNavDesk.classList.remove("soon");
  cnNavDesk.dataset.view = "connect";
  cnNavDesk.innerHTML = '<span class="ico">⬡</span>Connect';
  cnNavDesk.appendChild(cnCriarBadge());
  cnNavDesk.addEventListener("click", function () { mostrarTela("connect"); });
}
// No celular, o Connect entra no menu "Mais"
const cnMaisPainel = document.querySelector(".mais-painel");
if (cnMaisPainel) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "mais-item";
  item.dataset.alvo = "connect";
  item.innerHTML = '<span class="ico">⬡</span>Connect · E-commerce';
  item.appendChild(cnCriarBadge());
  item.addEventListener("click", function () {
    if (cnNavDesk) cnNavDesk.click(); else { mostrarTela("connect"); abrirConnect(); }
    const tab = document.getElementById("tabMais");
    if (tab) tab.classList.add("active");
    const fundo = document.querySelector(".mais-fundo");
    if (fundo) fundo.hidden = true;
  });
  const cfg = cnMaisPainel.querySelector('[data-alvo="configuracoes"]');
  if (cfg) cfg.before(item); else cnMaisPainel.appendChild(item);
  const tabMais = document.getElementById("tabMais");
  if (tabMais) tabMais.appendChild(cnCriarBadge());
}

// ---------- Estado ----------
const CN_URL_FUNCAO = SUPABASE_URL + "/functions/v1/Arya-pedidos";
let cnToken = null;
let cnAba = "shopify";
let cnPedidos = [];
let cnImportando = false;
let cnAbertoId = null;
let cnSemTabela = false;
const cnEl = function (id) { return document.getElementById(id); };

const CN_PLATAFORMAS = {
  shopify: { nome: "Shopify", sigla: "S", passos: [
    "No painel da Shopify, vá em <b>Configurações → Notificações → Webhooks</b>.",
    "Toque em <b>Criar webhook</b>. Em Evento, escolha <b>Pagamento do pedido</b> (Order payment). Formato: <b>JSON</b>.",
    "Em URL, cole o link acima e salve.",
    "Use o <b>mesmo SKU</b> da Shopify no código do produto da ARYA, ou vincule o produto no primeiro pedido."
  ]},
  woocommerce: { nome: "WooCommerce", sigla: "W", passos: [
    "No WordPress, vá em <b>WooCommerce → Configurações → Avançado → Webhooks</b>.",
    "Toque em <b>Adicionar webhook</b>. Status: <b>Ativo</b>. Tópico: <b>Pedido atualizado</b>.",
    "Em URL de entrega, cole o link acima e salve.",
    "Use o <b>mesmo SKU</b> do WooCommerce no código do produto da ARYA, ou vincule o produto no primeiro pedido."
  ]},
  outra: { nome: "Outra plataforma", sigla: "✦", passos: [
    "Na sua plataforma (ou em ferramentas como Zapier e Make), procure por <b>Webhook</b> de pedido novo.",
    "Cole o link acima e escolha o formato <b>JSON</b>.",
    "O pedido precisa ter uma lista <b>items</b> com <b>name</b> (nome), <b>quantity</b> (quantidade), <b>price</b> (preço) e, se tiver, <b>sku</b>.",
    "Nuvemshop: a conexão direta vem numa próxima etapa da ARYA."
  ]}
};

function cnLinkDe(plataforma) {
  return CN_URL_FUNCAO + "?token=" + (cnToken || "...") + "&plataforma=" + plataforma;
}

function cnDesenharAbas() {
  const area = cnEl("cnAbas");
  area.innerHTML = "";
  Object.keys(CN_PLATAFORMAS).forEach(function (k) {
    area.appendChild(criarBotao(CN_PLATAFORMAS[k].nome, "cn-aba" + (k === cnAba ? " ativo" : ""), function () {
      cnAba = k;
      cnDesenharAbas();
    }));
  });
  cnEl("cnLink").textContent = cnToken ? cnLinkDe(cnAba) : (cnSemTabela ? "Rode primeiro o comando SQL da Parte 37 no Supabase." : "Carregando...");
  cnEl("cnPassos").innerHTML = CN_PLATAFORMAS[cnAba].passos.map(function (p) { return "<li>" + p + "</li>"; }).join("");
}

async function cnCarregarToken(novo) {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("get_connect_token", { p_novo: Boolean(novo) });
  if (r.error) { cnSemTabela = true; throw r.error; }
  cnToken = r.data;
  cnDesenharAbas();
}

cnEl("cnCopiar").addEventListener("click", async function () {
  if (!cnToken) return;
  const link = cnLinkDe(cnAba);
  try { await navigator.clipboard.writeText(link); avisar("Link copiado ✦"); }
  catch (e) {
    const r = document.createRange(); r.selectNodeContents(cnEl("cnLink"));
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    avisar("Selecione e copie o link");
  }
});

let cnConfirmarNovo = false;
cnEl("cnNovoLink").addEventListener("click", async function () {
  const b = cnEl("cnNovoLink");
  if (!cnConfirmarNovo) {
    cnConfirmarNovo = true;
    b.textContent = "Tem certeza? O link antigo para de funcionar";
    setTimeout(function () { cnConfirmarNovo = false; b.textContent = "Gerar novo link"; }, 5000);
    return;
  }
  cnConfirmarNovo = false;
  b.textContent = "Gerar novo link";
  try { await cnCarregarToken(true); avisar("Novo link criado. Atualize-o no seu e-commerce."); }
  catch (e) { avisar("Não foi possível gerar: " + (e.message || e)); }
});

cnEl("cnTestar").addEventListener("click", async function () {
  const st = cnEl("cnStatus");
  if (!cnToken) { st.textContent = "Rode primeiro o comando SQL da Parte 37."; return; }
  st.textContent = "Enviando um pedido de teste...";
  try {
    const r = await fetch(CN_URL_FUNCAO + "?token=" + cnToken + "&plataforma=teste", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "teste-" + Date.now(), number: "TESTE",
        customer: { name: "Cliente de teste" },
        total: 99.9, payment: "Pix",
        items: [{ name: "Produto de teste", quantity: 1, price: 99.9 }]
      })
    });
    const corpo = await r.json().catch(function () { return {}; });
    if (!r.ok || !corpo.ok) throw new Error(corpo.erro || corpo.msg || ("código " + r.status));
    st.textContent = "✦ Conexão funcionando! O pedido de teste chegou (ele não vira venda).";
    await cnCarregarPedidos();
  } catch (e) {
    console.error(e);
    st.textContent = "A conexão ainda não respondeu: " + (e.message || e) + ". Confira se a função arya-pedidos foi publicada e se a verificação JWT está desligada.";
  }
});

// ---------- Casar itens do pedido com produtos da ARYA ----------
async function cnContexto() {
  const cliente = await iniciarSupabase();
  let prod = await cliente.from("products").select("id, name, sale_price, stock_quantity, barcode");
  if (prod.error) prod = await cliente.from("products").select("id, name, sale_price, stock_quantity");
  if (prod.error) throw prod.error;
  const r = await Promise.all([
    cliente.from("online_links").select("external_key, product_id, variant_id"),
    cliente.from("customers").select("id, name, email, phone"),
    carregarGrade()
  ]);
  if (r[0].error) throw r[0].error;
  if (r[1].error) throw r[1].error;
  const links = {};
  (r[0].data || []).forEach(function (l) { links[l.external_key] = l; });
  return { produtos: prod.data || [], links: links, clientes: r[1].data || [] };
}

function cnBaixo(t) { return String(t || "").trim().toLowerCase(); }

function cnCasar(item, ctx) {
  const l = ctx.links[item.key];
  if (l && ctx.produtos.some(function (p) { return p.id === l.product_id; })) return { product_id: l.product_id, variant_id: l.variant_id || null };
  const sku = cnBaixo(item.sku);
  if (sku) {
    for (const p of ctx.produtos) {
      const v = variacoesDe(p.id).find(function (x) { return x.sku && cnBaixo(x.sku) === sku; });
      if (v) return { product_id: p.id, variant_id: v.id };
    }
    const p = ctx.produtos.find(function (x) { return x.barcode && cnBaixo(x.barcode) === sku; });
    if (p && !variacoesDe(p.id).length) return { product_id: p.id, variant_id: null };
  }
  const nome = cnBaixo(item.name);
  const p = ctx.produtos.find(function (x) { return cnBaixo(x.name) === nome; });
  if (!p) return null;
  const vars = variacoesDe(p.id);
  if (!vars.length) return { product_id: p.id, variant_id: null };
  const alvo = cnBaixo(item.variant).replace(/\s+/g, "");
  if (!alvo) return null;
  const v = vars.find(function (x) {
    const a = cnBaixo(rotuloVariacao(x)).replace(/\s+/g, "");
    const b = cnBaixo([x.color, x.size].filter(Boolean).join("/")).replace(/\s+/g, "");
    return a === alvo || b === alvo;
  });
  return v ? { product_id: p.id, variant_id: v.id } : null;
}

function cnPagamento(texto) {
  const t = cnBaixo(texto);
  if (t.includes("pix")) return "pix";
  if (t.includes("débito") || t.includes("debito") || t.includes("debit")) return "cartao_debito";
  if (t.includes("crédito") || t.includes("credito") || t.includes("credit") || t.includes("cartão") || t.includes("cartao") || t.includes("card")) return "cartao_credito";
  if (t.includes("dinheiro") || t.includes("cash")) return "dinheiro";
  return "outro";
}

async function cnClienteDoPedido(o, ctx) {
  const email = cnBaixo(o.customer_email);
  const fone = String(o.customer_phone || "").replace(/\D/g, "");
  let c = ctx.clientes.find(function (x) {
    return (email && cnBaixo(x.email) === email) || (fone.length >= 8 && String(x.phone || "").replace(/\D/g, "").slice(-8) === fone.slice(-8));
  });
  if (c) return c.id;
  if (!o.customer_name) return null;
  const cliente = await iniciarSupabase();
  const r = await cliente.from("customers").insert({
    name: o.customer_name, email: o.customer_email || null, phone: o.customer_phone || null,
    notes: "Cliente do e-commerce", company_id: await obterEmpresaId()
  }).select("id, name, email, phone").single();
  if (r.error) return null;
  ctx.clientes.push(r.data);
  return r.data.id;
}

async function cnImportarPendentes(silencioso) {
  if (cnImportando || cnSemTabela) return 0;
  cnImportando = true;
  let feitos = 0;
  try {
    const cliente = await iniciarSupabase();
    const sessao = await cliente.auth.getSession();
    if (!sessao.data || !sessao.data.session) return 0;
    const r = await cliente.from("online_orders").select("*").eq("status", "pending").order("received_at", { ascending: true }).limit(20);
    if (r.error) { cnSemTabela = true; return 0; }
    if (!(r.data || []).length) return 0;
    const ctx = await cnContexto();

    for (const o of r.data) {
      // "Pega" o pedido para não importar duas vezes em dois aparelhos
      const pega = await cliente.from("online_orders").update({ status: "processing", updated_at: new Date().toISOString() })
        .eq("id", o.id).eq("status", "pending").select("id");
      if (pega.error || !(pega.data || []).length) continue;

      const itens = Array.isArray(o.items) ? o.items : [];
      const casados = itens.map(function (i) { return cnCasar(i, ctx); });
      const faltam = casados.filter(function (c) { return !c; }).length;
      if (!itens.length || faltam) {
        await cliente.from("online_orders").update({
          status: "needs_link", updated_at: new Date().toISOString(),
          error: itens.length ? faltam + " item(ns) sem produto ligado na ARYA" : "Pedido sem itens"
        }).eq("id", o.id);
        continue;
      }

      const juntos = [];
      casados.forEach(function (c, i) {
        const q = Math.max(1, Math.round(Number(itens[i].quantity) || 1));
        const ja = juntos.find(function (x) { return x.product_id === c.product_id && (x.variant_id || null) === (c.variant_id || null); });
        if (ja) ja.quantity += q; else juntos.push({ product_id: c.product_id, variant_id: c.variant_id, quantity: q });
      });
      const subtotalArya = juntos.reduce(function (s, x) {
        const p = ctx.produtos.find(function (pp) { return pp.id === x.product_id; });
        return s + (p ? Number(p.sale_price) * x.quantity : 0);
      }, 0);
      const valorItensOnline = itens.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.quantity || 1); }, 0) - Number(o.discount || 0);
      const desconto = Math.min(subtotalArya, Math.max(0, Math.round((subtotalArya - valorItensOnline) * 100) / 100));

      try {
        const idCliente = await cnClienteDoPedido(o, ctx);
        const plat = CN_PLATAFORMAS[o.platform] ? CN_PLATAFORMAS[o.platform].nome : o.platform;
        const venda = await cliente.rpc("create_sale", {
          p_items: juntos.map(function (x) {
            const it = { product_id: x.product_id, quantity: x.quantity };
            if (x.variant_id) it.variant_id = x.variant_id;
            return it;
          }),
          p_payment_method: cnPagamento(o.payment),
          p_customer_id: idCliente,
          p_discount: desconto,
          p_notes: "Online · " + plat + " " + (o.order_number || "")
        });
        if (venda.error) throw venda.error;
        const d = venda.data;
        const idVenda = typeof d === "string" ? d : d && (d.id || d.sale_id) ? (d.id || d.sale_id) : null;
        await cliente.from("online_orders").update({ status: "imported", sale_id: idVenda, error: null, updated_at: new Date().toISOString() }).eq("id", o.id);
        feitos++;
      } catch (e) {
        await cliente.from("online_orders").update({ status: "error", error: (e && e.message) || String(e), updated_at: new Date().toISOString() }).eq("id", o.id);
      }
    }
    if (feitos) {
      avisar("✦ " + feitos + " pedido(s) online viraram venda");
      if (typeof carregarVendas === "function") carregarVendas();
    }
  } catch (e) {
    console.error("Connect:", e);
  } finally {
    cnImportando = false;
    if (!cnSemTabela) cnCarregarPedidos(true);
  }
  return feitos;
}

// ---------- Lista de pedidos ----------
async function cnCarregarPedidos(semImportar) {
  const lista = cnEl("cnLista");
  try {
    const cliente = await iniciarSupabase();
    const desde = new Date(Date.now() - 30 * 86400000).toISOString();
    const r = await cliente.from("online_orders").select("*").gte("received_at", desde).order("received_at", { ascending: false }).limit(60);
    if (r.error) { cnSemTabela = true; throw r.error; }
    cnSemTabela = false;
    cnPedidos = r.data || [];
    cnDesenharPedidos();
    cnAtualizarBadge();
    if (!semImportar && cnPedidos.some(function (o) { return o.status === "pending"; })) cnImportarPendentes();
  } catch (e) {
    lista.innerHTML = "";
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = cnSemTabela ? "Para ativar o Connect, rode o comando SQL da Parte 37 no Supabase." : "Não foi possível carregar os pedidos: " + (e.message || e);
    lista.appendChild(p);
  }
}

function cnAtualizarBadge() {
  const n = cnPedidos.filter(function (o) { return o.status === "needs_link" || o.status === "error"; }).length;
  document.querySelectorAll(".cn-badge").forEach(function (b) { b.textContent = n; b.hidden = !n; });
}

const CN_STATUS = {
  pending: ["Chegou · importando", ""], processing: ["Importando...", ""],
  needs_link: ["Ligar produtos", "alerta"], imported: ["✓ Virou venda", "ok"],
  ignored: ["Ignorado", ""], test: ["Teste recebido ✦", "ok"], error: ["Não importado", "erro"]
};

function cnDesenharPedidos() {
  const lista = cnEl("cnLista");
  lista.innerHTML = "";
  const validos = cnPedidos.filter(function (o) { return o.status !== "test"; });
  const importados = validos.filter(function (o) { return o.status === "imported"; });
  cnEl("cnNumPedidos").textContent = validos.length;
  cnEl("cnNumVendas").textContent = importados.length;
  cnEl("cnNumValor").textContent = moedaCurta(importados.reduce(function (s, o) { return s + Number(o.total); }, 0));

  if (!cnPedidos.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Nenhum pedido online ainda. Conecte o e-commerce acima e os pedidos aparecem aqui sozinhos.";
    lista.appendChild(p);
    return;
  }
  cnPedidos.forEach(function (o) {
    const caixa = document.createElement("div");
    caixa.className = "cn-pedido";
    const topo = document.createElement("div");
    topo.className = "cn-pedido-topo";
    const plat = document.createElement("span");
    plat.className = "cn-plat";
    plat.textContent = CN_PLATAFORMAS[o.platform] ? CN_PLATAFORMAS[o.platform].sigla : o.platform === "teste" ? "T" : "✦";
    const info = document.createElement("div");
    info.className = "cn-pedido-info";
    const t = document.createElement("p");
    t.className = "item-title";
    t.textContent = (o.order_number || "Pedido") + (o.customer_name ? " · " + o.customer_name : "");
    const s = document.createElement("p");
    s.className = "item-sub";
    const qtd = (o.items || []).reduce(function (a, i) { return a + Number(i.quantity || 1); }, 0);
    s.textContent = new Date(o.received_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) +
      " · " + qtd + " item(ns)" + (o.error && o.status !== "imported" ? " · " + o.error : "");
    const chip = document.createElement("span");
    const st = CN_STATUS[o.status] || [o.status, ""];
    chip.className = "cn-chip " + st[1];
    chip.textContent = st[0];
    info.appendChild(t);
    info.appendChild(s);
    info.appendChild(chip);
    const valor = document.createElement("div");
    valor.className = "cn-pedido-valor";
    valor.textContent = moeda(o.total);
    topo.appendChild(plat);
    topo.appendChild(info);
    topo.appendChild(valor);
    caixa.appendChild(topo);

    const det = document.createElement("div");
    det.className = "cn-detalhe";
    const acoes = document.createElement("div");
    acoes.className = "item-actions";
    if (o.status === "needs_link") {
      if (cnAbertoId === o.id) cnDesenharVinculo(o, det);
      else acoes.appendChild(criarBotao("Ligar produtos", "btn btn-small", function () { cnAbertoId = o.id; cnDesenharPedidos(); }));
    }
    if (o.status === "error") acoes.appendChild(criarBotao("Tentar de novo", "btn btn-small", function () { cnReabrir(o); }));
    if (o.status === "needs_link" || o.status === "error") acoes.appendChild(criarBotao("Ignorar", "btn btn-ghost btn-small", function () { cnMudarStatus(o, "ignored"); }));
    if (o.status === "test" || o.status === "ignored") acoes.appendChild(criarBotao("Apagar", "btn btn-ghost btn-small", function () { cnApagar(o); }));
    if (acoes.children.length) det.appendChild(acoes);
    if (det.children.length) caixa.appendChild(det);
    lista.appendChild(caixa);
  });
}

async function cnDesenharVinculo(o, det) {
  det.innerHTML = '<p class="item-sub">Carregando produtos...</p>';
  let ctx;
  try { ctx = await cnContexto(); } catch (e) { det.textContent = "Erro: " + (e.message || e); return; }
  det.innerHTML = "";
  const intro = document.createElement("p");
  intro.className = "item-sub";
  intro.textContent = "Diga qual produto da ARYA é cada item. A ARYA lembra disso nos próximos pedidos.";
  det.appendChild(intro);
  const escolhas = [];
  (o.items || []).forEach(function (item) {
    if (cnCasar(item, ctx)) return;
    const bloco = document.createElement("div");
    bloco.className = "cn-item-link";
    const n = document.createElement("b");
    n.textContent = item.quantity + "× " + item.name + (item.variant ? " (" + item.variant + ")" : "") + (item.sku ? " · SKU " + item.sku : "");
    const selP = document.createElement("select");
    selP.innerHTML = '<option value="">Escolha o produto da ARYA</option>';
    ctx.produtos.slice().sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); }).forEach(function (p) {
      const op = document.createElement("option");
      op.value = p.id;
      op.textContent = p.name;
      selP.appendChild(op);
    });
    const selV = document.createElement("select");
    selV.hidden = true;
    selP.addEventListener("change", function () {
      const vars = variacoesDe(selP.value);
      selV.innerHTML = '<option value="">Escolha a variação</option>';
      vars.forEach(function (v) {
        const op = document.createElement("option");
        op.value = v.id;
        op.textContent = rotuloVariacao(v) || "Padrão";
        selV.appendChild(op);
      });
      selV.hidden = !vars.length;
    });
    bloco.appendChild(n);
    bloco.appendChild(selP);
    bloco.appendChild(selV);
    det.appendChild(bloco);
    escolhas.push({ item: item, selP: selP, selV: selV });
  });
  const erro = document.createElement("p");
  erro.className = "form-error";
  const acoes = document.createElement("div");
  acoes.className = "item-actions";
  acoes.appendChild(criarBotao("Salvar e importar", "btn btn-small", async function () {
    erro.textContent = "";
    for (const e of escolhas) {
      if (!e.selP.value || (!e.selV.hidden && !e.selV.value)) { erro.textContent = "Escolha o produto (e a variação) de todos os itens."; return; }
    }
    try {
      const cliente = await iniciarSupabase();
      const empresa = await obterEmpresaId();
      const linhas = escolhas.map(function (e) {
        return { company_id: empresa, external_key: e.item.key, product_id: e.selP.value, variant_id: e.selV.hidden ? null : e.selV.value };
      });
      const r = await cliente.from("online_links").upsert(linhas, { onConflict: "company_id,external_key" });
      if (r.error) throw r.error;
      cnAbertoId = null;
      await cnReabrir(o);
    } catch (e) {
      erro.textContent = e.message || String(e);
    }
  }));
  acoes.appendChild(criarBotao("Cancelar", "btn btn-ghost btn-small", function () { cnAbertoId = null; cnDesenharPedidos(); }));
  det.appendChild(erro);
  det.appendChild(acoes);
}

async function cnMudarStatus(o, status) {
  const cliente = await iniciarSupabase();
  const r = await cliente.from("online_orders").update({ status: status, updated_at: new Date().toISOString() }).eq("id", o.id);
  if (r.error) { avisar("Erro: " + r.error.message); return; }
  await cnCarregarPedidos(true);
}
async function cnReabrir(o) {
  await cnMudarStatus(o, "pending");
  await cnImportarPendentes();
}
async function cnApagar(o) {
  const cliente = await iniciarSupabase();
  const r = await cliente.from("online_orders").delete().eq("id", o.id);
  if (r.error) { avisar("Erro: " + r.error.message); return; }
  await cnCarregarPedidos(true);
}

cnEl("cnAtualizar").addEventListener("click", function () { cnCarregarPedidos(); });

async function abrirConnect() {
  cnDesenharAbas();
  try { if (!cnToken) await cnCarregarToken(false); } catch (e) { console.error(e); cnDesenharAbas(); }
  await cnCarregarPedidos();
}
document.querySelectorAll('[data-view="connect"]').forEach(function (b) { b.addEventListener("click", abrirConnect); });

// Importa sozinho: ao entrar, a cada minuto e ao voltar para o app
iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) {
      cnToken = null; cnPedidos = []; cnSemTabela = false; cnAbertoId = null;
      cnAtualizarBadge();
      return;
    }
    setTimeout(function () { cnImportarPendentes(true); }, 1500);
  });
});
setInterval(function () { if (document.visibilityState === "visible") cnImportarPendentes(true); }, 60000);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") cnImportarPendentes(true); });
// FIM DA PARTE 37
// ===== PARTE 38: Dinheiro na mesa · o dinheiro escondido na loja =====
const estilo38 = document.createElement("style");
estilo38.textContent = `
  .dm-hero { position: relative; overflow: hidden; color: #fff; border-radius: var(--radius); padding: 30px 30px 26px; margin-bottom: 16px;
    background: radial-gradient(560px 300px at 85% -10%, rgba(255,255,255,.16), transparent 70%), radial-gradient(400px 240px at 0% 120%, rgba(255,255,255,.08), transparent 70%), #000;
    display: grid; grid-template-columns: 1fr 230px; gap: 28px; align-items: center; }
  .dm-selo { font-family: var(--font-brand); font-size: 12px; letter-spacing: .14em; color: #a1a1aa; }
  .dm-total { font-size: 56px; font-weight: 600; letter-spacing: -.045em; line-height: 1; margin-top: 12px; font-variant-numeric: tabular-nums; }
  .dm-sub { color: #a1a1aa; font-size: 14.5px; margin-top: 8px; max-width: 480px; }
  .dm-barra { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: #18181b; margin-top: 22px; gap: 3px; }
  .dm-barra i { display: block; height: 100%; width: 0; transition: width 1.2s cubic-bezier(.2,.8,.2,1); }
  .dm-barra i:nth-child(1) { background: #fff; }
  .dm-barra i:nth-child(2) { background: #a1a1aa; }
  .dm-barra i:nth-child(3) { background: #52525b; }
  .dm-barra i:nth-child(4) { background: #3f3f46; }
  .dm-legenda { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 12px; font-size: 12.5px; color: #d4d4d8; }
  .dm-legenda span { display: inline-flex; align-items: center; gap: 7px; }
  .dm-legenda span::before { content: ""; width: 9px; height: 9px; border-radius: 3px; background: var(--c); }
  .dm-legenda b { font-variant-numeric: tabular-nums; }
  .dm-placar { text-align: center; }
  .dm-anel { position: relative; width: 170px; height: 170px; margin: 0 auto; }
  .dm-anel svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .dm-anel circle { fill: none; stroke-width: 12; }
  .dm-anel .f { stroke: #27272a; }
  .dm-anel .c { stroke: #fff; stroke-linecap: round; stroke-dasharray: 452.4; stroke-dashoffset: 452.4; transition: stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1); }
  .dm-anel div { position: absolute; inset: 0; display: grid; place-content: center; }
  .dm-anel small { font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; }
  .dm-anel strong { font-size: 24px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .dm-pagou { margin-top: 10px; font-size: 13px; color: #d4d4d8; }
  .dm-pagou b { color: #fff; }

  .dm-filtros { display: flex; gap: 8px; flex-wrap: wrap; margin: 4px 0 14px; }
  .dm-filtro { display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 14px; font-weight: 500; }
  .dm-filtro small { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .dm-filtro.ativo { background: #000; color: #fff; border-color: #000; }
  .dm-filtro.ativo small { color: #a1a1aa; }

  .dm-lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 12px; }
  .dm-card { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 18px; display: flex; flex-direction: column; gap: 12px;
    transition: border-color .2s ease, box-shadow .2s ease, transform .2s ease; animation: dm-entra .45s ease backwards; }
  .dm-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); transform: translateY(-2px); }
  @keyframes dm-entra { from { opacity: 0; transform: translateY(10px); } }
  .dm-topo { display: flex; gap: 12px; align-items: flex-start; }
  .dm-ic { width: 44px; height: 44px; border-radius: 13px; background: #000; color: #fff; display: grid; place-items: center; font-size: 18px; flex: none; overflow: hidden; }
  .dm-ic img { width: 100%; height: 100%; object-fit: cover; }
  .dm-info { flex: 1; min-width: 0; }
  .dm-tipo { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; color: var(--muted); }
  .dm-titulo { font-size: 15.5px; font-weight: 600; margin-top: 2px; line-height: 1.3; }
  .dm-valor { text-align: right; flex: none; }
  .dm-valor strong { display: block; font-size: 20px; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .dm-valor span { font-size: 11.5px; color: var(--muted); }
  .dm-porque { font-size: 13.5px; color: var(--muted); line-height: 1.5; }
  .dm-porque b { color: var(--text); font-weight: 600; }
  .dm-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; }
  .dm-card.feito { opacity: .6; }
  .dm-feito { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; background: var(--surface-2); border-radius: 999px; padding: 6px 12px; }
  .dm-mais { margin-top: 12px; }
  .dm-vazio { padding: 34px 20px; text-align: center; color: var(--muted); border: 1px dashed var(--border-strong); border-radius: 18px; }
  .dm-vazio b { display: block; color: var(--text); font-size: 16px; margin-bottom: 4px; }

  #view-mesa > * { min-width: 0; }
  .dm-hist { display: block; min-width: 0; }
  .dm-hist-linha { display: flex; align-items: center; gap: 12px; padding: 12px 2px; border-bottom: 1px solid var(--border); font-size: 14px; }
  .dm-hist-linha:last-child { border-bottom: 0; }
  .dm-hist-linha .dm-hist-info { flex: 1; min-width: 0; overflow: hidden; }
  .dm-hist-linha p { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dm-chip { flex: none; font-size: 12px; font-weight: 600; border-radius: 999px; padding: 4px 10px; background: var(--surface-2); color: var(--muted); white-space: nowrap; }
  .dm-chip.ok { background: #000; color: #fff; }

  .dm-teaser { display: flex; align-items: center; gap: 18px; width: 100%; text-align: left; color: #fff; border-radius: var(--radius); padding: 18px 22px; margin-bottom: 16px;
    background: radial-gradient(420px 200px at 100% 0%, rgba(255,255,255,.14), transparent 70%), #000; transition: transform .2s ease; }
  .dm-teaser:hover { transform: translateY(-2px); }
  .dm-teaser .dm-ic { background: #fff; color: #000; }
  .dm-teaser p { font-size: 13px; color: #a1a1aa; }
  .dm-teaser strong { display: block; font-size: 22px; letter-spacing: -.02em; color: #fff; font-variant-numeric: tabular-nums; }
  .dm-teaser .dm-ir { margin-left: auto; flex: none; height: 40px; padding: 0 18px; border-radius: 999px; background: #fff; color: #000; font-weight: 600; font-size: 14px; display: inline-flex; align-items: center; }

  .dm-folha-fundo { position: fixed; inset: 0; z-index: 140; background: rgba(10,10,10,.5); display: flex; align-items: flex-end; justify-content: center; }
  .dm-folha-fundo[hidden] { display: none; }
  .dm-folha { width: 100%; max-width: 560px; max-height: 88vh; overflow-y: auto; background: var(--surface); border-radius: 22px 22px 0 0; padding: 22px; padding-bottom: max(22px, env(safe-area-inset-bottom));
    animation: dm-sobe .3s cubic-bezier(.2,.8,.2,1); }
  @keyframes dm-sobe { from { transform: translateY(100%); } }
  .dm-folha h3 { font-size: 18px; }
  .dm-folha textarea { width: 100%; min-height: 110px; border-radius: 12px; border: 1px solid var(--border); padding: 12px; font: inherit; font-size: 14.5px; margin-top: 12px; resize: vertical; background: var(--surface); }
  .dm-desc { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; align-items: center; font-size: 13px; color: var(--muted); }
  .dm-desc button { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--border); font-size: 13px; font-weight: 500; }
  .dm-desc button.ativo { background: #000; color: #fff; border-color: #000; }
  .dm-pessoas { display: grid; gap: 0; margin-top: 14px; }
  .dm-pessoa { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
  .dm-pessoa div { flex: 1; min-width: 0; }
  .dm-pessoa small { display: block; color: var(--muted); font-size: 12px; }
  .dm-pessoa.enviado .btn { opacity: .5; }

  @media (max-width: 860px) {
    .dm-hero { grid-template-columns: 1fr; padding: 24px 20px; gap: 22px; }
    .dm-total { font-size: 42px; }
    .dm-lista { grid-template-columns: 1fr; }
    .dm-teaser .dm-ir { display: none; }
    .dm-hist-linha { font-size: 13.5px; gap: 10px; }
    .dm-chip { font-size: 11px; padding: 4px 8px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .dm-barra i, .dm-anel .c { transition: none; }
    .dm-card, .dm-folha { animation: none; }
  }
`;
document.head.appendChild(estilo38);

// ---------- Tela ----------
titulos.mesa = "Dinheiro na mesa";
const dmView = document.createElement("section");
dmView.className = "view";
dmView.id = "view-mesa";
dmView.innerHTML = `
  <div class="dm-hero">
    <div>
      <p class="dm-selo">✦ DINHEIRO NA MESA</p>
      <p class="dm-total" id="dmTotal">R$ 0</p>
      <p class="dm-sub" id="dmSub">A ARYA está procurando o dinheiro escondido na sua empresa...</p>
      <div class="dm-barra" id="dmBarra"><i></i><i></i><i></i><i></i></div>
      <div class="dm-legenda" id="dmLegenda"></div>
    </div>
    <div class="dm-placar">
      <div class="dm-anel">
        <svg viewBox="0 0 170 170"><circle class="f" cx="85" cy="85" r="72"/><circle class="c" id="dmAnel" cx="85" cy="85" r="72"/></svg>
        <div><small>Recuperado no mês</small><strong id="dmRecuperado">R$ 0</strong></div>
      </div>
      <p class="dm-pagou" id="dmPagou">Cada ação que você faz aqui é medida.</p>
    </div>
  </div>
  <div class="dm-filtros" id="dmFiltros"></div>
  <div class="dm-lista" id="dmLista"></div>
  <div style="text-align:center;"><button class="btn btn-ghost dm-mais" id="dmMais" type="button" hidden>Ver mais oportunidades</button></div>
  <article class="card wide" style="margin-top:16px;">
    <div class="card-head"><h2>Suas ações e o resultado</h2><span class="item-sub">Últimos 30 dias</span></div>
    <div class="dm-hist" id="dmHist"></div>
  </article>
`;
document.querySelector("main.main").appendChild(dmView);

const dmFolhaFundo = document.createElement("div");
dmFolhaFundo.className = "dm-folha-fundo";
dmFolhaFundo.hidden = true;
dmFolhaFundo.innerHTML = '<div class="dm-folha" role="dialog" aria-modal="true" id="dmFolha"></div>';
document.body.appendChild(dmFolhaFundo);
dmFolhaFundo.addEventListener("click", function (e) { if (e.target === dmFolhaFundo) dmFolhaFundo.hidden = true; });

// Menu: computador e celular
const dmNav = document.createElement("button");
dmNav.type = "button";
dmNav.className = "nav-item";
dmNav.dataset.view = "mesa";
dmNav.innerHTML = '<span class="ico">◆</span>Dinheiro na mesa';
const dmDepoisDe = document.querySelector('#navDesktop [data-view="intelligence"]');
if (dmDepoisDe) dmDepoisDe.after(dmNav); else document.getElementById("navDesktop").appendChild(dmNav);
dmNav.addEventListener("click", function () { mostrarTela("mesa"); abrirMesa(); });

const dmMaisPainel = document.querySelector(".mais-painel");
if (dmMaisPainel) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "mais-item";
  item.dataset.alvo = "mesa";
  item.innerHTML = '<span class="ico">◆</span>Dinheiro na mesa';
  item.addEventListener("click", function () {
    dmNav.click();
    const tab = document.getElementById("tabMais");
    if (tab) tab.classList.add("active");
    const fundo = document.querySelector(".mais-fundo");
    if (fundo) fundo.hidden = true;
  });
  const titulo = dmMaisPainel.querySelector(".mais-titulo");
  if (titulo) titulo.after(item); else dmMaisPainel.appendChild(item);
}

// Chamada no Dashboard
const dmTeaser = document.createElement("button");
dmTeaser.type = "button";
dmTeaser.className = "dm-teaser";
dmTeaser.hidden = true;
dmTeaser.innerHTML = '<span class="dm-ic">◆</span><span><p id="dmTeaserTxt">Dinheiro na mesa</p><strong id="dmTeaserValor">R$ 0</strong></span><span class="dm-ir">Ver onde está →</span>';
const dmHeroDash = document.getElementById("dashHero");
if (dmHeroDash) dmHeroDash.after(dmTeaser); else document.getElementById("view-dashboard").prepend(dmTeaser);
dmTeaser.addEventListener("click", function () { dmNav.click(); });

// ---------- Estado ----------
const DM_DIA = 86400000;
const DM_TIPOS = {
  parado:    { nome: "Estoque parado",  ic: "▣", cor: "#ffffff" },
  reativar:  { nome: "Clientes sumidos", ic: "◉", cor: "#a1a1aa" },
  repor:     { nome: "Vai faltar",       ic: "↻", cor: "#52525b" },
  orcamento: { nome: "Orçamentos parados", ic: "◇", cor: "#3f3f46" }
};
let dmDados = null;
let dmOps = [];
let dmFiltro = "tudo";
let dmLimite = 8;
let dmSemTabela = false;
let dmLoja = "";
const dmEl = function (id) { return document.getElementById(id); };
function dmEsc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function dmPrimeiro(n) { return String(n || "").trim().split(" ")[0] || ""; }
function dmDias(d) { return Math.floor((Date.now() - new Date(d).getTime()) / DM_DIA); }
function dmWhats(fone, msg) {
  let d = String(fone || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length >= 12 ? "https://wa.me/" + d + "?text=" + encodeURIComponent(msg) : null;
}

// ---------- Dados ----------
async function dmCarregar() {
  const cliente = await iniciarSupabase();
  const desde = new Date(Date.now() - 180 * DM_DIA).toISOString();
  const r = await Promise.all([
    cliente.from("products").select("id, name, stock_quantity, cost_price, sale_price, image_url, created_at"),
    cliente.from("sales").select("id, customer_id, total, status, created_at").gte("created_at", desde),
    cliente.from("customers").select("id, name, phone"),
    cliente.from("quotes").select("id, customer_id, status, total, created_at, updated_at"),
    carregarGrade()
  ]);
  for (let i = 0; i < 4; i++) if (r[i].error) throw r[i].error;
  const vendas = (r[1].data || []).filter(function (v) { return v.status !== "cancelled"; });
  let itens = [];
  const ids = vendas.map(function (v) { return v.id; });
  for (let i = 0; i < ids.length; i += 150) {
    const it = await cliente.from("sale_items").select("sale_id, product_id, quantity, total").in("sale_id", ids.slice(i, i + 150));
    if (it.error) throw it.error;
    itens = itens.concat(it.data || []);
  }
  let acoes = [];
  const a = await cliente.from("growth_actions").select("id, kind, ref_id, label, potential, created_at")
    .gte("created_at", new Date(Date.now() - 60 * DM_DIA).toISOString()).order("created_at", { ascending: false });
  if (a.error) dmSemTabela = true; else { dmSemTabela = false; acoes = a.data || []; }

  if (!dmLoja) {
    try {
      const u = await cliente.auth.getUser();
      const p = await cliente.from("profiles").select("companies(name)").eq("id", u.data.user.id).maybeSingle();
      dmLoja = p.data && p.data.companies ? p.data.companies.name : "";
    } catch (e) { /* segue sem o nome */ }
  }
  return { produtos: r[0].data || [], vendas: vendas, itens: itens, clientes: r[2].data || [], orcamentos: r[3].data || [], acoes: acoes };
}

function dmEstoque(p) {
  const vars = variacoesDe(p.id);
  if (vars.length) return vars.reduce(function (s, v) { return s + Number(v.stock_quantity || 0); }, 0);
  return Number(p.stock_quantity || 0);
}

function dmCalcular(d) {
  const agora = Date.now();
  const vendaPorId = {};
  d.vendas.forEach(function (v) { vendaPorId[v.id] = v; });
  const clientePorId = {};
  d.clientes.forEach(function (c) { clientePorId[c.id] = c; });

  // Movimento de cada produto
  const mov = {};
  d.itens.forEach(function (i) {
    const v = vendaPorId[i.sale_id];
    if (!v || !i.product_id) return;
    const t = new Date(v.created_at).getTime();
    const m = mov[i.product_id] || (mov[i.product_id] = { ultima: 0, q30: 0, q90: 0 });
    if (t > m.ultima) m.ultima = t;
    if (agora - t <= 30 * DM_DIA) m.q30 += Number(i.quantity);
    if (agora - t <= 90 * DM_DIA) m.q90 += Number(i.quantity);
  });

  // Ações recentes (14 dias) ficam marcadas como "feito"
  const feito = {};
  d.acoes.forEach(function (a) { if (agora - new Date(a.created_at).getTime() <= 14 * DM_DIA) feito[a.kind + ":" + a.ref_id] = a; });

  const ops = [];

  // 1) Estoque parado
  d.produtos.forEach(function (p) {
    const est = dmEstoque(p);
    if (est <= 0) return;
    const m = mov[p.id];
    const desde = m && m.ultima ? m.ultima : new Date(p.created_at || agora).getTime();
    const dias = Math.floor((agora - desde) / DM_DIA);
    if (dias < 45) return;
    const custo = Number(p.cost_price) > 0 ? Number(p.cost_price) : Number(p.sale_price) * 0.5;
    const valor = Math.round(est * custo);
    if (valor <= 0) return;
    ops.push({
      tipo: "parado", ref: p.id, valor: valor, foto: p.image_url,
      titulo: p.name,
      porque: "<b>" + est + " peça(s)</b> sem vender há <b>" + dias + " dias</b>" + (m && m.ultima ? "" : " (desde o cadastro)") +
        ". É dinheiro seu parado na arara. Vendidas, viram <b>" + moeda(est * Number(p.sale_price)) + "</b>.",
      rotulo: "parados", produto: p, estoque: est, feito: feito["parado:" + p.id]
    });
  });

  // 2) Clientes sumidos
  const compras = {};
  d.vendas.forEach(function (v) {
    if (!v.customer_id) return;
    (compras[v.customer_id] = compras[v.customer_id] || []).push(v);
  });
  Object.keys(compras).forEach(function (id) {
    const c = clientePorId[id];
    if (!c) return;
    const lista = compras[id].sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
    const ultima = new Date(lista[lista.length - 1].created_at).getTime();
    const dias = Math.floor((agora - ultima) / DM_DIA);
    const ticket = lista.reduce(function (s, v) { return s + Number(v.total); }, 0) / lista.length;
    let intervalo = null;
    if (lista.length >= 2) intervalo = (ultima - new Date(lista[0].created_at).getTime()) / DM_DIA / (lista.length - 1);
    const limite = intervalo ? Math.max(25, intervalo * 1.6) : 45;
    if (dias < limite || dias > 170) return;
    ops.push({
      tipo: "reativar", ref: id, valor: Math.round(ticket),
      titulo: c.name,
      porque: "Sumiu há <b>" + dias + " dias</b>" + (intervalo ? ", e costumava voltar a cada <b>" + Math.round(intervalo) + " dias</b>" : "") +
        ". Gasta em média <b>" + moeda(ticket) + "</b> por compra" + (lista.length > 1 ? " (" + lista.length + " compras)." : "."),
      rotulo: "por visita", cliente: c, dias: dias, feito: feito["reativar:" + id]
    });
  });

  // 3) Vai faltar
  d.produtos.forEach(function (p) {
    const m = mov[p.id];
    if (!m || m.q30 < 2) return;
    const ritmo = m.q30 / 30;
    const est = dmEstoque(p);
    const diasRestantes = est / ritmo;
    if (diasRestantes > 14) return;
    const valor = Math.round(Math.max(0, ritmo * 21 - est) * Number(p.sale_price));
    if (valor <= 0) return;
    ops.push({
      tipo: "repor", ref: p.id, valor: valor, foto: p.image_url,
      titulo: p.name,
      porque: (est <= 0 ? "<b>Esgotado</b>" : "Acaba em <b>~" + Math.max(1, Math.round(diasRestantes)) + " dia(s)</b> (" + est + " em estoque)") +
        ". Vende <b>" + (Math.round(ritmo * 10) / 10).toLocaleString("pt-BR") + " por dia</b>: sem repor, você deixa de vender isso nas próximas 3 semanas.",
      rotulo: "em risco", produto: p, sugestao: Math.max(1, Math.ceil(ritmo * 21 - Math.max(0, est))), feito: feito["repor:" + p.id]
    });
  });

  // 4) Orçamentos parados
  d.orcamentos.forEach(function (o) {
    if (["open", "sent", "accepted"].indexOf(o.status) < 0) return;
    const dias = dmDias(o.updated_at || o.created_at);
    if (dias < 2 || dias > 60) return;
    const c = clientePorId[o.customer_id];
    ops.push({
      tipo: "orcamento", ref: o.id, valor: Math.round(Number(o.total)),
      titulo: "Orçamento " + (c ? "de " + c.name : "sem cliente"),
      porque: (o.status === "accepted" ? "<b>Aceito</b> e ainda não virou venda" : "Enviado e <b>sem resposta</b>") + " há <b>" + dias + " dias</b>. Um lembrete simples costuma fechar a venda.",
      rotulo: "esperando", cliente: c, orcamento: o, feito: feito["orcamento:" + o.id]
    });
  });

  ops.sort(function (a, b) { return (a.feito ? 1 : 0) - (b.feito ? 1 : 0) || b.valor - a.valor; });
  return ops;
}

// Quanto as ações trouxeram de volta (vendas depois da ação)
function dmResultado(d) {
  const agora = Date.now();
  const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0, 0, 0, 0);
  const contadas = {};
  const vendaPorId = {};
  d.vendas.forEach(function (v) { vendaPorId[v.id] = v; });
  let totalMes = 0;
  const linhas = d.acoes.filter(function (a) { return agora - new Date(a.created_at).getTime() <= 30 * DM_DIA; }).map(function (a) {
    const t0 = new Date(a.created_at).getTime();
    const fim = t0 + 21 * DM_DIA;
    let valor = 0;
    if (a.kind === "reativar" || a.kind === "orcamento") {
      const alvo = a.kind === "reativar" ? a.ref_id : (d.orcamentos.find(function (o) { return o.id === a.ref_id; }) || {}).customer_id;
      d.vendas.forEach(function (v) {
        const t = new Date(v.created_at).getTime();
        if (alvo && v.customer_id === alvo && t >= t0 && t <= fim && !contadas[v.id]) { contadas[v.id] = true; valor += Number(v.total); }
      });
    } else if (a.kind === "parado") {
      d.itens.forEach(function (i) {
        const v = vendaPorId[i.sale_id];
        if (!v || i.product_id !== a.ref_id) return;
        const t = new Date(v.created_at).getTime();
        const chave = i.sale_id + ":" + i.product_id;
        if (t >= t0 && t <= fim && !contadas[chave]) { contadas[chave] = true; valor += Number(i.total); }
      });
    }
    if (valor > 0 && t0 >= inicioMes.getTime()) totalMes += valor;
    return { acao: a, valor: valor };
  });
  return { totalMes: totalMes, linhas: linhas };
}

// ---------- Desenho ----------
function dmDesenhar() {
  const ops = dmOps.filter(function (o) { return !o.feito; });
  const soma = { parado: 0, reativar: 0, repor: 0, orcamento: 0 };
  const qtd = { parado: 0, reativar: 0, repor: 0, orcamento: 0 };
  ops.forEach(function (o) { soma[o.tipo] += o.valor; qtd[o.tipo] += 1; });
  const total = soma.parado + soma.reativar + soma.repor + soma.orcamento;

  const elTotal = dmEl("dmTotal");
  if (typeof contarAte === "function") contarAte(elTotal, total, true); else elTotal.textContent = moeda(total);
  dmEl("dmSub").textContent = total > 0
    ? "encontrados em " + ops.length + " oportunidade(s) na sua empresa. Comece pelas de maior valor."
    : "Nenhuma oportunidade grande agora. Continue registrando as vendas: a ARYA avisa quando aparecer.";
  const barras = dmEl("dmBarra").children;
  ["parado", "reativar", "repor", "orcamento"].forEach(function (k, i) {
    const w = total > 0 ? soma[k] / total * 100 : 0;
    barras[i].style.width = "0";
    requestAnimationFrame(function () { requestAnimationFrame(function () { barras[i].style.width = w + "%"; }); });
  });
  dmEl("dmLegenda").innerHTML = ["parado", "reativar", "repor", "orcamento"].filter(function (k) { return soma[k] > 0; }).map(function (k) {
    return '<span style="--c:' + DM_TIPOS[k].cor + '">' + DM_TIPOS[k].nome + " <b>" + moedaCurta(soma[k]) + "</b></span>";
  }).join("");

  // Placar
  const res = dmResultado(dmDados);
  const rec = res.totalMes;
  const elRec = dmEl("dmRecuperado");
  if (typeof contarAte === "function") contarAte(elRec, rec, true); else elRec.textContent = moeda(rec);
  const anel = dmEl("dmAnel");
  const meta = Math.max(490, rec);
  anel.style.strokeDashoffset = "452.4";
  requestAnimationFrame(function () { requestAnimationFrame(function () { anel.style.strokeDashoffset = String(452.4 * (1 - Math.min(1, rec / meta))); }); });
  dmEl("dmPagou").innerHTML = rec >= 49
    ? "A ARYA já se pagou <b>" + Math.floor(rec / 49) + "×</b> este mês ✦"
    : dmSemTabela ? "Rode o SQL da Parte 38 para medir os resultados." : "Faça uma ação: a ARYA mede quanto ela trouxe de volta.";

  // Filtros
  const filtros = dmEl("dmFiltros");
  filtros.innerHTML = "";
  [["tudo", "Tudo", ops.length, total]].concat(Object.keys(DM_TIPOS).map(function (k) { return [k, DM_TIPOS[k].nome, qtd[k], soma[k]]; }))
    .forEach(function (f) {
      if (f[0] !== "tudo" && !f[2]) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dm-filtro" + (dmFiltro === f[0] ? " ativo" : "");
      b.innerHTML = dmEsc(f[1]) + " <small>" + f[2] + " · " + moedaCurta(f[3]) + "</small>";
      b.addEventListener("click", function () { dmFiltro = f[0]; dmLimite = 8; dmDesenhar(); });
      filtros.appendChild(b);
    });

  // Cartões
  const lista = dmEl("dmLista");
  lista.innerHTML = "";
  const visiveis = dmOps.filter(function (o) { return dmFiltro === "tudo" || o.tipo === dmFiltro; });
  if (!visiveis.length) {
    lista.innerHTML = '<div class="dm-vazio" style="grid-column:1/-1;"><b>✦ Tudo em ordem por aqui</b>Quanto mais vendas e clientes você registra, mais oportunidades a ARYA encontra.</div>';
  }
  visiveis.slice(0, dmLimite).forEach(function (o, i) { lista.appendChild(dmCartao(o, i)); });
  dmEl("dmMais").hidden = visiveis.length <= dmLimite;

  // Histórico
  const hist = dmEl("dmHist");
  hist.innerHTML = "";
  if (!res.linhas.length) {
    hist.innerHTML = '<p class="empty">' + (dmSemTabela ? "Para guardar as ações, rode o comando SQL da Parte 38 no Supabase." : "Quando você agir numa oportunidade, ela aparece aqui com o resultado em reais.") + "</p>";
  }
  res.linhas.forEach(function (l) {
    const div = document.createElement("div");
    div.className = "dm-hist-linha";
    const ic = document.createElement("span");
    ic.className = "dm-ic";
    ic.style.cssText = "width:34px;height:34px;font-size:14px;border-radius:10px;";
    ic.textContent = DM_TIPOS[l.acao.kind] ? DM_TIPOS[l.acao.kind].ic : "✦";
    const info = document.createElement("div");
    info.className = "dm-hist-info";
    const t = document.createElement("p");
    t.textContent = l.acao.label || DM_TIPOS[l.acao.kind].nome;
    const s = document.createElement("p");
    s.className = "item-sub";
    const dd = dmDias(l.acao.created_at);
    s.textContent = (DM_TIPOS[l.acao.kind] ? DM_TIPOS[l.acao.kind].nome : "") + " · " + (dd === 0 ? "hoje" : "há " + dd + " dia(s)");
    info.appendChild(t);
    info.appendChild(s);
    const chip = document.createElement("span");
    chip.className = "dm-chip" + (l.valor > 0 ? " ok" : "");
    chip.textContent = l.valor > 0 ? "✓ Trouxe " + moeda(l.valor) : l.acao.kind === "repor" ? "Reposição pedida" : "Aguardando";
    div.appendChild(ic);
    div.appendChild(info);
    div.appendChild(chip);
    hist.appendChild(div);
  });

  // Chamada no Dashboard
  dmTeaser.hidden = total <= 0;
  dmEl("dmTeaserValor").textContent = moeda(total);
  dmEl("dmTeaserTxt").textContent = "✦ Dinheiro na mesa · " + ops.length + " oportunidade(s) encontradas";
}

function dmCartao(o, i) {
  const card = document.createElement("article");
  card.className = "dm-card" + (o.feito ? " feito" : "");
  card.style.animationDelay = (i * 0.04) + "s";
  const topo = document.createElement("div");
  topo.className = "dm-topo";
  const ic = document.createElement("span");
  ic.className = "dm-ic";
  if (o.foto) { const img = document.createElement("img"); img.src = o.foto; img.alt = ""; img.loading = "lazy"; ic.appendChild(img); }
  else ic.textContent = DM_TIPOS[o.tipo].ic;
  const info = document.createElement("div");
  info.className = "dm-info";
  info.innerHTML = '<p class="dm-tipo">' + DM_TIPOS[o.tipo].nome + '</p><p class="dm-titulo"></p>';
  info.querySelector(".dm-titulo").textContent = o.titulo;
  const valor = document.createElement("div");
  valor.className = "dm-valor";
  valor.innerHTML = "<strong>" + moeda(o.valor) + "</strong><span>" + o.rotulo + "</span>";
  topo.appendChild(ic);
  topo.appendChild(info);
  topo.appendChild(valor);
  const porque = document.createElement("p");
  porque.className = "dm-porque";
  porque.innerHTML = o.porque;
  const acoes = document.createElement("div");
  acoes.className = "dm-acoes";

  if (o.feito) {
    const f = document.createElement("span");
    f.className = "dm-feito";
    f.textContent = "✓ Feito há " + Math.max(0, dmDias(o.feito.created_at)) + " dia(s) · medindo o resultado";
    acoes.appendChild(f);
  } else if (o.tipo === "reativar") {
    const msg = "Oi, " + dmPrimeiro(o.cliente.name) + "! Tudo bem? Aqui é da " + (dmLoja || "empresa") +
      ". Faz um tempinho que você não aparece e chegaram novidades que têm a sua cara ✨ Quer que eu te mande umas fotos?";
    const link = dmWhats(o.cliente.phone, msg);
    if (link) acoes.appendChild(criarBotao("Chamar no WhatsApp", "btn btn-small", function () { dmAbrirLink(link); dmRegistrar(o, "Chamou " + o.cliente.name + " de volta"); }));
    else acoes.appendChild(criarBotao("Copiar mensagem", "btn btn-small", function () { dmCopiar(msg); dmRegistrar(o, "Chamou " + o.cliente.name + " de volta"); }));
    if (!link) { const s = document.createElement("span"); s.className = "item-sub"; s.textContent = "Sem telefone cadastrado"; acoes.appendChild(s); }
  } else if (o.tipo === "parado") {
    acoes.appendChild(criarBotao("Criar promoção", "btn btn-small", function () { dmFolhaPromocao(o); }));
  } else if (o.tipo === "repor") {
    acoes.appendChild(criarBotao("Copiar pedido de reposição", "btn btn-small", function () {
      dmCopiar("Pedido de reposição · " + (dmLoja || "") + "\n" + o.titulo + ": " + o.sugestao + " unidade(s)");
      dmRegistrar(o, "Pediu reposição de " + o.titulo);
    }));
    const s = document.createElement("span"); s.className = "item-sub"; s.textContent = "Sugestão: " + o.sugestao + " un. para 3 semanas"; acoes.appendChild(s);
  } else if (o.tipo === "orcamento") {
    const nome = o.cliente ? dmPrimeiro(o.cliente.name) : "";
    const msg = "Oi" + (nome ? ", " + nome : "") + "! Passando para saber se ficou alguma dúvida no orçamento de " + moeda(o.valor) +
      ". Consigo reservar as peças para você até amanhã 😊";
    const link = o.cliente ? dmWhats(o.cliente.phone, msg) : null;
    if (link) acoes.appendChild(criarBotao("Lembrar no WhatsApp", "btn btn-small", function () { dmAbrirLink(link); dmRegistrar(o, "Lembrou o orçamento" + (o.cliente ? " de " + o.cliente.name : "")); }));
    else acoes.appendChild(criarBotao("Copiar lembrete", "btn btn-small", function () { dmCopiar(msg); dmRegistrar(o, "Lembrou um orçamento"); }));
  }
  if (!o.feito) acoes.appendChild(criarBotao("Já resolvi", "btn btn-ghost btn-small", function () { dmRegistrar(o, (DM_TIPOS[o.tipo].nome) + ": " + o.titulo); }));

  card.appendChild(topo);
  card.appendChild(porque);
  card.appendChild(acoes);
  return card;
}

function dmAbrirLink(link) { window.open(link, "_blank", "noopener"); }
async function dmCopiar(t) {
  try { await navigator.clipboard.writeText(t); avisar("Texto copiado ✦"); }
  catch (e) { avisar("Não consegui copiar automaticamente"); }
}

async function dmRegistrar(o, label) {
  const registro = { kind: o.tipo, ref_id: String(o.ref), label: label, potential: o.valor, created_at: new Date().toISOString() };
  try {
    if (!dmSemTabela) {
      const cliente = await iniciarSupabase();
      const r = await cliente.from("growth_actions").insert(Object.assign({ company_id: await obterEmpresaId() }, {
        kind: registro.kind, ref_id: registro.ref_id, label: registro.label, potential: registro.potential
      })).select("id, kind, ref_id, label, potential, created_at").single();
      if (r.error) throw r.error;
      dmDados.acoes.unshift(r.data);
    } else {
      dmDados.acoes.unshift(registro);
    }
  } catch (e) {
    console.error(e);
    dmDados.acoes.unshift(registro);
  }
  avisar("✦ Ação registrada. A ARYA vai medir o resultado.");
  dmOps = dmCalcular(dmDados);
  dmDesenhar();
}

// Folha de promoção para estoque parado
function dmFolhaPromocao(o) {
  const folha = dmEl("dmFolha");
  let desconto = 15;
  const ate = new Date(Date.now() + 3 * DM_DIA).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  function texto(nome) {
    return "Oi" + (nome ? ", " + nome : "") + "! Separei uma condição especial para você aqui na " + (dmLoja || "empresa") + ": " +
      o.titulo + " com " + desconto + "% de desconto, só até " + ate + ". Quer que eu reserve o seu tamanho? ✨";
  }
  // Clientes que mais compraram (180 dias), com telefone
  const gasto = {};
  dmDados.vendas.forEach(function (v) { if (v.customer_id) gasto[v.customer_id] = (gasto[v.customer_id] || 0) + Number(v.total); });
  const pessoas = dmDados.clientes.filter(function (c) { return dmWhats(c.phone, "x"); })
    .sort(function (a, b) { return (gasto[b.id] || 0) - (gasto[a.id] || 0); }).slice(0, 15);

  folha.innerHTML = "";
  const h = document.createElement("h3");
  h.textContent = "Promoção: " + o.titulo;
  const sub = document.createElement("p");
  sub.className = "item-sub";
  sub.textContent = o.estoque + " peça(s) paradas. Mande para as clientes que mais compram ou poste no status.";
  const desc = document.createElement("div");
  desc.className = "dm-desc";
  desc.appendChild(document.createTextNode("Desconto:"));
  const area = document.createElement("textarea");
  [10, 15, 20, 30].forEach(function (p) {
    desc.appendChild(criarBotao(p + "%", p === desconto ? "ativo" : "", function () {
      desconto = p;
      desc.querySelectorAll("button").forEach(function (b) { b.classList.toggle("ativo", b.textContent === p + "%"); });
      area.value = texto("");
    }));
  });
  area.value = texto("");
  const acoesTopo = document.createElement("div");
  acoesTopo.className = "item-actions";
  acoesTopo.style.cssText = "justify-content:flex-start; margin-top:10px;";
  acoesTopo.appendChild(criarBotao("Copiar para status / Instagram", "btn btn-ghost btn-small", function () {
    dmCopiar(area.value.replace(/^Oi[^!]*! /, ""));
    dmRegistrar(o, "Promoção de " + o.titulo);
  }));
  const lista = document.createElement("div");
  lista.className = "dm-pessoas";
  let registrou = false;
  if (!pessoas.length) {
    const p = document.createElement("p");
    p.className = "item-sub";
    p.textContent = "Cadastre o telefone das clientes para mandar a promoção direto no WhatsApp.";
    lista.appendChild(p);
  }
  pessoas.forEach(function (c) {
    const linha = document.createElement("div");
    linha.className = "dm-pessoa";
    const info = document.createElement("div");
    info.innerHTML = "<b></b><small></small>";
    info.querySelector("b").textContent = c.name;
    info.querySelector("small").textContent = gasto[c.id] ? "Já comprou " + moeda(gasto[c.id]) : "Cliente cadastrada";
    linha.appendChild(info);
    linha.appendChild(criarBotao("Enviar", "btn btn-small", function () {
      const msg = area.value.replace(/^Oi[^!]*!/, "Oi, " + dmPrimeiro(c.name) + "!");
      dmAbrirLink(dmWhats(c.phone, msg));
      linha.classList.add("enviado");
      if (!registrou) { registrou = true; dmRegistrar(o, "Promoção de " + o.titulo); }
    }));
    lista.appendChild(linha);
  });
  const fechar = criarBotao("Fechar", "btn btn-ghost", function () { dmFolhaFundo.hidden = true; });
  fechar.style.cssText = "width:100%; margin-top:16px;";
  [h, sub, desc, area, acoesTopo, lista, fechar].forEach(function (el) { folha.appendChild(el); });
  dmFolhaFundo.hidden = false;
}

dmEl("dmMais").addEventListener("click", function () { dmLimite += 12; dmDesenhar(); });

async function abrirMesa(silencioso) {
  if (!silencioso) {
    dmEl("dmSub").textContent = "A ARYA está procurando o dinheiro escondido na sua empresa...";
    if (!dmDados) dmEl("dmLista").innerHTML = '<div class="dm-vazio" style="grid-column:1/-1;">Calculando...</div>';
  }
  try {
    dmDados = await dmCarregar();
    dmOps = dmCalcular(dmDados);
    dmDesenhar();
  } catch (e) {
    console.error("Dinheiro na mesa:", e);
    if (!silencioso) dmEl("dmLista").innerHTML = '<div class="dm-vazio" style="grid-column:1/-1;">Não foi possível calcular agora: ' + dmEsc(e.message || e) + "</div>";
  }
}

// Atualiza a chamada do Dashboard ao entrar e ao voltar para o Dashboard
iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) { dmDados = null; dmOps = []; dmTeaser.hidden = true; dmLoja = ""; return; }
    setTimeout(function () { abrirMesa(true); }, 2000);
  });
});
document.querySelectorAll('[data-view="dashboard"]').forEach(function (b) {
  b.addEventListener("click", function () { if (dmDados) abrirMesa(true); });
});
// FIM DA PARTE 38
// ===== PARTE 39: Assinatura da ARYA (R$ 49/mês) =====
const AS_FUNCAO = "arya-assinatura";
const estilo39 = document.createElement("style");
estilo39.textContent = `
  .as-faixa { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; border-radius: 14px; margin-bottom: 16px;
    background: var(--surface); border: 1px solid var(--border); font-size: 14px; }
  .as-faixa[hidden] { display: none; }
  .as-faixa.alerta { background: #000; color: #fff; border-color: #000; }
  .as-faixa b { font-weight: 600; }
  .as-faixa .btn { margin-left: auto; }
  .as-faixa.alerta .btn { background: #fff; color: #000; border-color: #fff; }

  .as-plano { position: relative; overflow: hidden; color: #fff; border-radius: var(--radius); padding: 30px; margin-bottom: 16px;
    background: radial-gradient(520px 280px at 100% 0%, rgba(255,255,255,.15), transparent 70%), #000;
    display: grid; grid-template-columns: 1.2fr 1fr; gap: 28px; }
  .as-selo { font-family: var(--font-brand); font-size: 12px; letter-spacing: .14em; color: #a1a1aa; }
  .as-preco { display: flex; align-items: baseline; gap: 8px; margin-top: 12px; }
  .as-preco strong { font-size: 58px; letter-spacing: -.045em; line-height: 1; }
  .as-preco span { color: #a1a1aa; font-size: 16px; }
  .as-status { display: inline-flex; align-items: center; gap: 8px; margin-top: 16px; padding: 7px 13px; border-radius: 999px; background: rgba(255,255,255,.1); font-size: 13.5px; font-weight: 500; }
  .as-status i { width: 8px; height: 8px; border-radius: 50%; background: var(--c, #a1a1aa); }
  .as-detalhe { color: #d4d4d8; font-size: 14px; margin-top: 12px; line-height: 1.5; }
  .as-inclui { list-style: none; display: grid; gap: 9px; font-size: 14px; color: #e4e4e7; align-content: start; }
  .as-inclui li { display: flex; gap: 10px; }
  .as-inclui li::before { content: "✦"; color: #fff; flex: none; }
  .as-form { display: grid; gap: 12px; max-width: 520px; }
  .as-form label { display: grid; gap: 6px; font-size: 13.5px; font-weight: 500; }
  .as-form input { height: 46px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); padding: 0 14px; font: inherit; font-size: 16px; }
  .as-form input:focus { outline: none; border-color: #000; box-shadow: 0 0 0 4px rgba(10,10,10,.08); }
  .as-acoes { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 4px; }
  .as-pagar { height: 52px; padding: 0 26px; border-radius: 14px; background: #000; color: #fff; font-weight: 600; font-size: 16px; }
  .as-pagar[disabled] { opacity: .5; }
  .as-msg { font-size: 13.5px; color: var(--muted); min-height: 18px; }
  .as-msg.erro { color: var(--danger); }
  .as-seguro { display: flex; gap: 8px; align-items: center; font-size: 12.5px; color: var(--muted); margin-top: 6px; }
  .as-cancelar { font-size: 13px; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; margin-top: 18px; }

  .as-trava { position: fixed; inset: 0; z-index: 190; background: #000; color: #fff; display: grid; place-items: center; padding: 24px; overflow-y: auto; }
  .as-trava[hidden] { display: none; }
  .as-trava-caixa { width: 100%; max-width: 460px; text-align: center; }
  .as-trava svg { width: 70px; color: #fff; margin: 0 auto 18px; display: block; }
  .as-trava h2 { font-size: 26px; letter-spacing: -.02em; }
  .as-trava p { color: #a1a1aa; margin-top: 10px; line-height: 1.55; font-size: 15px; }
  .as-trava .as-form { margin: 22px auto 0; text-align: left; }
  .as-trava .as-form label { color: #d4d4d8; }
  .as-trava .as-form input { background: #18181b; border-color: #3f3f46; color: #fff; }
  .as-trava .as-pagar { background: #fff; color: #000; width: 100%; }
  .as-trava .as-msg { color: #a1a1aa; text-align: center; }
  .as-trava .as-sair { margin-top: 18px; color: #a1a1aa; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; }

  @media (max-width: 860px) {
    .as-plano { grid-template-columns: 1fr; padding: 24px 20px; gap: 22px; }
    .as-preco strong { font-size: 46px; }
    .as-faixa .btn { margin-left: 0; }
  }
`;
document.head.appendChild(estilo39);

// ---------- Faixa de aviso no topo ----------
const asFaixa = document.createElement("div");
asFaixa.className = "as-faixa";
asFaixa.hidden = true;
const asMain = document.querySelector("main.main");
const asPrimeiraTela = asMain.querySelector(".view");
if (asPrimeiraTela) asPrimeiraTela.before(asFaixa); else asMain.prepend(asFaixa);

// ---------- Tela de Assinatura ----------
titulos.assinatura = "Assinatura";
const asView = document.createElement("section");
asView.className = "view";
asView.id = "view-assinatura";
asView.innerHTML = `
  <div class="as-plano">
    <div>
      <p class="as-selo">✦ ARYA COMPLETA</p>
      <div class="as-preco"><strong>R$ 49</strong><span>por mês</span></div>
      <div class="as-status" id="asStatus"><i></i><span>Carregando...</span></div>
      <p class="as-detalhe" id="asDetalhe"></p>
    </div>
    <ul class="as-inclui">
      <li>Tudo da ARYA, sem limite de produtos, clientes ou vendas</li>
      <li>Caixa rápido com código de barras</li>
      <li>ARYA Connect: e-commerce vendendo junto</li>
      <li>Dinheiro na mesa e ARYA Pulso</li>
      <li>Grade de tamanhos e cores, orçamentos e recibos</li>
      <li>Cancele quando quiser, sem multa</li>
    </ul>
  </div>
  <article class="card wide">
    <div class="card-head"><h2 id="asTituloForm">Assinar a ARYA</h2></div>
    <div class="as-form" id="asForm">
      <label>CPF ou CNPJ de quem vai pagar<input id="asDoc" inputmode="numeric" autocomplete="off" placeholder="Somente números" /></label>
      <label>WhatsApp (opcional)<input id="asFone" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999" /></label>
    </div>
    <div class="as-acoes" style="margin-top:14px;">
      <button class="as-pagar" id="asPagar" type="button">Assinar por R$ 49/mês</button>
      <button class="btn btn-ghost" id="asAtualizar" type="button">Já paguei · atualizar</button>
    </div>
    <p class="as-msg" id="asMsg"></p>
    <p class="as-seguro">🔒 O pagamento é feito numa página segura do Asaas: Pix, boleto ou cartão. A ARYA não vê nem guarda os dados do seu cartão.</p>
    <button class="as-cancelar" id="asCancelar" type="button" hidden>Cancelar assinatura</button>
  </article>
`;
asMain.appendChild(asView);

// ---------- Trava (quando o acesso está pausado) ----------
const asTrava = document.createElement("div");
asTrava.className = "as-trava";
asTrava.hidden = true;
asTrava.innerHTML = `
  <div class="as-trava-caixa">
    ${ARYA_SIMBOLO}
    <h2 id="asTravaTitulo">Seu teste grátis terminou</h2>
    <p id="asTravaTexto">Para continuar usando a ARYA, assine por R$ 49/mês. Todos os seus produtos, clientes e vendas estão guardados.</p>
    <div class="as-form">
      <label>CPF ou CNPJ de quem vai pagar<input id="asTravaDoc" inputmode="numeric" autocomplete="off" placeholder="Somente números" /></label>
      <button class="as-pagar" id="asTravaPagar" type="button">Assinar e liberar a ARYA</button>
      <button class="btn btn-ghost" id="asTravaAtualizar" type="button" style="background:transparent; color:#fff; border:1px solid #3f3f46; height:48px; border-radius:14px;">Já paguei · atualizar</button>
      <p class="as-msg" id="asTravaMsg"></p>
    </div>
    <button class="as-sair" id="asTravaSair" type="button">Sair da conta</button>
  </div>
`;
document.body.appendChild(asTrava);

// ---------- Menu ----------
const asNav = document.createElement("button");
asNav.type = "button";
asNav.className = "nav-item";
asNav.dataset.view = "assinatura";
asNav.innerHTML = '<span class="ico">✦</span>Assinatura';
const asNavCfg = document.querySelector('#navDesktop [data-view="configuracoes"]');
if (asNavCfg) asNavCfg.before(asNav); else document.getElementById("navDesktop").appendChild(asNav);
asNav.addEventListener("click", function () { mostrarTela("assinatura"); asAbrirTela(); });

const asMais = document.querySelector(".mais-painel");
if (asMais) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "mais-item";
  item.dataset.alvo = "assinatura";
  item.innerHTML = '<span class="ico">✦</span>Assinatura';
  item.addEventListener("click", function () {
    asNav.click();
    const tab = document.getElementById("tabMais");
    if (tab) tab.classList.add("active");
    const fundo = document.querySelector(".mais-fundo");
    if (fundo) fundo.hidden = true;
  });
  const cfg = asMais.querySelector('[data-alvo="configuracoes"]');
  if (cfg) cfg.before(item); else asMais.appendChild(item);
}

// ---------- Estado ----------
let asBilling = null;
let asSincronizou = false;
const AS_TOLERANCIA = 3; // dias depois do vencimento antes de pausar
const asEl = function (id) { return document.getElementById(id); };
function asData(d) { return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }); }
function asDiasAte(d) { return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000); }

function asSituacao(b) {
  if (!b) return { pode: true };
  if (b.status === "lifetime") return { pode: true, tipo: "vitalicio" };
  const agora = Date.now();
  const pagoAte = b.paid_until ? new Date(b.paid_until).getTime() : 0;
  const testeAte = new Date(b.trial_ends_at).getTime();
  if (pagoAte > agora) return { pode: true, tipo: b.status === "canceled" ? "cancelada" : "ativa", ate: b.paid_until };
  if (b.status === "trial" && testeAte > agora) return { pode: true, tipo: "teste", ate: b.trial_ends_at, dias: asDiasAte(b.trial_ends_at) };
  const limite = Math.max(pagoAte, b.status === "trial" || !pagoAte ? testeAte : 0) + AS_TOLERANCIA * 86400000;
  if (agora < limite) return { pode: true, tipo: "tolerancia", dias: Math.ceil((limite - agora) / 86400000) };
  return { pode: false, tipo: pagoAte ? "atrasada" : "teste-fim" };
}

async function asChamar(corpo) {
  const cliente = await iniciarSupabase();
  const r = await cliente.functions.invoke(AS_FUNCAO, { body: corpo });
  if (r.error) {
    let msg = r.error.message || "Erro na assinatura";
    try { const j = await r.error.context.json(); if (j && j.erro) msg = j.erro; } catch (e) { /* sem detalhe */ }
    throw new Error(msg);
  }
  if (r.data && r.data.ok === false) throw new Error(r.data.erro || "Erro na assinatura");
  return r.data;
}

async function asCarregar(sincronizar) {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("get_billing");
  if (r.error) { console.error("Assinatura:", r.error); return; }
  asBilling = Array.isArray(r.data) ? r.data[0] : r.data;
  if (sincronizar && asBilling && asBilling.asaas_subscription_id) {
    try { const s = await asChamar({ acao: "status" }); if (s.billing) asBilling = s.billing; } catch (e) { console.error(e); }
  }
  asAplicar();
}

function asAplicar() {
  const s = asSituacao(asBilling);
  // Faixa
  asFaixa.hidden = true;
  asFaixa.className = "as-faixa";
  asFaixa.innerHTML = "";
  let texto = "";
  if (s.tipo === "teste" && s.dias <= 10) texto = "✦ Teste grátis: faltam <b>" + s.dias + " dia(s)</b>. Assine para não perder o acesso.";
  if (s.tipo === "tolerancia") { texto = "Pagamento pendente. A ARYA pausa em <b>" + s.dias + " dia(s)</b>. Seus dados continuam guardados."; asFaixa.classList.add("alerta"); }
  if (texto && !asView.classList.contains("active")) {
    const sp = document.createElement("span");
    sp.innerHTML = texto;
    asFaixa.appendChild(sp);
    asFaixa.appendChild(criarBotao(s.tipo === "tolerancia" ? "Pagar agora" : "Ver plano", "btn btn-small", function () { asNav.click(); }));
    asFaixa.hidden = false;
  }
  // Trava
  asTrava.hidden = s.pode;
  if (!s.pode) {
    asEl("asTravaTitulo").textContent = s.tipo === "atrasada" ? "Sua assinatura está pausada" : "Seu teste grátis terminou";
    asEl("asTravaTexto").textContent = s.tipo === "atrasada"
      ? "Não encontramos o pagamento deste mês. Pague para liberar a ARYA na hora. Todos os seus dados estão guardados."
      : "Para continuar usando a ARYA, assine por R$ 49/mês. Todos os seus produtos, clientes e vendas estão guardados.";
    asEl("asTravaPagar").textContent = asBilling && asBilling.last_payment_url ? "Pagar e liberar a ARYA" : "Assinar e liberar a ARYA";
    asEl("asTravaDoc").parentElement.hidden = Boolean(asBilling && asBilling.asaas_customer_id && asBilling.status !== "canceled");
  }
  asDesenharTela();
}

function asDesenharTela() {
  const b = asBilling;
  if (!b) return;
  const s = asSituacao(b);
  const st = asEl("asStatus");
  const mapa = {
    vitalicio: ["Acesso de fundadora ✦", "#ffffff"],
    ativa: ["Assinatura ativa", "#4ade80"],
    cancelada: ["Cancelada · acesso até o fim do período", "#fbbf24"],
    teste: ["Teste grátis", "#ffffff"],
    tolerancia: ["Pagamento pendente", "#fbbf24"],
    atrasada: ["Pausada por falta de pagamento", "#f87171"],
    "teste-fim": ["Teste grátis encerrado", "#f87171"]
  };
  const m = mapa[s.tipo] || ["—", "#a1a1aa"];
  st.style.setProperty("--c", m[1]);
  st.querySelector("span").textContent = m[0];
  let det = "";
  if (s.tipo === "teste") det = "Seu teste grátis vai até " + asData(b.trial_ends_at) + ": faltam " + s.dias + " dia(s). Se assinar agora, a primeira cobrança só vence no fim do teste.";
  if (s.tipo === "ativa") det = "Pago até " + asData(b.paid_until) + ". A próxima cobrança chega por e-mail e no seu WhatsApp.";
  if (s.tipo === "cancelada") det = "Você continua com acesso até " + asData(b.paid_until) + ".";
  if (s.tipo === "tolerancia" || s.tipo === "atrasada") det = "Pague a cobrança pendente para continuar. Assim que o Asaas confirmar, a ARYA libera sozinha.";
  if (s.tipo === "teste-fim") det = "Assine para voltar a usar. Nenhum dado foi apagado.";
  if (s.tipo === "vitalicio") det = "Esta conta tem acesso liberado para sempre.";
  asEl("asDetalhe").textContent = det;

  const temAssinatura = Boolean(b.asaas_subscription_id) && b.status !== "canceled";
  asEl("asForm").hidden = Boolean(b.asaas_customer_id) && temAssinatura;
  asEl("asTituloForm").textContent = temAssinatura ? "Sua assinatura" : "Assinar a ARYA";
  const pagar = asEl("asPagar");
  pagar.hidden = s.tipo === "vitalicio" || (temAssinatura && !b.last_payment_url);
  pagar.textContent = temAssinatura ? "Pagar cobrança pendente" : "Assinar por R$ 49/mês";
  asEl("asAtualizar").hidden = !temAssinatura;
  asEl("asCancelar").hidden = !temAssinatura;
}

async function asAssinar(docInput, msgEl, botao) {
  msgEl.className = "as-msg";
  msgEl.textContent = "";
  const precisaDoc = !(asBilling && asBilling.asaas_customer_id && asBilling.status !== "canceled");
  const doc = docInput ? docInput.value.replace(/\D/g, "") : "";
  if (precisaDoc && doc.length !== 11 && doc.length !== 14) {
    msgEl.className = "as-msg erro";
    msgEl.textContent = "Digite o CPF (11 números) ou o CNPJ (14 números) de quem vai pagar.";
    return;
  }
  // Abre a janela antes (o iPhone bloqueia janelas abertas depois de esperar)
  const janela = window.open("", "_blank");
  botao.disabled = true;
  const textoOriginal = botao.textContent;
  botao.textContent = "Preparando o pagamento...";
  try {
    const r = await asChamar({ acao: "assinar", cpfCnpj: doc, telefone: asEl("asFone") ? asEl("asFone").value : "" });
    if (r.billing) asBilling = r.billing;
    if (r.url) {
      if (janela) janela.location.href = r.url; else window.location.href = r.url;
      msgEl.textContent = "✦ Abrimos a página de pagamento. Depois de pagar, volte aqui e toque em \"Já paguei · atualizar\".";
    } else {
      if (janela) janela.close();
      msgEl.textContent = r.info || "Tudo certo ✦";
    }
    asAplicar();
  } catch (e) {
    if (janela) janela.close();
    msgEl.className = "as-msg erro";
    msgEl.textContent = e.message || String(e);
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

async function asAtualizarAgora(msgEl, botao) {
  msgEl.className = "as-msg";
  botao.disabled = true;
  msgEl.textContent = "Conferindo o pagamento...";
  try {
    const r = await asChamar({ acao: "status" });
    if (r.billing) asBilling = r.billing;
    asAplicar();
    const s = asSituacao(asBilling);
    msgEl.textContent = s.tipo === "ativa" ? "✦ Pagamento confirmado! A ARYA está liberada." : "Ainda não recebemos a confirmação. Pix costuma cair em segundos; boleto pode levar até 3 dias úteis.";
  } catch (e) {
    msgEl.className = "as-msg erro";
    msgEl.textContent = e.message || String(e);
  } finally {
    botao.disabled = false;
  }
}

asEl("asPagar").addEventListener("click", function () { asAssinar(asEl("asDoc"), asEl("asMsg"), asEl("asPagar")); });
asEl("asAtualizar").addEventListener("click", function () { asAtualizarAgora(asEl("asMsg"), asEl("asAtualizar")); });
asEl("asTravaPagar").addEventListener("click", function () { asAssinar(asEl("asTravaDoc"), asEl("asTravaMsg"), asEl("asTravaPagar")); });
asEl("asTravaAtualizar").addEventListener("click", function () { asAtualizarAgora(asEl("asTravaMsg"), asEl("asTravaAtualizar")); });
asEl("asTravaSair").addEventListener("click", async function () {
  const cliente = await iniciarSupabase();
  await cliente.auth.signOut();
  asTrava.hidden = true;
});

let asConfirmarCancelar = false;
asEl("asCancelar").addEventListener("click", async function () {
  const b = asEl("asCancelar");
  if (!asConfirmarCancelar) {
    asConfirmarCancelar = true;
    b.textContent = "Tem certeza? Toque de novo para cancelar";
    setTimeout(function () { asConfirmarCancelar = false; b.textContent = "Cancelar assinatura"; }, 5000);
    return;
  }
  asConfirmarCancelar = false;
  b.textContent = "Cancelando...";
  try {
    const r = await asChamar({ acao: "cancelar" });
    if (r.billing) asBilling = r.billing;
    asAplicar();
    asEl("asMsg").textContent = "Assinatura cancelada. Nenhuma nova cobrança será feita.";
  } catch (e) {
    asEl("asMsg").className = "as-msg erro";
    asEl("asMsg").textContent = e.message || String(e);
  } finally {
    b.textContent = "Cancelar assinatura";
  }
});

async function asAbrirTela() {
  asFaixa.hidden = true;
  await asCarregar(true);
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) { asBilling = null; asSincronizou = false; asTrava.hidden = true; asFaixa.hidden = true; return; }
    if (!asSincronizou) { asSincronizou = true; setTimeout(function () { asCarregar(true); }, 1200); }
  });
});
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && asBilling && !asSituacao(asBilling).pode) asCarregar(true);
});
// FIM DA PARTE 39
// ===== PARTE 39b: esconde campos que não são usados na Assinatura =====
const estilo39b = document.createElement("style");
estilo39b.textContent = ".as-form[hidden], .as-form label[hidden], .as-pagar[hidden], #asAtualizar[hidden], .as-cancelar[hidden] { display: none !important; }";
document.head.appendChild(estilo39b);
// FIM DA PARTE 39b
// ===== PARTE 40: Assinatura em destaque (bonita e interativa) =====
const estilo40 = document.createElement("style");
estilo40.textContent = `
  /* Selo no menu lateral */
  .ap-selo { display: flex; align-items: center; gap: 10px; width: calc(100% - 24px); margin: 10px 12px 0; padding: 11px 12px; border-radius: 14px;
    background: #000; color: #fff; text-align: left; transition: transform .2s ease; }
  .ap-selo:hover { transform: translateY(-1px); }
  .ap-selo[hidden] { display: none; }
  .ap-selo-anel { position: relative; width: 34px; height: 34px; flex: none; }
  .ap-selo-anel svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .ap-selo-anel circle { fill: none; stroke-width: 4; }
  .ap-selo-anel .f { stroke: #3f3f46; }
  .ap-selo-anel .c { stroke: #fff; stroke-linecap: round; stroke-dasharray: 87.96; transition: stroke-dashoffset 1s ease; }
  .ap-selo-anel b { position: absolute; inset: 0; display: grid; place-items: center; font-size: 11px; }
  .ap-selo p { font-size: 12.5px; font-weight: 600; line-height: 1.25; }
  .ap-selo small { display: block; font-size: 11px; color: #a1a1aa; font-weight: 400; }

  /* Cartão no Dashboard */
  .ap-dash { display: flex; align-items: center; gap: 18px; padding: 18px 22px; border-radius: var(--radius); margin-bottom: 16px;
    background: var(--surface); border: 1px solid var(--border); }
  .ap-dash[hidden] { display: none; }
  .ap-dash-anel { position: relative; width: 64px; height: 64px; flex: none; }
  .ap-dash-anel svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .ap-dash-anel circle { fill: none; stroke-width: 6; }
  .ap-dash-anel .f { stroke: var(--surface-2); }
  .ap-dash-anel .c { stroke: #000; stroke-linecap: round; stroke-dasharray: 175.9; transition: stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1); }
  .ap-dash-anel div { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
  .ap-dash-anel strong { font-size: 19px; line-height: 1; }
  .ap-dash-anel span { font-size: 9.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
  .ap-dash-txt { flex: 1; min-width: 0; }
  .ap-dash-txt b { display: block; font-size: 15.5px; }
  .ap-dash-txt p { color: var(--muted); font-size: 13.5px; margin-top: 2px; }

  /* Jornada */
  .ap-jornada { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; margin-bottom: 16px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 22px 10px; position: relative; }
  .ap-passo { text-align: center; padding: 0 12px; position: relative; }
  .ap-passo::before { content: ""; position: absolute; top: 15px; left: -50%; width: 100%; height: 2px; background: var(--border); z-index: 0; }
  .ap-passo:first-child::before { display: none; }
  .ap-passo.feito::before { background: #000; }
  .ap-bola { position: relative; z-index: 1; width: 32px; height: 32px; border-radius: 50%; margin: 0 auto 10px; display: grid; place-items: center;
    background: var(--surface); border: 2px solid var(--border); font-size: 13px; font-weight: 700; color: var(--muted); }
  .ap-passo.feito .ap-bola { background: #000; border-color: #000; color: #fff; }
  .ap-passo.agora .ap-bola { border-color: #000; color: #000; box-shadow: 0 0 0 6px rgba(0,0,0,.06); animation: ap-pulsa 2s ease-in-out infinite; }
  @keyframes ap-pulsa { 50% { box-shadow: 0 0 0 10px rgba(0,0,0,.03); } }
  .ap-passo b { display: block; font-size: 14px; }
  .ap-passo span { font-size: 12.5px; color: var(--muted); }

  /* Valor */
  .ap-valor { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .ap-v { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 16px; animation: ap-entra .5s ease backwards; }
  .ap-v:nth-child(2) { animation-delay: .06s; } .ap-v:nth-child(3) { animation-delay: .12s; } .ap-v:nth-child(4) { animation-delay: .18s; }
  @keyframes ap-entra { from { opacity: 0; transform: translateY(10px); } }
  .ap-v.preto { background: #000; color: #fff; border-color: #000; }
  .ap-v small { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; color: var(--muted); }
  .ap-v.preto small { color: #a1a1aa; }
  .ap-v strong { display: block; font-size: 24px; letter-spacing: -.03em; margin-top: 6px; font-variant-numeric: tabular-nums; }
  .ap-v p { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
  .ap-v.preto p { color: #a1a1aa; }

  /* Calculadora */
  .ap-calc { margin-bottom: 16px; }
  .ap-calc-linha { display: grid; grid-template-columns: 1fr auto; gap: 18px; align-items: center; }
  .ap-calc input[type=range] { width: 100%; accent-color: #000; height: 28px; }
  .ap-calc-res { text-align: right; }
  .ap-calc-res strong { display: block; font-size: 30px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .ap-calc-res span { font-size: 12.5px; color: var(--muted); }
  .ap-calc p.item-sub b { color: var(--text); }

  /* Formas de pagamento */
  .ap-metodos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 14px 0 4px; max-width: 640px; }
  .ap-metodo { text-align: left; padding: 14px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); transition: border-color .2s ease, transform .15s ease; }
  .ap-metodo:hover { transform: translateY(-1px); }
  .ap-metodo.ativo { border-color: #000; box-shadow: 0 0 0 1px #000; }
  .ap-metodo i { font-style: normal; font-size: 20px; display: block; }
  .ap-metodo b { display: block; font-size: 14px; margin-top: 6px; }
  .ap-metodo span { font-size: 12px; color: var(--muted); }

  /* Perguntas */
  .ap-faq details { border-bottom: 1px solid var(--border); padding: 14px 2px; }
  .ap-faq details:last-child { border-bottom: 0; }
  .ap-faq summary { cursor: pointer; font-weight: 500; font-size: 14.5px; list-style: none; display: flex; justify-content: space-between; gap: 10px; }
  .ap-faq summary::-webkit-details-marker { display: none; }
  .ap-faq summary::after { content: "+"; font-size: 18px; line-height: 1; transition: transform .2s ease; }
  .ap-faq details[open] summary::after { transform: rotate(45deg); }
  .ap-faq p { color: var(--muted); font-size: 14px; line-height: 1.55; margin-top: 8px; }

  @media (max-width: 860px) {
    .ap-valor { grid-template-columns: 1fr 1fr; }
    .ap-metodos { gap: 6px; }
    .ap-metodo { padding: 10px 8px; text-align: center; }
    .ap-metodo i { font-size: 17px; }
    .ap-metodo b { font-size: 13px; margin-top: 4px; }
    .ap-metodo span { font-size: 10.5px; display: block; line-height: 1.3; }
    .ap-jornada { padding: 18px 4px; }
    .ap-passo { padding: 0 4px; }
    .ap-passo b { font-size: 12.5px; }
    .ap-passo span { font-size: 11px; }
    .ap-dash { padding: 16px; gap: 14px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ap-passo.agora .ap-bola, .ap-v { animation: none; }
  }
`;
document.head.appendChild(estilo40);

// ---------- Selo no menu lateral ----------
const apSelo = document.createElement("button");
apSelo.type = "button";
apSelo.className = "ap-selo";
apSelo.hidden = true;
apSelo.innerHTML = '<span class="ap-selo-anel"><svg viewBox="0 0 34 34"><circle class="f" cx="17" cy="17" r="14"/><circle class="c" id="apSeloArco" cx="17" cy="17" r="14"/></svg><b id="apSeloNum">✦</b></span><p id="apSeloTxt">ARYA Completa<small>R$ 49/mês</small></p>';
const apRodape = document.getElementById("assinaturaMenu") || document.querySelector(".sidebar-foot");
if (apRodape) apRodape.after(apSelo);
apSelo.addEventListener("click", function () { asNav.click(); });

// ---------- Cartão no Dashboard ----------
const apDash = document.createElement("div");
apDash.className = "ap-dash";
apDash.hidden = true;
apDash.innerHTML = `
  <div class="ap-dash-anel"><svg viewBox="0 0 64 64"><circle class="f" cx="32" cy="32" r="28"/><circle class="c" id="apDashArco" cx="32" cy="32" r="28"/></svg>
    <div><strong id="apDashNum">30</strong><span>dias</span></div></div>
  <div class="ap-dash-txt"><b id="apDashTitulo">Teste grátis</b><p id="apDashTexto"></p></div>
`;
const apDashBotao = criarBotao("Ver plano", "btn btn-small", function () { asNav.click(); });
apDash.appendChild(apDashBotao);
const apHero = document.getElementById("dashHero");
if (apHero) apHero.after(apDash); else document.getElementById("view-dashboard").prepend(apDash);

// ---------- Novas partes da tela de Assinatura ----------
const apPlano = asView.querySelector(".as-plano");
const apJornada = document.createElement("div");
apJornada.className = "ap-jornada";
apJornada.innerHTML = `
  <div class="ap-passo" id="apP1"><div class="ap-bola">1</div><b>Teste grátis</b><span id="apP1t">30 dias para usar tudo</span></div>
  <div class="ap-passo" id="apP2"><div class="ap-bola">2</div><b>Primeira cobrança</b><span id="apP2t">no fim do teste</span></div>
  <div class="ap-passo" id="apP3"><div class="ap-bola">3</div><b>Todo mês</b><span id="apP3t">R$ 49, cancele quando quiser</span></div>
`;
apPlano.after(apJornada);

const apValor = document.createElement("div");
apValor.className = "ap-valor";
apValor.innerHTML = `
  <div class="ap-v preto"><small>Custa por dia</small><strong>R$ 1,63</strong><p>menos que um café</p></div>
  <div class="ap-v"><small>Vendido com a ARYA</small><strong id="apVendido">—</strong><p>nos últimos 30 dias</p></div>
  <div class="ap-v"><small>Dinheiro na mesa</small><strong id="apMesa">—</strong><p>encontrado na sua empresa</p></div>
  <div class="ap-v"><small>A ARYA custa</small><strong id="apPct">—</strong><p id="apPctTxt">do que você vendeu</p></div>
`;
apJornada.after(apValor);

const apCalc = document.createElement("article");
apCalc.className = "card ap-calc";
apCalc.innerHTML = `
  <div class="card-head"><h2>Quanto custa cada venda?</h2></div>
  <div class="ap-calc-linha">
    <div>
      <p class="item-sub" style="margin-bottom:6px;">Arraste: quantas vendas a sua empresa faz por dia? <b id="apCalcN">5</b></p>
      <input type="range" id="apCalcR" min="1" max="60" value="5" aria-label="Vendas por dia" />
    </div>
    <div class="ap-calc-res"><strong id="apCalcV">R$ 0,33</strong><span>por venda</span></div>
  </div>
`;
apValor.after(apCalc);
function apCalcular() {
  const n = Number(dmElSeguro("apCalcR").value);
  dmElSeguro("apCalcN").textContent = n;
  dmElSeguro("apCalcV").textContent = moeda(49 / (n * 30));
}
function dmElSeguro(id) { return document.getElementById(id); }
dmElSeguro("apCalcR").addEventListener("input", apCalcular);
apCalcular();

// Formas de pagamento (dentro do cartão do formulário)
const apMetodos = document.createElement("div");
apMetodos.className = "ap-metodos";
[["⚡", "Pix", "Libera na hora"], ["▤", "Boleto", "Até 3 dias úteis"], ["▭", "Cartão", "Cobra sozinho todo mês"]].forEach(function (m, i) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ap-metodo" + (i === 0 ? " ativo" : "");
  b.innerHTML = "<i>" + m[0] + "</i><b>" + m[1] + "</b><span>" + m[2] + "</span>";
  b.addEventListener("click", function () {
    apMetodos.querySelectorAll(".ap-metodo").forEach(function (x) { x.classList.toggle("ativo", x === b); });
  });
  apMetodos.appendChild(b);
});
const apFormCard = asEl("asForm").closest(".card");
apFormCard.querySelector(".card-head").after(apMetodos);
const apDica = document.createElement("p");
apDica.className = "item-sub";
apDica.style.margin = "0 0 14px";
apDica.textContent = "Você escolhe a forma de pagamento na página segura do Asaas.";
apMetodos.after(apDica);

const apFaq = document.createElement("article");
apFaq.className = "card ap-faq";
apFaq.style.marginTop = "16px";
apFaq.innerHTML = `
  <div class="card-head"><h2>Dúvidas sobre a assinatura</h2></div>
  <details><summary>Posso cancelar quando quiser?</summary><p>Sim, sem multa. Toque em "Cancelar assinatura" nesta tela. Você continua usando até o fim do mês que já pagou.</p></details>
  <details><summary>Se eu assinar agora, pago agora?</summary><p>Não. Se você ainda estiver no teste grátis, a primeira cobrança só vence no último dia do teste. Você não perde nenhum dia grátis.</p></details>
  <details><summary>O que acontece se eu esquecer de pagar?</summary><p>A ARYA avisa você e espera 3 dias. Depois disso, o acesso fica pausado até o pagamento. Nenhum produto, cliente ou venda é apagado.</p></details>
  <details><summary>Meus dados de pagamento ficam na ARYA?</summary><p>Não. O pagamento é feito na página segura do Asaas, uma empresa de pagamentos autorizada pelo Banco Central. A ARYA nunca vê nem guarda os dados do seu cartão.</p></details>
  <details><summary>Preciso de CNPJ para assinar?</summary><p>Não. Pode assinar com CPF ou CNPJ de quem vai pagar.</p></details>
`;
apFormCard.after(apFaq);

// ---------- Atualização ----------
let apValorCarregado = false;
async function apCarregarValor() {
  if (apValorCarregado) return;
  apValorCarregado = true;
  try {
    const cliente = await iniciarSupabase();
    const desde = new Date(Date.now() - 30 * 86400000).toISOString();
    const r = await cliente.from("sales").select("total, status").gte("created_at", desde);
    if (r.error) throw r.error;
    const total = (r.data || []).filter(function (v) { return v.status !== "cancelled"; }).reduce(function (s, v) { return s + Number(v.total); }, 0);
    if (typeof contarAte === "function") contarAte(dmElSeguro("apVendido"), total, true); else dmElSeguro("apVendido").textContent = moeda(total);
    dmElSeguro("apPct").textContent = total > 0 ? (Math.max(0.1, Math.round(49 / total * 1000) / 10)).toLocaleString("pt-BR") + "%" : "—";
    dmElSeguro("apPctTxt").textContent = total > 0 ? "do que você vendeu em 30 dias" : "registre vendas para calcular";
    let mesa = 0;
    if (typeof dmOps !== "undefined" && dmOps.length) mesa = dmOps.filter(function (o) { return !o.feito; }).reduce(function (s, o) { return s + o.valor; }, 0);
    else if (typeof dmCarregar === "function") {
      const d = await dmCarregar();
      mesa = dmCalcular(d).filter(function (o) { return !o.feito; }).reduce(function (s, o) { return s + o.valor; }, 0);
    }
    if (typeof contarAte === "function") contarAte(dmElSeguro("apMesa"), mesa, true); else dmElSeguro("apMesa").textContent = moeda(mesa);
  } catch (e) {
    console.error("Assinatura (valor):", e);
    apValorCarregado = false;
  }
}

function apAtualizar() {
  const b = asBilling;
  if (!b) return;
  const s = asSituacao(b);
  const dia = 86400000;

  // Selo do menu
  const arco = dmElSeguro("apSeloArco");
  let fracao = 1, num = "✦", titulo = "ARYA Completa", sub = "Assinatura ativa";
  if (s.tipo === "teste") {
    fracao = Math.max(0, Math.min(1, s.dias / 30));
    num = String(s.dias);
    titulo = "Teste grátis";
    sub = "faltam " + s.dias + " dia(s) · assinar";
  } else if (s.tipo === "tolerancia") { fracao = 0.1; num = "!"; titulo = "Pagamento pendente"; sub = "toque para pagar"; }
  else if (s.tipo === "cancelada") { num = "✓"; titulo = "Cancelada"; sub = "acesso até " + new Date(b.paid_until).toLocaleDateString("pt-BR"); }
  else if (s.tipo === "vitalicio") { num = "∞"; titulo = "Acesso de fundadora"; sub = "liberado para sempre"; }
  else if (s.tipo === "ativa") { num = "✓"; sub = "ativa até " + new Date(b.paid_until).toLocaleDateString("pt-BR"); }
  arco.style.strokeDashoffset = String(87.96 * (1 - fracao));
  dmElSeguro("apSeloNum").textContent = num;
  dmElSeguro("apSeloTxt").innerHTML = "";
  dmElSeguro("apSeloTxt").appendChild(document.createTextNode(titulo));
  const sm = document.createElement("small");
  sm.textContent = sub;
  dmElSeguro("apSeloTxt").appendChild(sm);
  apSelo.hidden = false;

  // Cartão do Dashboard: aparece no teste e quando falta pagar
  const mostrarDash = s.tipo === "teste" || s.tipo === "tolerancia";
  apDash.hidden = !mostrarDash;
  if (mostrarDash) {
    const darco = dmElSeguro("apDashArco");
    darco.style.strokeDashoffset = "175.9";
    const f = s.tipo === "teste" ? Math.max(0, Math.min(1, s.dias / 30)) : 0.1;
    requestAnimationFrame(function () { requestAnimationFrame(function () { darco.style.strokeDashoffset = String(175.9 * (1 - f)); }); });
    dmElSeguro("apDashNum").textContent = s.tipo === "teste" ? s.dias : s.dias;
    dmElSeguro("apDashTitulo").textContent = s.tipo === "teste" ? "✦ Seu teste grátis da ARYA" : "Pagamento pendente";
    dmElSeguro("apDashTexto").textContent = s.tipo === "teste"
      ? "Assine agora e só pague em " + new Date(b.trial_ends_at).toLocaleDateString("pt-BR") + ". Você não perde nenhum dia grátis."
      : "Pague para não pausar a ARYA. Seus dados estão guardados.";
    apDashBotao.textContent = s.tipo === "teste" ? "Ver plano" : "Pagar agora";
  }

  // Jornada
  const p1 = dmElSeguro("apP1"), p2 = dmElSeguro("apP2"), p3 = dmElSeguro("apP3");
  [p1, p2, p3].forEach(function (p) { p.classList.remove("feito", "agora"); });
  const fimTeste = new Date(b.trial_ends_at);
  const diaCobranca = fimTeste.getDate();
  dmElSeguro("apP1t").textContent = s.tipo === "teste" ? "faltam " + s.dias + " dia(s)" : "concluído";
  dmElSeguro("apP2t").textContent = fimTeste.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) + " · R$ 49";
  dmElSeguro("apP3t").textContent = "todo dia " + diaCobranca + " · cancele quando quiser";
  if (s.tipo === "teste") { p1.classList.add("agora"); }
  else if (s.tipo === "ativa" || s.tipo === "vitalicio") { p1.classList.add("feito"); p2.classList.add("feito"); p3.classList.add("feito", "agora"); }
  else { p1.classList.add("feito"); p2.classList.add("agora"); }

  if (asView.classList.contains("active")) apCarregarValor();
}

// A tela de Assinatura passa a atualizar também as partes novas
function asDesenharTela() {
  const b = asBilling;
  if (!b) return;
  const s = asSituacao(b);
  const st = asEl("asStatus");
  const mapa = {
    vitalicio: ["Acesso de fundadora ✦", "#ffffff"],
    ativa: ["Assinatura ativa", "#4ade80"],
    cancelada: ["Cancelada · acesso até o fim do período", "#fbbf24"],
    teste: ["Teste grátis", "#ffffff"],
    tolerancia: ["Pagamento pendente", "#fbbf24"],
    atrasada: ["Pausada por falta de pagamento", "#f87171"],
    "teste-fim": ["Teste grátis encerrado", "#f87171"]
  };
  const m = mapa[s.tipo] || ["—", "#a1a1aa"];
  st.style.setProperty("--c", m[1]);
  st.querySelector("span").textContent = m[0];
  let det = "";
  if (s.tipo === "teste") det = "Seu teste grátis vai até " + asData(b.trial_ends_at) + ": faltam " + s.dias + " dia(s). Se assinar agora, a primeira cobrança só vence no fim do teste.";
  if (s.tipo === "ativa") det = "Pago até " + asData(b.paid_until) + ". A próxima cobrança chega por e-mail e no seu WhatsApp.";
  if (s.tipo === "cancelada") det = "Você continua com acesso até " + asData(b.paid_until) + ".";
  if (s.tipo === "tolerancia" || s.tipo === "atrasada") det = "Pague a cobrança pendente para continuar. Assim que o Asaas confirmar, a ARYA libera sozinha.";
  if (s.tipo === "teste-fim") det = "Assine para voltar a usar. Nenhum dado foi apagado.";
  if (s.tipo === "vitalicio") det = "Esta conta tem acesso liberado para sempre.";
  asEl("asDetalhe").textContent = det;

  const temAssinatura = Boolean(b.asaas_subscription_id) && b.status !== "canceled";
  asEl("asForm").hidden = Boolean(b.asaas_customer_id) && temAssinatura;
  apMetodos.hidden = temAssinatura && !b.last_payment_url;
  apDica.hidden = apMetodos.hidden;
  asEl("asTituloForm").textContent = temAssinatura ? "Sua assinatura" : "Assinar a ARYA";
  const pagar = asEl("asPagar");
  pagar.hidden = s.tipo === "vitalicio" || (temAssinatura && !b.last_payment_url);
  pagar.textContent = temAssinatura ? "Pagar cobrança pendente" : (s.tipo === "teste" ? "Assinar agora · pagar só em " + new Date(b.trial_ends_at).toLocaleDateString("pt-BR") : "Assinar por R$ 49/mês");
  asEl("asAtualizar").hidden = !temAssinatura;
  asEl("asCancelar").hidden = !temAssinatura;
  apAtualizar();
}
const estilo40b = document.createElement("style");
estilo40b.textContent = ".ap-metodos[hidden], .ap-dash[hidden], .ap-selo[hidden] { display: none !important; }";
document.head.appendChild(estilo40b);

asNav.addEventListener("click", function () { apValorCarregado = false; });
if (asBilling) asDesenharTela();
// FIM DA PARTE 40
// ===== PARTE 41: Pix direto para a fundadora + Painel da fundadora =====
const estilo41 = document.createElement("style");
estilo41.textContent = `
  .px-painel { display: grid; grid-template-columns: 220px 1fr; gap: 22px; align-items: center; padding: 18px; border-radius: 18px;
    background: var(--surface-2); margin-bottom: 14px; max-width: 760px; animation: ap-entra .4s ease; }
  .px-painel[hidden] { display: none !important; }
  .px-qr { width: 220px; height: 220px; border-radius: 14px; background: #fff; display: grid; place-items: center; overflow: hidden; border: 1px solid var(--border); }
  .px-qr img { width: 100%; height: 100%; image-rendering: pixelated; }
  .px-qr span { font-size: 12px; color: var(--muted); padding: 16px; text-align: center; }
  .px-info small { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; color: var(--muted); }
  .px-valor { font-size: 34px; font-weight: 600; letter-spacing: -.03em; margin: 2px 0 6px; }
  .px-para { font-size: 13.5px; color: var(--muted); }
  .px-para b { color: var(--text); }
  .px-cola { display: flex; gap: 8px; margin-top: 12px; }
  .px-cola input { flex: 1; min-width: 0; height: 42px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); padding: 0 10px; font: inherit; font-size: 12px; color: var(--muted); }
  .px-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; align-items: center; }
  .px-msg { font-size: 13px; color: var(--muted); margin-top: 8px; min-height: 16px; }
  .px-passos { margin: 10px 0 0 18px; font-size: 13px; color: var(--muted); display: grid; gap: 3px; }
  .as-trava .px-painel { background: #18181b; grid-template-columns: 1fr; justify-items: center; text-align: center; color: #fff; max-width: 420px; margin: 20px auto 0; }
  .as-trava .px-qr { width: 200px; height: 200px; }
  .as-trava .px-cola input { background: #000; border-color: #3f3f46; }
  .as-trava .px-para, .as-trava .px-msg, .as-trava .px-passos { color: #a1a1aa; }
  .as-trava .px-para b { color: #fff; }
  .as-trava .px-cola, .as-trava .px-acoes { justify-content: center; width: 100%; }
  .px-outra { margin-top: 14px; font-size: 13.5px; color: #a1a1aa; text-decoration: underline; text-underline-offset: 3px; }
  .ap-metodo[hidden], .nav-item[hidden], .mais-item[hidden] { display: none !important; }

  .fd-hero { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .fd-num { border-radius: 18px; padding: 18px; background: var(--surface); border: 1px solid var(--border); }
  .fd-num.preto { background: radial-gradient(300px 160px at 100% 0%, rgba(255,255,255,.15), transparent 70%), #000; color: #fff; border-color: #000; }
  .fd-num small { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 600; color: var(--muted); }
  .fd-num.preto small { color: #a1a1aa; }
  .fd-num strong { display: block; font-size: 28px; letter-spacing: -.03em; margin-top: 6px; font-variant-numeric: tabular-nums; }
  .fd-num p { font-size: 12.5px; color: var(--muted); }
  .fd-num.preto p { color: #a1a1aa; }
  .fd-aviso { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; padding: 16px; border-radius: 16px; border: 1px solid #000; margin-bottom: 10px; animation: ap-entra .35s ease; }
  .fd-aviso .fd-ic { width: 42px; height: 42px; border-radius: 12px; background: #000; color: #fff; display: grid; place-items: center; font-size: 18px; flex: none; }
  .fd-aviso div.fd-txt { flex: 1; min-width: 180px; }
  .fd-aviso b { display: block; font-size: 15px; }
  .fd-aviso span { font-size: 13px; color: var(--muted); }
  .fd-loja { display: flex; align-items: center; gap: 12px; padding: 13px 2px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
  .fd-loja:last-child { border-bottom: 0; }
  .fd-loja .fd-txt { flex: 1; min-width: 160px; }
  .fd-loja b { display: block; font-size: 14.5px; }
  .fd-loja span { font-size: 12.5px; color: var(--muted); }
  .fd-chip { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: var(--surface-2); white-space: nowrap; }
  .fd-chip.ok { background: #000; color: #fff; }
  .fd-chip.alerta { background: #fee2e2; color: #991b1b; }
  @media (max-width: 860px) {
    .px-painel { grid-template-columns: 1fr; justify-items: center; text-align: center; }
    .px-cola, .px-acoes { justify-content: center; width: 100%; }
    .fd-hero { grid-template-columns: 1fr 1fr; }
  }
`;
document.head.appendChild(estilo41);

// ---------- Pix: código "copia e cola" (padrão do Banco Central) ----------
function pxLimpo(t, max) {
  return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().trim().slice(0, max);
}
function pxCampo(id, valor) { return id + String(valor.length).padStart(2, "0") + valor; }
function pxCrc16(t) {
  let crc = 0xFFFF;
  for (let i = 0; i < t.length; i++) {
    crc ^= t.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function pxCodigo(chave, nome, cidade, valor, txid) {
  const conta = pxCampo("00", "br.gov.bcb.pix") + pxCampo("01", String(chave).trim());
  let p = pxCampo("00", "01") + pxCampo("26", conta) + pxCampo("52", "0000") + pxCampo("53", "986") +
    pxCampo("54", Number(valor).toFixed(2)) + pxCampo("58", "BR") +
    pxCampo("59", pxLimpo(nome, 25) || "ARYA") + pxCampo("60", pxLimpo(cidade, 15) || "BRASIL") +
    pxCampo("62", pxCampo("05", (String(txid || "ARYA").replace(/[^A-Za-z0-9]/g, "").slice(0, 25)) || "***"));
  p += "6304";
  return p + pxCrc16(p);
}

// ---------- Estado ----------
let pxConfig = null;
let pxAviso = null; // último "Já fiz o Pix" desta loja
let pxCodigoAtual = "";
const pxPaineis = [];

async function pxCarregar() {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("get_pix_config");
  if (r.error) { pxConfig = null; return; }
  pxConfig = Array.isArray(r.data) ? r.data[0] : r.data;
  const a = await cliente.from("pix_payments").select("id, status, created_at, amount").order("created_at", { ascending: false }).limit(1);
  pxAviso = !a.error && a.data && a.data[0] ? a.data[0] : null;
  if (pxConfig && pxConfig.pix_key && pxConfig.pix_key.indexOf("SUA_CHAVE") < 0) {
    const empresa = await obterEmpresaId();
    pxCodigoAtual = pxCodigo(pxConfig.pix_key, pxConfig.pix_name, pxConfig.pix_city, pxConfig.price || 49, "ARYA" + String(empresa).replace(/-/g, "").slice(0, 12));
  } else {
    pxCodigoAtual = "";
  }
  pxPaineis.forEach(pxDesenharPainel);
  pxAjustarMetodos();
}
function pxModo() { return pxConfig ? pxConfig.billing_mode : "asaas"; }
function pxPendente() {
  return pxAviso && pxAviso.status === "claimed" && (Date.now() - new Date(pxAviso.created_at).getTime()) < 3 * 86400000;
}

// ---------- Painel de Pix (na tela de Assinatura e na tela de bloqueio) ----------
function pxCriarPainel(destino, antesDe) {
  const el = document.createElement("div");
  el.className = "px-painel";
  el.innerHTML = `
    <div class="px-qr"><span>Gerando QR Code...</span></div>
    <div class="px-info">
      <small>Pix · cai na hora</small>
      <div class="px-valor">R$ 49,00</div>
      <p class="px-para">Para: <b class="px-nome">—</b></p>
      <div class="px-cola"><input readonly aria-label="Pix copia e cola" /><button class="btn btn-small px-copiar" type="button">Copiar</button></div>
      <ol class="px-passos"><li>Abra o app do seu banco → Pix → Pagar com QR Code ou Copia e Cola</li><li>Confira o valor de R$ 49,00 e pague</li><li>Volte aqui e toque em "Já fiz o Pix"</li></ol>
      <div class="px-acoes"><button class="as-pagar px-fiz" type="button" style="height:46px;">Já fiz o Pix</button></div>
      <p class="px-msg"></p>
    </div>
  `;
  if (antesDe) destino.insertBefore(el, antesDe); else destino.appendChild(el);
  el.querySelector(".px-copiar").addEventListener("click", async function () {
    const inp = el.querySelector(".px-cola input");
    try { await navigator.clipboard.writeText(inp.value); avisar("Pix copiado ✦ Cole no app do seu banco"); }
    catch (e) { inp.select(); avisar("Selecione e copie o código"); }
  });
  el.querySelector(".px-fiz").addEventListener("click", function () { pxAvisarPagamento(el); });
  pxPaineis.push(el);
  pxDesenharPainel(el);
  return el;
}

let pxQrModulo = null;
async function pxDesenharPainel(el) {
  const msg = el.querySelector(".px-msg");
  const qr = el.querySelector(".px-qr");
  const botao = el.querySelector(".px-fiz");
  el.querySelector(".px-valor").textContent = moeda(pxConfig && pxConfig.price ? pxConfig.price : 49);
  el.querySelector(".px-nome").textContent = pxConfig && pxConfig.pix_name && pxConfig.pix_name !== "SEU NOME" ? pxConfig.pix_name : "ARYA";
  el.querySelector(".px-cola input").value = pxCodigoAtual;
  if (!pxCodigoAtual) {
    qr.innerHTML = "<span>O Pix da ARYA ainda não foi configurado.</span>";
    botao.disabled = true;
    return;
  }
  botao.disabled = false;
  if (pxPendente()) {
    botao.textContent = "✓ Aviso enviado";
    botao.disabled = true;
    msg.textContent = "Recebemos o seu aviso de pagamento. A fundadora confirma em até 1 dia útil, e enquanto isso a ARYA continua liberada.";
  } else {
    botao.textContent = "Já fiz o Pix";
    msg.textContent = "";
  }
  try {
    if (!pxQrModulo) pxQrModulo = await import("https://esm.sh/qrcode@1.5.4");
    const lib = pxQrModulo.toDataURL ? pxQrModulo : pxQrModulo.default;
    const url = await lib.toDataURL(pxCodigoAtual, { margin: 1, width: 440, errorCorrectionLevel: "M" });
    qr.innerHTML = "";
    const img = document.createElement("img");
    img.alt = "QR Code do Pix da ARYA";
    img.src = url;
    qr.appendChild(img);
  } catch (e) {
    console.error("QR:", e);
    qr.innerHTML = "<span>Use o Pix Copia e Cola ao lado.</span>";
  }
}

async function pxAvisarPagamento(el) {
  const botao = el.querySelector(".px-fiz");
  botao.disabled = true;
  botao.textContent = "Enviando...";
  try {
    const cliente = await iniciarSupabase();
    const empresa = await obterEmpresaId();
    const r = await cliente.rpc("claim_pix_payment", { p_reference: "ARYA" + String(empresa).replace(/-/g, "").slice(0, 12) });
    if (r.error) throw r.error;
    pxAviso = Array.isArray(r.data) ? r.data[0] : r.data;
    pxPaineis.forEach(pxDesenharPainel);
    if (typeof asAplicar === "function") asAplicar();
    avisar("✦ Aviso enviado! Obrigada.");
  } catch (e) {
    console.error(e);
    botao.disabled = false;
    botao.textContent = "Já fiz o Pix";
    el.querySelector(".px-msg").textContent = "Não consegui enviar: " + (e.message || e);
  }
}

// Painel na tela de Assinatura (depois da escolha da forma de pagamento)
const pxTela = pxCriarPainel(apFormCard, apDica.nextSibling);
// Painel na tela de bloqueio
const pxTravaCaixa = asTrava.querySelector(".as-trava-caixa");
const pxTravaForm = pxTravaCaixa.querySelector(".as-form");
const pxTrava = pxCriarPainel(pxTravaCaixa, pxTravaForm);
const pxOutra = document.createElement("button");
pxOutra.type = "button";
pxOutra.className = "px-outra";
pxOutra.textContent = "Prefere cartão ou boleto?";
pxTravaForm.before(pxOutra);

// ---------- Formas de pagamento: Pix direto x cartão/boleto ----------
let pxMetodo = "pix";
let pxTravaAsaas = false;
function pxAjustarMetodos() {
  const modo = pxModo();
  const tiles = apMetodos.querySelectorAll(".ap-metodo");
  tiles[0].hidden = modo === "asaas";
  tiles[1].hidden = modo === "pix";
  tiles[2].hidden = modo === "pix";
  if (modo === "asaas") pxMetodo = "asaas";
  if (modo === "pix") pxMetodo = "pix";
  if (pxMetodo === "asaas" && !tiles[1].classList.contains("ativo") && !tiles[2].classList.contains("ativo")) tiles[1].classList.add("ativo");
  tiles[0].classList.toggle("ativo", pxMetodo === "pix");
  if (pxMetodo === "pix") { tiles[1].classList.remove("ativo"); tiles[2].classList.remove("ativo"); }
  const b = asBilling;
  const s = b ? asSituacao(b) : { tipo: "teste" };
  const temAssinatura = Boolean(b && b.asaas_subscription_id && b.status !== "canceled");
  const usarPix = pxMetodo === "pix" && !temAssinatura;
  // Pix aparece para quem ainda precisa pagar (ou falta 7 dias ou menos para vencer)
  const emDia = s.tipo === "vitalicio" || (s.tipo === "ativa" && b && asDiasAte(b.paid_until) > 7);
  pxTela.hidden = !usarPix || emDia;
  asEl("asForm").style.display = usarPix ? "none" : "";
  asEl("asPagar").style.display = usarPix ? "none" : "";
  const seguro = apFormCard.querySelector(".as-seguro");
  if (seguro) seguro.style.display = usarPix ? "none" : "";
  apDica.textContent = usarPix
    ? (emDia ? "Sua assinatura está em dia ✦ O Pix do próximo mês aparece aqui 7 dias antes do vencimento." : "Pix direto: o pagamento cai na hora para a ARYA. Depois toque em \"Já fiz o Pix\".")
    : "Cartão ou boleto: você paga numa página segura do Asaas.";
  // Tela de bloqueio
  pxTrava.hidden = modo === "asaas" || (modo === "ambos" && pxTravaAsaas);
  pxOutra.hidden = modo !== "ambos";
  pxOutra.textContent = pxTravaAsaas ? "Voltar para o Pix" : "Prefere cartão ou boleto?";
  pxTravaForm.style.display = modo === "pix" || (modo === "ambos" && !pxTravaAsaas) ? "none" : "";
}
pxOutra.addEventListener("click", function () { pxTravaAsaas = !pxTravaAsaas; pxAjustarMetodos(); });
apMetodos.querySelectorAll(".ap-metodo").forEach(function (t, i) {
  t.addEventListener("click", function () { pxMetodo = i === 0 ? "pix" : "asaas"; pxAjustarMetodos(); });
});

// Aviso de Pix pendente: a ARYA não bloqueia enquanto a fundadora confirma
const pxSituacaoOriginal = asSituacao;
asSituacao = function (b) {
  const s = pxSituacaoOriginal(b);
  if (pxPendente() && (s.tipo === "tolerancia" || !s.pode)) return { pode: true, tipo: "confirmando" };
  return s;
};
const pxDesenharOriginal = asDesenharTela;
asDesenharTela = function () {
  pxDesenharOriginal();
  const s = asBilling ? asSituacao(asBilling) : null;
  if (s && s.tipo === "confirmando") {
    asEl("asStatus").style.setProperty("--c", "#fbbf24");
    asEl("asStatus").querySelector("span").textContent = "Pix em confirmação";
    asEl("asDetalhe").textContent = "Recebemos o seu aviso de Pix. Assim que a fundadora confirmar, a assinatura fica ativa por 1 mês.";
    const sel = document.getElementById("apSeloTxt");
    if (sel) { sel.innerHTML = "Pix em confirmação<small>a ARYA está liberada</small>"; }
    const n = document.getElementById("apSeloNum");
    if (n) n.textContent = "⏳";
  }
  pxAjustarMetodos();
};

// ---------- Painel da fundadora ----------
titulos.fundadora = "Painel da fundadora";
const fdView = document.createElement("section");
fdView.className = "view";
fdView.id = "view-fundadora";
fdView.innerHTML = `
  <div class="fd-hero">
    <div class="fd-num preto"><small>A ARYA fatura por mês</small><strong id="fdMrr">R$ 0</strong><p id="fdMrrTxt">empresas ativas × R$ 49</p></div>
    <div class="fd-num"><small>Empresas ativas</small><strong id="fdAtivas">0</strong><p>pagando</p></div>
    <div class="fd-num"><small>Em teste grátis</small><strong id="fdTeste">0</strong><p>podem virar clientes</p></div>
    <div class="fd-num"><small>Pix para confirmar</small><strong id="fdPend">0</strong><p>confira na sua Nubank</p></div>
  </div>
  <article class="card wide" style="margin-bottom:16px;">
    <div class="card-head"><h2>Pix para confirmar</h2><button class="btn btn-ghost btn-small" id="fdAtualizar" type="button">Atualizar</button></div>
    <p class="item-sub" style="margin-bottom:12px;">Abra a sua Nubank e confira se o Pix de R$ 49 chegou (a descrição tem o código ARYA da empresa). Depois toque em "Recebi".</p>
    <div id="fdAvisos"></div>
  </article>
  <article class="card wide">
    <div class="card-head"><h2>Todas as empresas</h2></div>
    <div id="fdLojas"></div>
  </article>
`;
document.querySelector("main.main").appendChild(fdView);

const fdNav = document.createElement("button");
fdNav.type = "button";
fdNav.className = "nav-item";
fdNav.dataset.view = "fundadora";
fdNav.hidden = true;
fdNav.innerHTML = '<span class="ico">♛</span>Painel da fundadora';
document.getElementById("navDesktop").appendChild(fdNav);
fdNav.addEventListener("click", function () { mostrarTela("fundadora"); fdCarregar(); });
let fdMaisItem = null;
const fdMais = document.querySelector(".mais-painel");
if (fdMais) {
  fdMaisItem = document.createElement("button");
  fdMaisItem.type = "button";
  fdMaisItem.className = "mais-item";
  fdMaisItem.dataset.alvo = "fundadora";
  fdMaisItem.hidden = true;
  fdMaisItem.innerHTML = '<span class="ico">♛</span>Painel da fundadora';
  fdMaisItem.addEventListener("click", function () {
    fdNav.click();
    const tab = document.getElementById("tabMais");
    if (tab) tab.classList.add("active");
    const fundo = document.querySelector(".mais-fundo");
    if (fundo) fundo.hidden = true;
  });
  fdMais.appendChild(fdMaisItem);
}

function fdSituacao(l) {
  if (l.status === "lifetime") return ["Vitalícia", "ok", "acesso liberado para sempre"];
  const agora = Date.now();
  if (l.paid_until && new Date(l.paid_until).getTime() > agora) return ["Ativa", "ok", "paga até " + new Date(l.paid_until).toLocaleDateString("pt-BR")];
  if (l.status === "trial" && l.trial_ends_at && new Date(l.trial_ends_at).getTime() > agora)
    return ["Teste grátis", "", "até " + new Date(l.trial_ends_at).toLocaleDateString("pt-BR")];
  return ["Pendente", "alerta", "sem pagamento em dia"];
}

async function fdCarregar() {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("founder_overview");
  const avisos = document.getElementById("fdAvisos");
  const lojas = document.getElementById("fdLojas");
  if (r.error) { avisos.innerHTML = '<p class="empty">Não foi possível carregar: ' + r.error.message + "</p>"; return; }
  const dados = r.data || [];
  const ativas = dados.filter(function (l) { const s = fdSituacao(l)[0]; return s === "Ativa"; }).length;
  const teste = dados.filter(function (l) { return fdSituacao(l)[0] === "Teste grátis"; }).length;
  const pend = dados.filter(function (l) { return l.claim_id; });
  const preco = pxConfig && pxConfig.price ? Number(pxConfig.price) : 49;
  if (typeof contarAte === "function") contarAte(document.getElementById("fdMrr"), ativas * preco, true);
  else document.getElementById("fdMrr").textContent = moeda(ativas * preco);
  document.getElementById("fdAtivas").textContent = ativas;
  document.getElementById("fdTeste").textContent = teste;
  document.getElementById("fdPend").textContent = pend.length;

  avisos.innerHTML = "";
  if (!pend.length) avisos.innerHTML = '<p class="empty">Nenhum aviso de Pix esperando. ✦</p>';
  pend.forEach(function (l) {
    const div = document.createElement("div");
    div.className = "fd-aviso";
    div.innerHTML = '<span class="fd-ic">⚡</span><div class="fd-txt"><b></b><span></span></div>';
    div.querySelector("b").textContent = l.company_name + " · " + moeda(l.claim_amount);
    div.querySelector(".fd-txt span").textContent = "Avisou em " + new Date(l.claim_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " · código " + l.claim_reference;
    div.appendChild(criarBotao("✓ Recebi", "btn btn-small", function () { fdDecidir(l.claim_id, true); }));
    div.appendChild(criarBotao("Não recebi", "btn btn-ghost btn-small", function () { fdDecidir(l.claim_id, false); }));
    avisos.appendChild(div);
  });

  lojas.innerHTML = "";
  if (!dados.length) lojas.innerHTML = '<p class="empty">Nenhuma empresa ainda.</p>';
  dados.forEach(function (l) {
    const s = fdSituacao(l);
    const div = document.createElement("div");
    div.className = "fd-loja";
    div.innerHTML = '<div class="fd-txt"><b></b><span></span></div><span class="fd-chip ' + s[1] + '"></span>';
    div.querySelector("b").textContent = l.company_name;
    div.querySelector(".fd-txt span").textContent = s[2] + " · " + l.sales_30d + " venda(s) em 30 dias";
    div.querySelector(".fd-chip").textContent = s[0];
    if (l.status !== "lifetime") div.appendChild(criarBotao("Liberar para sempre", "btn btn-ghost btn-small", function () { fdStatus(l.company_id, "lifetime"); }));
    else div.appendChild(criarBotao("Tirar vitalício", "btn btn-ghost btn-small", function () { fdStatus(l.company_id, "trial"); }));
    lojas.appendChild(div);
  });
}
async function fdDecidir(id, ok) {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("founder_decide_pix", { p_id: id, p_ok: ok });
  if (r.error) { avisar("Erro: " + r.error.message); return; }
  avisar(ok ? "✦ Pagamento confirmado! A empresa ganhou mais 1 mês." : "Aviso recusado.");
  fdCarregar();
}
async function fdStatus(empresa, status) {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("founder_set_status", { p_company: empresa, p_status: status });
  if (r.error) { avisar("Erro: " + r.error.message); return; }
  fdCarregar();
}
document.getElementById("fdAtualizar").addEventListener("click", fdCarregar);

async function fdVerificar() {
  const cliente = await iniciarSupabase();
  const r = await cliente.rpc("is_founder");
  const sou = !r.error && r.data === true;
  fdNav.hidden = !sou;
  if (fdMaisItem) fdMaisItem.hidden = !sou;
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) { pxConfig = null; pxAviso = null; fdNav.hidden = true; if (fdMaisItem) fdMaisItem.hidden = true; return; }
    setTimeout(function () {
      pxCarregar().then(function () { if (asBilling) asAplicar(); });
      fdVerificar();
    }, 900);
  });
});
asNav.addEventListener("click", function () { pxCarregar(); });
// FIM DA PARTE 41
// ===== PARTE 42: Sala da Fundadora (painel só da Vitória) + avaliação das lojas =====
// Cole esta parte no FINAL do script.js (depois da Parte 41).
// Fotos da sua história: envie para a pasta img/ com os nomes historia-1.jpg até historia-6.jpg
const SF_INICIO_ARYA = "2026-10-29"; // dia em que a ARYA começou
const SF_META_LOJAS = 20;            // meta das primeiras lojas pagantes
const SF_HISTORIA = [
  { data: "29 out 2026", titulo: "A ideia virou código", texto: "Comecei a ARYA no iPad, pelo CodePen, querendo ajudar pequenos negócios a crescer." },
  { data: "03 nov 2026", titulo: "O coração da ARYA", texto: "Banco de dados, login, clientes e produtos funcionando de verdade, com cada empresa protegida." },
  { data: "04 nov 2026", titulo: "Nasce o ARYA Pulso", texto: "Vendas, estoque e a inteligência que mostra ao empreendedor onde está o dinheiro." },
  { data: "06 nov 2026", titulo: "A ARYA foi ao ar", texto: "Publiquei o sistema na internet. Qualquer empresa do Brasil já pode entrar." },
  { data: "07 nov 2026", titulo: "aryasystems.com.br", texto: "Domínio próprio, cobrança por Pix e o primeiro pagamento real caindo na conta." },
  { data: "Próximo capítulo", titulo: "As primeiras 20 empresas", texto: "Levar a ARYA para as empresas de Minaçu e transformar dados em crescimento." }
];

const estilo42 = document.createElement("style");
estilo42.textContent = `
  #view-fundadora { --sf-r: 22px; }
  .sf-hero { position: relative; display: grid; grid-template-columns: 1.3fr 1fr; min-height: 300px; border-radius: 26px; overflow: hidden;
    background: #000; color: #fff; margin-bottom: 16px; animation: ap-entra .5s ease; }
  .sf-hero-txt { position: relative; z-index: 2; padding: 30px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; }
  .sf-hero-txt small { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #a1a1aa; font-weight: 600; }
  .sf-hero h2 { font-size: clamp(28px, 4vw, 42px); line-height: 1.05; letter-spacing: -.035em; font-weight: 600; margin-top: 8px; }
  .sf-hero h2 em { font-style: normal; color: #a1a1aa; }
  .sf-hero-sub { color: #d4d4d8; font-size: 14.5px; max-width: 420px; margin-top: 10px; }
  .sf-hero-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .sf-hero-chips span { font-size: 12.5px; padding: 7px 12px; border-radius: 999px; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.14); }
  .sf-hero-chips b { font-variant-numeric: tabular-nums; }
  .sf-hero-foto { position: relative; min-height: 260px; background: radial-gradient(400px 300px at 70% 30%, #3f3f46, #000); }
  .sf-hero-foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 20%; transform: scale(1.06); transition: transform 6s ease; }
  .sf-hero:hover .sf-hero-foto img { transform: scale(1); }
  .sf-hero-foto::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, #000 0%, rgba(0,0,0,.35) 35%, transparent 70%); }
  .sf-hero-foto .sf-assina { position: absolute; z-index: 2; right: 18px; bottom: 16px; text-align: right; font-size: 12px; color: #e4e4e7; }
  .sf-hero-foto .sf-assina b { display: block; font-family: var(--font-brand); font-size: 13px; letter-spacing: .06em; }
  .sf-hero-foto.sem-foto .sf-inicial { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--font-brand); font-size: 90px; color: rgba(255,255,255,.12); }

  .sf-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .sf-kpi { position: relative; border-radius: 20px; padding: 18px; background: var(--surface); border: 1px solid var(--border);
    box-shadow: var(--shadow-sm); transition: transform .2s ease, box-shadow .2s ease; animation: ap-entra .5s ease backwards; cursor: default; }
  .sf-kpi:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
  .sf-kpi small { display: block; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 600; color: var(--muted); }
  .sf-kpi strong { display: block; font-size: 28px; letter-spacing: -.03em; margin-top: 6px; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .sf-kpi p { font-size: 12.5px; color: var(--muted); margin-top: 4px; }
  .sf-kpi .sf-ico { position: absolute; top: 16px; right: 16px; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center;
    background: var(--surface-2); font-size: 14px; }

  .sf-grade { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; margin-bottom: 16px; }
  .sf-card { border-radius: var(--sf-r); padding: 20px; background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow-sm); min-width: 0; }
  .sf-card + .sf-card { margin-top: 0; }
  .sf-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
  .sf-card-head h3 { font-size: 16px; letter-spacing: -.01em; }
  .sf-card-head p { font-size: 12.5px; color: var(--muted); }
  .sf-abas { display: inline-flex; padding: 3px; border-radius: 999px; background: var(--surface-2); gap: 2px; }
  .sf-abas button { white-space: nowrap; border: 0; background: transparent; font: inherit; font-size: 12.5px; font-weight: 600; padding: 6px 12px; border-radius: 999px; color: var(--muted); cursor: pointer; }
  .sf-abas button.ativo { background: var(--surface); color: var(--text); box-shadow: var(--shadow-sm); }

  .sf-grafico { position: relative; display: flex; align-items: flex-end; gap: 10px; height: 200px; padding-top: 26px; }
  .sf-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; justify-content: flex-end; cursor: pointer; min-width: 0; }
  .sf-col .sf-barra { width: 100%; max-width: 56px; border-radius: 10px 10px 4px 4px; background: var(--surface-2); position: relative;
    transition: height .8s cubic-bezier(.2,.8,.2,1), background .2s ease; height: 4px; }
  .sf-col.cheia .sf-barra { background: #18181b; }
  .sf-col.atual .sf-barra { background: #000; box-shadow: 0 10px 24px rgba(0,0,0,.18); }
  .sf-col:hover .sf-barra, .sf-col.foco .sf-barra { background: #52525b; }
  .sf-col span { font-size: 11.5px; color: var(--muted); text-transform: capitalize; }
  .sf-col .sf-val { position: absolute; left: 50%; transform: translate(-50%, -24px); top: 0; font-size: 11.5px; font-weight: 600; white-space: nowrap; color: var(--text); }
  .sf-dica { min-height: 20px; margin-top: 12px; font-size: 13px; color: var(--muted); }
  .sf-dica b { color: var(--text); }

  .sf-meta { display: grid; place-items: center; text-align: center; gap: 10px; }
  .sf-anel { position: relative; width: 170px; height: 170px; }
  .sf-anel svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .sf-anel circle { fill: none; stroke-width: 12; }
  .sf-anel .fundo { stroke: var(--surface-2); }
  .sf-anel .frente { stroke: #000; stroke-linecap: round; transition: stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1); }
  .sf-anel div { position: absolute; inset: 0; display: grid; place-content: center; }
  .sf-anel b { font-size: 38px; letter-spacing: -.04em; line-height: 1; }
  .sf-anel small { font-size: 12px; color: var(--muted); }
  .sf-funil { width: 100%; display: grid; gap: 6px; margin-top: 6px; }
  .sf-funil div { display: flex; justify-content: space-between; font-size: 13px; padding: 8px 12px; border-radius: 10px; background: var(--surface-2); }
  .sf-funil div b { font-variant-numeric: tabular-nums; }

  .sf-rank { display: grid; gap: 8px; }
  .sf-loja { border: 1px solid var(--border); border-radius: 16px; overflow: hidden; transition: border-color .2s ease, box-shadow .2s ease; animation: ap-entra .4s ease backwards; }
  .sf-loja:hover { border-color: var(--border-strong); }
  .sf-loja.aberta { box-shadow: var(--shadow-md); border-color: #000; }
  .sf-loja-topo { width: 100%; display: grid; grid-template-columns: 34px 1fr auto; gap: 12px; align-items: center; padding: 12px 14px; border: 0;
    background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer; }
  .sf-pos { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; font-weight: 700; font-size: 14px; background: var(--surface-2); }
  .sf-loja:nth-child(1) .sf-pos { background: #000; color: #fff; }
  .sf-loja:nth-child(2) .sf-pos, .sf-loja:nth-child(3) .sf-pos { background: #27272a; color: #fff; }
  .sf-loja-nome b { display: block; font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sf-loja-nome span { font-size: 12px; color: var(--muted); }
  .sf-loja-barra { height: 4px; border-radius: 4px; background: var(--surface-2); margin-top: 6px; overflow: hidden; }
  .sf-loja-barra i { display: block; height: 100%; background: #000; border-radius: 4px; width: 0; transition: width 1s cubic-bezier(.2,.8,.2,1); }
  .sf-loja-valor { text-align: right; }
  .sf-loja-valor b { display: block; font-variant-numeric: tabular-nums; font-size: 14.5px; }
  .sf-loja-valor span { font-size: 11.5px; color: var(--muted); }
  .sf-loja-det { display: none; padding: 0 14px 14px; }
  .sf-loja.aberta .sf-loja-det { display: block; animation: ap-entra .3s ease; }
  .sf-mini { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .sf-mini div { background: var(--surface-2); border-radius: 12px; padding: 10px; }
  .sf-mini small { display: block; font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; font-weight: 600; }
  .sf-mini b { font-size: 15px; font-variant-numeric: tabular-nums; }
  .sf-loja-acoes { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .sf-chip { font-size: 11.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: var(--surface-2); white-space: nowrap; }
  .sf-chip.ok { background: #000; color: #fff; }
  .sf-chip.alerta { background: #fee2e2; color: #991b1b; }

  .sf-saude { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
  .sf-saude button { border: 1px solid var(--border); background: var(--surface); border-radius: 14px; padding: 12px; text-align: left; font: inherit; color: inherit; cursor: pointer; transition: all .2s ease; }
  .sf-saude button:hover { border-color: var(--border-strong); }
  .sf-saude button.ativo { background: #000; color: #fff; border-color: #000; }
  .sf-saude b { display: block; font-size: 24px; letter-spacing: -.03em; }
  .sf-saude span { font-size: 12px; opacity: .75; }
  .sf-saude-lista { display: flex; flex-wrap: wrap; gap: 6px; min-height: 28px; }
  .sf-saude-lista span { font-size: 12.5px; padding: 5px 10px; border-radius: 999px; background: var(--surface-2); }

  .sf-nps { display: grid; grid-template-columns: 150px 1fr; gap: 18px; align-items: center; margin-bottom: 14px; }
  .sf-nps-num { text-align: center; padding: 16px 8px; border-radius: 18px; background: #000; color: #fff; }
  .sf-nps-num b { display: block; font-size: 40px; letter-spacing: -.04em; line-height: 1; }
  .sf-nps-num small { font-size: 11px; color: #a1a1aa; text-transform: uppercase; letter-spacing: .08em; }
  .sf-nps-num p { font-size: 12.5px; margin-top: 6px; color: #e4e4e7; }
  .sf-dist { display: flex; align-items: flex-end; gap: 4px; height: 90px; }
  .sf-dist div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; height: 100%; }
  .sf-dist i { width: 100%; border-radius: 5px 5px 2px 2px; background: var(--surface-2); min-height: 3px; transition: height .8s ease; }
  .sf-dist div.det i { background: #a1a1aa; }
  .sf-dist div.neu i { background: #52525b; }
  .sf-dist div.pro i { background: #000; }
  .sf-dist span { font-size: 10.5px; color: var(--muted); }
  .sf-coments { display: grid; gap: 8px; max-height: 300px; overflow: auto; }
  .sf-coment { padding: 12px 14px; border-radius: 14px; background: var(--surface-2); }
  .sf-coment-topo { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
  .sf-coment-topo b { color: var(--text); }
  .sf-nota { display: inline-grid; place-items: center; min-width: 26px; height: 22px; padding: 0 6px; border-radius: 7px; background: #000; color: #fff; font-weight: 700; font-size: 12px; }
  .sf-coment p { font-size: 13.5px; }

  .sf-hist { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 2px 14px; -webkit-overflow-scrolling: touch; }
  .sf-hist::-webkit-scrollbar { height: 6px; }
  .sf-hist::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 6px; }
  .sf-cap { flex: 0 0 240px; scroll-snap-align: start; border-radius: 20px; overflow: hidden; background: var(--surface); border: 1px solid var(--border);
    cursor: pointer; transition: transform .25s ease, box-shadow .25s ease; padding: 0; text-align: left; font: inherit; color: inherit; }
  .sf-cap:hover { transform: translateY(-4px) rotate(-.4deg); box-shadow: var(--shadow-lg); }
  .sf-cap-foto { position: relative; aspect-ratio: 4 / 5; background: linear-gradient(160deg, #27272a, #000); overflow: hidden; }
  .sf-cap-foto img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s ease; }
  .sf-cap:hover .sf-cap-foto img { transform: scale(1.05); }
  .sf-cap-foto .sf-vazio { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; color: #71717a; font-size: 12px; padding: 16px; gap: 6px; }
  .sf-cap-foto .sf-vazio b { font-family: var(--font-brand); font-size: 44px; color: rgba(255,255,255,.14); }
  .sf-cap-foto .sf-data { position: absolute; left: 12px; top: 12px; font-size: 11px; font-weight: 600; padding: 5px 10px; border-radius: 999px;
    background: rgba(0,0,0,.6); color: #fff; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
  .sf-cap-txt { padding: 14px; }
  .sf-cap-txt b { display: block; font-size: 14.5px; }
  .sf-cap-txt p { font-size: 12.5px; color: var(--muted); margin-top: 4px; }

  .sf-luz { position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,.92); display: grid; place-items: center; padding: 20px; animation: ap-entra .25s ease; }
  .sf-luz[hidden] { display: none; }
  .sf-luz-caixa { max-width: 520px; width: 100%; color: #fff; text-align: center; }
  .sf-luz-caixa img { width: 100%; max-height: 70vh; object-fit: contain; border-radius: 18px; }
  .sf-luz-caixa small { display: block; color: #a1a1aa; margin-top: 14px; font-size: 12px; text-transform: uppercase; letter-spacing: .1em; }
  .sf-luz-caixa h4 { font-size: 22px; letter-spacing: -.02em; margin-top: 4px; }
  .sf-luz-caixa p { color: #d4d4d8; font-size: 14px; margin-top: 6px; }
  .sf-luz-nav { display: flex; justify-content: center; gap: 10px; margin-top: 16px; }
  .sf-luz-nav button { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #3f3f46; background: transparent; color: #fff; font-size: 18px; cursor: pointer; }

  .sf-erro { padding: 16px; border-radius: 16px; background: #fef2f2; color: #991b1b; font-size: 13.5px; margin-bottom: 16px; }
  .sf-vazio-txt { font-size: 13.5px; color: var(--muted); padding: 8px 0; }

  /* Pergunta "De 0 a 10" que aparece para as empresas */
  .sf-ava { position: fixed; z-index: 9000; right: 18px; bottom: 18px; width: min(380px, calc(100vw - 32px)); background: var(--surface);
    border: 1px solid var(--border); border-radius: 20px; box-shadow: var(--shadow-lg); padding: 18px; animation: ap-entra .4s ease; }
  .sf-ava[hidden] { display: none; }
  .sf-ava h4 { font-size: 15px; letter-spacing: -.01em; padding-right: 26px; }
  .sf-ava > p { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
  .sf-ava-x { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--surface-2); cursor: pointer; font-size: 14px; color: var(--muted); }
  .sf-ava-notas { display: grid; grid-template-columns: repeat(11, 1fr); gap: 4px; margin: 12px 0 4px; }
  .sf-ava-notas button { height: 34px; border-radius: 9px; border: 1px solid var(--border); background: var(--surface); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; color: var(--text); padding: 0; }
  .sf-ava-notas button.ativo { background: #000; color: #fff; border-color: #000; }
  .sf-ava-legenda { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .sf-ava textarea { width: 100%; margin-top: 10px; min-height: 70px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); padding: 10px; font: inherit; font-size: 13.5px; color: var(--text); resize: vertical; }
  .sf-ava-acoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }

  @media (max-width: 900px) {
    .sf-hero { grid-template-columns: 1fr; }
    .sf-hero-foto { order: -1; min-height: 240px; }
    .sf-hero-foto::after { background: linear-gradient(0deg, #000 0%, transparent 60%); }
    .sf-hero-txt { padding: 22px; margin-top: -40px; }
    .sf-kpis { grid-template-columns: 1fr 1fr; }
    .sf-grade { grid-template-columns: 1fr; }
    .sf-mini { grid-template-columns: 1fr 1fr; }
    .sf-nps { grid-template-columns: 1fr; }
    .sf-abas { width: 100%; }
    .sf-abas button { flex: 1; padding: 6px 8px; }
    .sf-ava { right: 16px; bottom: 84px; }
  }
  @media (max-width: 420px) {
    .sf-kpi strong { font-size: 22px; }
    .sf-saude b { font-size: 20px; }
    .sf-cap { flex-basis: 210px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sf-hero-foto img, .sf-col .sf-barra, .sf-anel .frente, .sf-loja-barra i, .sf-dist i { transition: none; }
  }
`;
document.head.appendChild(estilo42);

// ---------- Nova cara do painel ----------
titulos.fundadora = "Sala da Fundadora";
fdNav.innerHTML = '<span class="ico">♛</span>Sala da Fundadora';
if (fdMaisItem) fdMaisItem.innerHTML = '<span class="ico">♛</span>Sala da Fundadora';

fdView.innerHTML = `
  <section class="sf-hero">
    <div class="sf-hero-txt">
      <div>
        <small id="sfData">ARYA · Sala da Fundadora</small>
        <h2 id="sfOla">Olá, Vitória.<br><em>A ARYA é sua.</em></h2>
        <p class="sf-hero-sub" id="sfFrase">Aqui você vê como a ARYA está, quem são as melhores empresas e se elas estão gostando da ARYA.</p>
      </div>
      <div class="sf-hero-chips">
        <span><b id="sfDias">0</b> dias de ARYA</span>
        <span><b id="sfChipLojas">0</b> empresas cadastradas</span>
        <span id="sfChipPix" hidden>⚡ <b id="sfChipPixN">0</b> Pix para confirmar</span>
      </div>
    </div>
    <div class="sf-hero-foto">
      <img src="img/fundadora.jpg" alt="Vitória Gabrielly, fundadora da ARYA" onerror="this.parentElement.classList.add('sem-foto');this.remove()">
      <span class="sf-inicial" aria-hidden="true">V</span>
      <div class="sf-assina"><b>VITÓRIA GABRIELLY</b>Fundadora · ARYA</div>
    </div>
  </section>

  <div id="sfErro"></div>

  <div class="sf-kpis">
    <div class="sf-kpi" style="animation-delay:.05s"><span class="sf-ico">✦</span><small>Já recebi</small><strong id="sfRecebido">R$ 0</strong><p id="sfRecebidoTxt">desde o começo</p></div>
    <div class="sf-kpi" style="animation-delay:.1s"><span class="sf-ico">↻</span><small>Por mês</small><strong id="sfMrr">R$ 0</strong><p id="sfMrrTxt">empresas pagantes × R$ 49</p></div>
    <div class="sf-kpi" style="animation-delay:.15s"><span class="sf-ico">◎</span><small>Empresas clientes</small><strong id="sfLojas">0</strong><p id="sfLojasTxt">pagando agora</p></div>
    <div class="sf-kpi" style="animation-delay:.2s"><span class="sf-ico">♥</span><small>Satisfação</small><strong id="sfSat">—</strong><p id="sfSatTxt">sem avaliações ainda</p></div>
  </div>

  <div class="sf-grade">
    <article class="sf-card">
      <div class="sf-card-head">
        <div><h3 id="sfGrafTitulo">Dinheiro que entrou</h3><p>Últimos 6 meses · toque nas barras</p></div>
        <div class="sf-abas" id="sfGrafAbas">
          <button type="button" class="ativo" data-g="receita">Receita</button>
          <button type="button" data-g="lojas">Novas empresas</button>
        </div>
      </div>
      <div class="sf-grafico" id="sfGrafico"></div>
      <p class="sf-dica" id="sfGrafDica">&nbsp;</p>
    </article>
    <article class="sf-card sf-meta">
      <div class="sf-card-head" style="width:100%;margin-bottom:4px"><div style="text-align:left"><h3>Meta das primeiras empresas</h3><p>pagantes de verdade</p></div></div>
      <div class="sf-anel">
        <svg viewBox="0 0 170 170" aria-hidden="true"><circle class="fundo" cx="85" cy="85" r="72"/><circle class="frente" id="sfAnel" cx="85" cy="85" r="72"/></svg>
        <div><b id="sfMetaNum">0</b><small>de ${SF_META_LOJAS} empresas</small></div>
      </div>
      <div class="sf-funil">
        <div><span>Cadastradas</span><b id="sfF1">0</b></div>
        <div><span>Em teste grátis</span><b id="sfF2">0</b></div>
        <div><span>Pagando</span><b id="sfF3">0</b></div>
      </div>
    </article>
  </div>

  <article class="sf-card" id="sfPixCard" style="margin-bottom:16px" hidden>
    <div class="sf-card-head"><div><h3>Pix para confirmar</h3><p>Confira na sua Nubank se o Pix chegou (a descrição tem o código ARYA da empresa).</p></div></div>
    <div id="fdAvisos"></div>
  </article>

  <div class="sf-grade">
    <article class="sf-card">
      <div class="sf-card-head">
        <div><h3>Melhores clientes</h3><p>Toque numa empresa para ver tudo</p></div>
        <div class="sf-abas" id="sfRankAbas">
          <button type="button" class="ativo" data-r="vendas">Mais vendem</button>
          <button type="button" data-r="clientes">Mais clientes</button>
          <button type="button" data-r="antigas">Mais antigas</button>
        </div>
      </div>
      <div class="sf-rank" id="sfRank"></div>
    </article>
    <article class="sf-card">
      <div class="sf-card-head"><div><h3>Saúde das empresas</h3><p>Quem está usando a ARYA</p></div></div>
      <div class="sf-saude" id="sfSaude">
        <button type="button" data-s="ativas"><b id="sfS1">0</b><span>vendendo</span></button>
        <button type="button" data-s="esfriando"><b id="sfS2">0</b><span>esfriando</span></button>
        <button type="button" data-s="paradas"><b id="sfS3">0</b><span>paradas</span></button>
      </div>
      <div class="sf-saude-lista" id="sfSaudeLista"><span class="sf-vazio-txt">Toque num grupo para ver as empresas.</span></div>
      <p class="sf-dica">Vendendo: vendeu nos últimos 7 dias · Esfriando: 8 a 30 dias · Paradas: sem vendas há 30 dias. Empresas paradas merecem uma mensagem sua.</p>
    </article>
  </div>

  <article class="sf-card" style="margin-bottom:16px">
    <div class="sf-card-head"><div><h3>Elas estão gostando da ARYA?</h3><p>As empresas dão uma nota de 0 a 10 dentro do app</p></div></div>
    <div class="sf-nps">
      <div class="sf-nps-num"><small>Nota de indicação</small><b id="sfNps">—</b><p id="sfNpsTxt">sem avaliações</p></div>
      <div class="sf-dist" id="sfDist"></div>
    </div>
    <div class="sf-coments" id="sfComents"></div>
  </article>

  <article class="sf-card" style="margin-bottom:16px">
    <div class="sf-card-head"><div><h3>Minha história</h3><p>Como a ARYA nasceu · deslize para o lado</p></div></div>
    <div class="sf-hist" id="sfHist"></div>
  </article>

  <div style="display:flex;justify-content:center;margin:6px 0 20px">
    <button class="btn btn-ghost btn-small" id="fdAtualizar" type="button">↻ Atualizar números</button>
  </div>
`;

const sfLuz = document.createElement("div");
sfLuz.className = "sf-luz";
sfLuz.hidden = true;
sfLuz.innerHTML = `
  <div class="sf-luz-caixa" role="dialog" aria-modal="true" aria-label="Minha história">
    <div id="sfLuzFoto"></div>
    <small id="sfLuzData"></small>
    <h4 id="sfLuzTitulo"></h4>
    <p id="sfLuzTexto"></p>
    <div class="sf-luz-nav">
      <button type="button" id="sfLuzAnt" aria-label="Anterior">←</button>
      <button type="button" id="sfLuzFechar" aria-label="Fechar">✕</button>
      <button type="button" id="sfLuzProx" aria-label="Próxima">→</button>
    </div>
  </div>
`;
document.body.appendChild(sfLuz);

// ---------- Utilidades ----------
function sfEl(id) { return document.getElementById(id); }
function sfNum(v) { return Number(v) || 0; }
function sfMesNome(chave) {
  const p = String(chave).split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
}
function sfQuando(data) {
  if (!data) return "nunca vendeu";
  const dias = Math.floor((Date.now() - new Date(data).getTime()) / 86400000);
  if (dias <= 0) return "vendeu hoje";
  if (dias === 1) return "vendeu ontem";
  return "última venda há " + dias + " dias";
}
function sfContar(el, valor, ehMoeda) {
  if (typeof contarAte === "function") contarAte(el, valor, ehMoeda);
  else el.textContent = ehMoeda ? moeda(valor) : String(Math.round(valor));
}

// ---------- Saudação ----------
function sfSaudacao() {
  const h = new Date().getHours();
  const oi = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const nome = (typeof NOME_FUNDADORA !== "undefined" ? NOME_FUNDADORA : "Vitória").split(" ")[0];
  sfEl("sfOla").innerHTML = "";
  sfEl("sfOla").appendChild(document.createTextNode(oi + ", " + nome + "."));
  sfEl("sfOla").appendChild(document.createElement("br"));
  const em = document.createElement("em");
  em.textContent = "Veja como está a sua ARYA.";
  sfEl("sfOla").appendChild(em);
  sfEl("sfData").textContent = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const dias = Math.max(1, Math.floor((Date.now() - new Date(SF_INICIO_ARYA + "T00:00:00").getTime()) / 86400000) + 1);
  sfEl("sfDias").textContent = dias;
}

// ---------- Estado ----------
let sfLojasDados = [];
let sfReceitas = [];
let sfRankModo = "vendas";
let sfGrafModo = "receita";
let sfAberta = null;

// ---------- Gráfico (receita ou novas lojas por mês) ----------
function sfDesenharGrafico() {
  const caixa = sfEl("sfGrafico");
  const dica = sfEl("sfGrafDica");
  caixa.innerHTML = "";
  let pontos = sfReceitas.map(function (r) { return { mes: r.mes, valor: sfNum(r.valor), qtd: sfNum(r.qtd) }; });
  if (!pontos.length) {
    const agora = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      pontos.push({ mes: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), valor: 0, qtd: 0 });
    }
  }
  if (sfGrafModo === "lojas") {
    pontos = pontos.map(function (p) {
      const n = sfLojasDados.filter(function (l) { return l.created_at && String(l.created_at).slice(0, 7) === p.mes; }).length;
      return { mes: p.mes, valor: n, qtd: n };
    });
  }
  sfEl("sfGrafTitulo").textContent = sfGrafModo === "lojas" ? "Empresas que chegaram" : "Dinheiro que entrou";
  const max = Math.max.apply(null, pontos.map(function (p) { return p.valor; }).concat([0]));
  const fmt = function (v) { return sfGrafModo === "lojas" ? v + (v === 1 ? " empresa" : " empresas") : moeda(v); };
  pontos.forEach(function (p, i) {
    const col = document.createElement("button");
    col.type = "button";
    col.className = "sf-col" + (p.valor > 0 ? " cheia" : "") + (i === pontos.length - 1 ? " atual" : "");
    col.style.background = "transparent"; col.style.border = "0"; col.style.font = "inherit"; col.style.padding = "0";
    const barra = document.createElement("div");
    barra.className = "sf-barra";
    const val = document.createElement("em");
    val.className = "sf-val";
    val.style.fontStyle = "normal";
    val.textContent = p.valor > 0 ? (sfGrafModo === "lojas" ? String(p.valor) : (typeof moedaCurta === "function" ? moedaCurta(p.valor) : moeda(p.valor))) : "";
    barra.appendChild(val);
    const nome = document.createElement("span");
    nome.textContent = sfMesNome(p.mes);
    col.appendChild(barra);
    col.appendChild(nome);
    col.addEventListener("click", function () {
      caixa.querySelectorAll(".sf-col").forEach(function (c) { c.classList.remove("foco"); });
      col.classList.add("foco");
      dica.innerHTML = "";
      const b = document.createElement("b");
      b.textContent = fmt(p.valor);
      dica.appendChild(document.createTextNode(sfMesNome(p.mes) + ": "));
      dica.appendChild(b);
      if (sfGrafModo === "receita") dica.appendChild(document.createTextNode(" · " + p.qtd + (p.qtd === 1 ? " pagamento" : " pagamentos")));
    });
    caixa.appendChild(col);
    const alvo = max > 0 ? Math.max(4, Math.round(150 * p.valor / max)) : 4;
    requestAnimationFrame(function () { setTimeout(function () { barra.style.height = alvo + "px"; }, 60 + i * 70); });
  });
  const total = pontos.reduce(function (s, p) { return s + p.valor; }, 0);
  dica.textContent = total > 0 ? "Total nos 6 meses: " + fmt(total) : (sfGrafModo === "lojas" ? "Ainda nenhuma empresa nova nesses meses." : "Quando você confirmar um Pix, ele aparece aqui. ✦");
}
sfEl("sfGrafAbas").addEventListener("click", function (e) {
  const b = e.target.closest("button");
  if (!b) return;
  sfGrafModo = b.dataset.g;
  sfEl("sfGrafAbas").querySelectorAll("button").forEach(function (x) { x.classList.toggle("ativo", x === b); });
  sfDesenharGrafico();
});

// ---------- Ranking das melhores lojas ----------
function sfDesenharRanking() {
  const caixa = sfEl("sfRank");
  caixa.innerHTML = "";
  const lista = sfLojasDados.slice();
  if (sfRankModo === "vendas") lista.sort(function (a, b) { return sfNum(b.revenue_30d) - sfNum(a.revenue_30d) || sfNum(b.revenue_all) - sfNum(a.revenue_all); });
  if (sfRankModo === "clientes") lista.sort(function (a, b) { return sfNum(b.customers) - sfNum(a.customers); });
  if (sfRankModo === "antigas") lista.sort(function (a, b) { return new Date(a.created_at || 0) - new Date(b.created_at || 0); });
  if (!lista.length) { caixa.innerHTML = '<p class="sf-vazio-txt">Nenhuma empresa ainda. A primeira vai aparecer aqui. ✦</p>'; return; }
  const chave = sfRankModo === "clientes" ? "customers" : "revenue_30d";
  const max = Math.max.apply(null, lista.map(function (l) { return sfNum(l[chave]); }).concat([0]));
  lista.slice(0, 10).forEach(function (l, i) {
    const s = l.situacao || ["—", "", ""];
    const item = document.createElement("div");
    item.className = "sf-loja" + (sfAberta === l.company_id ? " aberta" : "");
    item.style.animationDelay = (i * 0.04) + "s";
    item.innerHTML = `
      <button type="button" class="sf-loja-topo">
        <span class="sf-pos"></span>
        <span class="sf-loja-nome"><b></b><span></span><div class="sf-loja-barra"><i></i></div></span>
        <span class="sf-loja-valor"><b></b><span></span></span>
      </button>
      <div class="sf-loja-det">
        <div class="sf-mini">
          <div><small>Vendas 30 dias</small><b class="m1"></b></div>
          <div><small>Faturou 30 dias</small><b class="m2"></b></div>
          <div><small>Clientes</small><b class="m3"></b></div>
          <div><small>Produtos</small><b class="m4"></b></div>
        </div>
        <div class="sf-loja-acoes"><span class="sf-chip"></span><span class="sf-det-txt" style="font-size:12.5px;color:var(--muted);flex:1;min-width:140px"></span></div>
      </div>
    `;
    item.querySelector(".sf-pos").textContent = i < 3 ? ["🥇", "🥈", "🥉"][i] : String(i + 1);
    item.querySelector(".sf-loja-nome b").textContent = l.name || l.company_name || "Empresa";
    item.querySelector(".sf-loja-nome > span").textContent = sfQuando(l.last_sale_at) + (l.last_score !== null && l.last_score !== undefined ? " · nota " + l.last_score : "");
    if (sfRankModo === "clientes") {
      item.querySelector(".sf-loja-valor b").textContent = sfNum(l.customers);
      item.querySelector(".sf-loja-valor span").textContent = "clientes";
    } else if (sfRankModo === "antigas") {
      item.querySelector(".sf-loja-valor b").textContent = l.created_at ? new Date(l.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "—";
      item.querySelector(".sf-loja-valor span").textContent = "chegou";
    } else {
      item.querySelector(".sf-loja-valor b").textContent = moeda(sfNum(l.revenue_30d));
      item.querySelector(".sf-loja-valor span").textContent = "vendeu em 30 dias";
    }
    item.querySelector(".m1").textContent = sfNum(l.sales_30d);
    item.querySelector(".m2").textContent = moeda(sfNum(l.revenue_30d));
    item.querySelector(".m3").textContent = sfNum(l.customers);
    item.querySelector(".m4").textContent = sfNum(l.products);
    const chip = item.querySelector(".sf-chip");
    chip.textContent = s[0];
    if (s[1]) chip.classList.add(s[1]);
    item.querySelector(".sf-det-txt").textContent = (s[2] ? s[2] + " · " : "") + "já vendeu " + moeda(sfNum(l.revenue_all)) + " com a ARYA";
    const acoes = item.querySelector(".sf-loja-acoes");
    if (l.status !== "lifetime") acoes.appendChild(criarBotao("Liberar para sempre", "btn btn-ghost btn-small", function () { fdStatus(l.company_id, "lifetime"); }));
    else acoes.appendChild(criarBotao("Tirar vitalício", "btn btn-ghost btn-small", function () { fdStatus(l.company_id, "trial"); }));
    item.querySelector(".sf-loja-topo").addEventListener("click", function () {
      sfAberta = sfAberta === l.company_id ? null : l.company_id;
      caixa.querySelectorAll(".sf-loja").forEach(function (x) { if (x !== item) x.classList.remove("aberta"); });
      item.classList.toggle("aberta", sfAberta === l.company_id);
    });
    caixa.appendChild(item);
    const largura = sfRankModo === "antigas" ? 100 : (max > 0 ? Math.round(100 * sfNum(l[chave]) / max) : 0);
    setTimeout(function () { item.querySelector(".sf-loja-barra i").style.width = largura + "%"; }, 120 + i * 60);
  });
}
sfEl("sfRankAbas").addEventListener("click", function (e) {
  const b = e.target.closest("button");
  if (!b) return;
  sfRankModo = b.dataset.r;
  sfEl("sfRankAbas").querySelectorAll("button").forEach(function (x) { x.classList.toggle("ativo", x === b); });
  sfDesenharRanking();
});

// ---------- Saúde das lojas ----------
function sfGrupo(l) {
  if (sfNum(l.sales_7d) > 0) return "ativas";
  if (sfNum(l.sales_30d) > 0) return "esfriando";
  return "paradas";
}
function sfDesenharSaude(filtro) {
  const g = { ativas: [], esfriando: [], paradas: [] };
  sfLojasDados.forEach(function (l) { g[sfGrupo(l)].push(l); });
  sfEl("sfS1").textContent = g.ativas.length;
  sfEl("sfS2").textContent = g.esfriando.length;
  sfEl("sfS3").textContent = g.paradas.length;
  sfEl("sfSaude").querySelectorAll("button").forEach(function (b) { b.classList.toggle("ativo", b.dataset.s === filtro); });
  const lista = sfEl("sfSaudeLista");
  if (!filtro) return;
  lista.innerHTML = "";
  if (!g[filtro].length) { lista.innerHTML = '<span class="sf-vazio-txt">Nenhuma empresa aqui. ✦</span>'; return; }
  g[filtro].forEach(function (l) {
    const s = document.createElement("span");
    s.textContent = l.name || "Empresa";
    s.title = sfQuando(l.last_sale_at);
    lista.appendChild(s);
  });
}
sfEl("sfSaude").addEventListener("click", function (e) {
  const b = e.target.closest("button");
  if (b) sfDesenharSaude(b.dataset.s);
});

// ---------- Satisfação (nota de 0 a 10) ----------
function sfDesenharSatisfacao(feedback) {
  const notas = feedback.map(function (f) { return sfNum(f.score); });
  const dist = sfEl("sfDist");
  const coments = sfEl("sfComents");
  dist.innerHTML = "";
  coments.innerHTML = "";
  const cont = new Array(11).fill(0);
  notas.forEach(function (n) { cont[n]++; });
  const max = Math.max.apply(null, cont);
  cont.forEach(function (c, n) {
    const d = document.createElement("div");
    d.className = n <= 6 ? "det" : n <= 8 ? "neu" : "pro";
    d.title = c + (c === 1 ? " empresa deu nota " : " empresas deram nota ") + n;
    const i = document.createElement("i");
    const s = document.createElement("span");
    s.textContent = n;
    d.appendChild(i);
    d.appendChild(s);
    dist.appendChild(d);
    setTimeout(function () { i.style.height = (max > 0 ? Math.max(3, Math.round(66 * c / max)) : 3) + "px"; }, 80 + n * 40);
  });
  if (!notas.length) {
    sfEl("sfNps").textContent = "—";
    sfEl("sfNpsTxt").textContent = "sem avaliações ainda";
    sfEl("sfSat").textContent = "—";
    sfEl("sfSatTxt").textContent = "as empresas avaliam dentro do app";
    coments.innerHTML = '<p class="sf-vazio-txt">Quando uma empresa usar a ARYA por alguns minutos, ela recebe a pergunta "De 0 a 10, quanto você indicaria a ARYA?". As respostas aparecem aqui.</p>';
    return;
  }
  const pro = notas.filter(function (n) { return n >= 9; }).length;
  const det = notas.filter(function (n) { return n <= 6; }).length;
  const nps = Math.round(100 * (pro - det) / notas.length);
  const media = notas.reduce(function (s, n) { return s + n; }, 0) / notas.length;
  sfEl("sfNps").textContent = (nps > 0 ? "+" : "") + nps;
  sfEl("sfNpsTxt").textContent = nps >= 50 ? "excelente · elas amam" : nps >= 0 ? "bom · dá para melhorar" : "atenção · ouça as empresas";
  sfEl("sfSat").textContent = media.toFixed(1).replace(".", ",") + " / 10";
  sfEl("sfSatTxt").textContent = notas.length + (notas.length === 1 ? " avaliação" : " avaliações") + " · " + pro + " fãs";
  feedback.forEach(function (f) {
    const c = document.createElement("div");
    c.className = "sf-coment";
    c.innerHTML = '<div class="sf-coment-topo"><span><b></b> · <span class="q"></span></span><span class="sf-nota"></span></div><p></p>';
    c.querySelector("b").textContent = f.company_name || "Empresa";
    c.querySelector(".q").textContent = new Date(f.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    c.querySelector(".sf-nota").textContent = f.score;
    c.querySelector("p").textContent = f.comment || "Deu a nota sem comentário.";
    if (!f.comment) c.querySelector("p").style.color = "var(--muted)";
    coments.appendChild(c);
  });
}

// ---------- Minha história (fotos + marcos) ----------
function sfFotoHistoria(i) { return "img/historia-" + (i + 1) + ".jpg"; }
function sfDesenharHistoria() {
  const caixa = sfEl("sfHist");
  caixa.innerHTML = "";
  SF_HISTORIA.forEach(function (h, i) {
    const cap = document.createElement("button");
    cap.type = "button";
    cap.className = "sf-cap";
    cap.innerHTML = '<div class="sf-cap-foto"><div class="sf-vazio"><b></b><span>Envie a foto<br>img/historia-' + (i + 1) + '.jpg</span></div><span class="sf-data"></span></div><div class="sf-cap-txt"><b></b><p></p></div>';
    cap.querySelector(".sf-vazio b").textContent = String(i + 1).padStart(2, "0");
    cap.querySelector(".sf-data").textContent = h.data;
    cap.querySelector(".sf-cap-txt b").textContent = h.titulo;
    cap.querySelector(".sf-cap-txt p").textContent = h.texto;
    const img = document.createElement("img");
    img.alt = h.titulo;
    img.loading = "lazy";
    img.style.position = "absolute";
    img.style.inset = "0";
    img.onerror = function () { img.remove(); };
    img.src = sfFotoHistoria(i);
    cap.querySelector(".sf-cap-foto").insertBefore(img, cap.querySelector(".sf-data"));
    cap.addEventListener("click", function () { sfAbrirLuz(i); });
    caixa.appendChild(cap);
  });
}
let sfLuzAtual = 0;
function sfAbrirLuz(i) {
  sfLuzAtual = (i + SF_HISTORIA.length) % SF_HISTORIA.length;
  const h = SF_HISTORIA[sfLuzAtual];
  const foto = sfEl("sfLuzFoto");
  foto.innerHTML = "";
  const img = document.createElement("img");
  img.alt = h.titulo;
  img.onerror = function () { img.remove(); };
  img.src = sfFotoHistoria(sfLuzAtual);
  foto.appendChild(img);
  sfEl("sfLuzData").textContent = h.data + " · capítulo " + (sfLuzAtual + 1) + " de " + SF_HISTORIA.length;
  sfEl("sfLuzTitulo").textContent = h.titulo;
  sfEl("sfLuzTexto").textContent = h.texto;
  sfLuz.hidden = false;
}
sfEl("sfLuzFechar").addEventListener("click", function () { sfLuz.hidden = true; });
sfEl("sfLuzAnt").addEventListener("click", function () { sfAbrirLuz(sfLuzAtual - 1); });
sfEl("sfLuzProx").addEventListener("click", function () { sfAbrirLuz(sfLuzAtual + 1); });
sfLuz.addEventListener("click", function (e) { if (e.target === sfLuz) sfLuz.hidden = true; });
document.addEventListener("keydown", function (e) {
  if (sfLuz.hidden) return;
  if (e.key === "Escape") sfLuz.hidden = true;
  if (e.key === "ArrowLeft") sfAbrirLuz(sfLuzAtual - 1);
  if (e.key === "ArrowRight") sfAbrirLuz(sfLuzAtual + 1);
});

// ---------- Pix para confirmar ----------
function sfDesenharPix(pend) {
  const card = sfEl("sfPixCard");
  const avisos = sfEl("fdAvisos");
  card.hidden = !pend.length;
  sfEl("sfChipPix").hidden = !pend.length;
  sfEl("sfChipPixN").textContent = pend.length;
  avisos.innerHTML = "";
  pend.forEach(function (l) {
    const div = document.createElement("div");
    div.className = "fd-aviso";
    div.innerHTML = '<span class="fd-ic">⚡</span><div class="fd-txt"><b></b><span></span></div>';
    div.querySelector("b").textContent = l.company_name + " · " + moeda(l.claim_amount);
    div.querySelector(".fd-txt span").textContent = "Avisou em " + new Date(l.claim_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " · código " + l.claim_reference;
    div.appendChild(criarBotao("✓ Recebi", "btn btn-small", function () { fdDecidir(l.claim_id, true); }));
    div.appendChild(criarBotao("Não recebi", "btn btn-ghost btn-small", function () { fdDecidir(l.claim_id, false); }));
    avisos.appendChild(div);
  });
}

// ---------- Carregar tudo ----------
fdCarregar = async function () {
  sfSaudacao();
  sfDesenharHistoria();
  const erro = sfEl("sfErro");
  erro.innerHTML = "";
  const cliente = await iniciarSupabase();
  const resp = await Promise.all([cliente.rpc("founder_overview"), cliente.rpc("founder_insights")]);
  const r1 = resp[0];
  const r2 = resp[1];
  if (r1.error) {
    erro.innerHTML = '<div class="sf-erro"></div>';
    erro.firstChild.textContent = "Não foi possível carregar as empresas: " + r1.error.message;
    return;
  }
  const overview = r1.data || [];
  const insights = r2.error ? null : (r2.data || {});
  if (r2.error) {
    erro.innerHTML = '<div class="sf-erro"></div>';
    erro.firstChild.textContent = "Falta rodar o SQL da Parte 42 no Supabase para ver receita, ranking e satisfação. (" + r2.error.message + ")";
  }

  // Junta a situação da assinatura (Parte 41) com os números de cada loja (Parte 42)
  const extra = {};
  ((insights && insights.lojas) || []).forEach(function (l) { extra[l.company_id] = l; });
  sfLojasDados = overview.map(function (o) {
    const e = extra[o.company_id] || {};
    return Object.assign({ name: o.company_name, sales_30d: o.sales_30d }, e, {
      company_id: o.company_id, status: o.status, paid_until: o.paid_until, trial_ends_at: o.trial_ends_at, situacao: fdSituacao(o)
    });
  });
  sfReceitas = (insights && insights.receitas) || [];

  const ativas = sfLojasDados.filter(function (l) { return l.situacao[0] === "Ativa"; }).length;
  const vitalicias = sfLojasDados.filter(function (l) { return l.situacao[0] === "Vitalícia"; }).length;
  const teste = sfLojasDados.filter(function (l) { return l.situacao[0] === "Teste grátis"; }).length;
  const preco = pxConfig && pxConfig.price ? Number(pxConfig.price) : 49;
  const pend = overview.filter(function (l) { return l.claim_id; });

  sfEl("sfChipLojas").textContent = sfLojasDados.length;
  sfContar(sfEl("sfRecebido"), insights ? sfNum(insights.recebido_total) : 0, true);
  const mesAtual = sfReceitas.length ? sfNum(sfReceitas[sfReceitas.length - 1].valor) : 0;
  sfEl("sfRecebidoTxt").textContent = insights ? moeda(mesAtual) + " neste mês" : "rode o SQL da Parte 42";
  sfContar(sfEl("sfMrr"), ativas * preco, true);
  sfEl("sfMrrTxt").textContent = ativas + (ativas === 1 ? " empresa pagante" : " empresas pagantes") + " × " + moeda(preco);
  sfContar(sfEl("sfLojas"), ativas, false);
  sfEl("sfLojasTxt").textContent = "pagando · " + teste + " em teste" + (vitalicias ? " · " + vitalicias + " vitalícia(s)" : "");

  // Meta
  const pct = Math.min(1, ativas / SF_META_LOJAS);
  const anel = sfEl("sfAnel");
  const volta = 2 * Math.PI * 72;
  anel.style.strokeDasharray = volta;
  anel.style.strokeDashoffset = volta;
  setTimeout(function () { anel.style.strokeDashoffset = volta * (1 - pct); }, 150);
  sfContar(sfEl("sfMetaNum"), ativas, false);
  sfEl("sfF1").textContent = sfLojasDados.length;
  sfEl("sfF2").textContent = teste;
  sfEl("sfF3").textContent = ativas;

  sfDesenharPix(pend);
  sfDesenharGrafico();
  sfDesenharRanking();
  sfDesenharSaude(null);
  sfDesenharSatisfacao((insights && insights.feedback) || []);
};
sfEl("fdAtualizar").addEventListener("click", function () { fdCarregar(); avisar("Números atualizados ✦"); });

// ---------- Para as lojas: "De 0 a 10, quanto você indicaria a ARYA?" ----------
const sfAva = document.createElement("div");
sfAva.className = "sf-ava";
sfAva.hidden = true;
sfAva.innerHTML = `
  <button type="button" class="sf-ava-x" aria-label="Agora não">✕</button>
  <h4>De 0 a 10, quanto você indicaria a ARYA para outra empresa?</h4>
  <p>Sua resposta vai direto para a fundadora e ajuda a ARYA a melhorar.</p>
  <div class="sf-ava-notas"></div>
  <div class="sf-ava-legenda"><span>Nada provável</span><span>Com certeza</span></div>
  <textarea maxlength="1000" placeholder="Conte o que você mais gosta ou o que podemos melhorar (opcional)"></textarea>
  <div class="sf-ava-acoes">
    <button type="button" class="btn btn-ghost btn-small sf-ava-depois">Agora não</button>
    <button type="button" class="btn btn-small sf-ava-enviar" disabled>Enviar</button>
  </div>
`;
document.body.appendChild(sfAva);
let sfAvaNota = null;
const sfAvaNotas = sfAva.querySelector(".sf-ava-notas");
for (let n = 0; n <= 10; n++) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = n;
  b.addEventListener("click", function () {
    sfAvaNota = n;
    sfAvaNotas.querySelectorAll("button").forEach(function (x) { x.classList.toggle("ativo", x === b); });
    sfAva.querySelector(".sf-ava-enviar").disabled = false;
  });
  sfAvaNotas.appendChild(b);
}
function sfAvaAdiar() {
  sfAva.hidden = true;
  try { localStorage.setItem("arya_avaliacao_depois", String(Date.now())); } catch (e) { /* sem armazenamento */ }
}
sfAva.querySelector(".sf-ava-x").addEventListener("click", sfAvaAdiar);
sfAva.querySelector(".sf-ava-depois").addEventListener("click", sfAvaAdiar);
sfAva.querySelector(".sf-ava-enviar").addEventListener("click", async function () {
  const botao = this;
  if (sfAvaNota === null) return;
  botao.disabled = true;
  botao.textContent = "Enviando...";
  try {
    const cliente = await iniciarSupabase();
    const r = await cliente.rpc("submit_feedback", { p_score: sfAvaNota, p_comment: sfAva.querySelector("textarea").value });
    if (r.error) throw r.error;
    sfAva.hidden = true;
    avisar("✦ Obrigada! Sua opinião chegou na fundadora.");
  } catch (e) {
    console.error(e);
    botao.disabled = false;
    botao.textContent = "Enviar";
    avisar("Não consegui enviar: " + (e.message || e));
  }
});

let sfAvaTimer = null;
async function sfAvaVerificar() {
  clearTimeout(sfAvaTimer);
  sfAva.hidden = true;
  try {
    const adiado = Number(localStorage.getItem("arya_avaliacao_depois") || 0);
    if (Date.now() - adiado < 3 * 86400000) return; // tocou em "Agora não": pergunta de novo em 3 dias
  } catch (e) { /* sem armazenamento */ }
  const cliente = await iniciarSupabase();
  const f = await cliente.rpc("is_founder");
  if (!f.error && f.data === true) return; // a fundadora não avalia a si mesma
  const r = await cliente.rpc("my_last_feedback");
  if (r.error) return; // SQL da Parte 42 ainda não rodou
  if (r.data && Date.now() - new Date(r.data).getTime() < 30 * 86400000) return; // já avaliou nos últimos 30 dias
  sfAvaTimer = setTimeout(function () { sfAva.hidden = false; }, 90000); // aparece depois de 1min30 de uso
}

iniciarSupabase().then(function (cliente) {
  cliente.auth.onAuthStateChange(function (evento, sessao) {
    if (!sessao) { clearTimeout(sfAvaTimer); sfAva.hidden = true; return; }
    if (evento === "SIGNED_IN" || evento === "INITIAL_SESSION") setTimeout(sfAvaVerificar, 1500);
  });
});
// FIM DA PARTE 42

