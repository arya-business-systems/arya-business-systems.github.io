// =========================================================
// ARYA - arya-tema.js (passo 0.4: botão de tema claro e escuro)
// O tema claro é o oficial. A escolha fica salva no aparelho.
// =========================================================
(function () {
  const CHAVE = "arya_tema";
  const raiz = document.documentElement;
  const LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  const SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"/></svg>';
  let botao = null;

  function lerEscolha() {
    try { return localStorage.getItem(CHAVE) === "escuro" ? "escuro" : "claro"; }
    catch (e) { return "claro"; }
  }

  function aplicar(tema) {
    const escuro = tema === "escuro";
    if (escuro) raiz.setAttribute("data-tema", "escuro");
    else raiz.removeAttribute("data-tema");
    const barra = document.querySelector('meta[name="theme-color"]');
    if (barra) barra.setAttribute("content", escuro ? "#0e0e10" : "#fafafa");
    if (botao) {
      botao.innerHTML = escuro ? SOL : LUA;
      const texto = escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro";
      botao.setAttribute("aria-label", texto);
      botao.title = texto;
    }
  }

  // Aplica antes de a tela aparecer, para não piscar
  aplicar(lerEscolha());

  function criarBotao() {
    const topo = document.querySelector(".topbar");
    if (!topo || botao) return;
    botao = document.createElement("button");
    botao.type = "button";
    botao.id = "btnTema";
    botao.className = "tema-botao";
    botao.addEventListener("click", function () {
      const novo = raiz.getAttribute("data-tema") === "escuro" ? "claro" : "escuro";
      try { localStorage.setItem(CHAVE, novo); } catch (e) { /* sem armazenamento */ }
      aplicar(novo);
    });
    const sair = document.getElementById("btnSair");
    if (sair) topo.insertBefore(botao, sair);
    else topo.appendChild(botao);
    aplicar(lerEscolha());
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", criarBotao);
  else criarBotao();
})();
