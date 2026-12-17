/* =========================================================
   ARYA — Site vivo
   Arquivo único para as experiências interativas do site.
   Ligado no index.html com <script src="arya-vivo.js"></script> antes do </body>.
   Módulos:
     1) Pergunte à sua loja
   Tudo aqui usa uma LOJA DE EXEMPLO (dados de demonstração).
   ========================================================= */
(function () {
  "use strict";
  var calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function brl(n) { return "R$ " + Math.round(n).toLocaleString("pt-BR"); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function contar(alvoEl, valor, formato, dur) {
    if (calmo) { alvoEl.textContent = formato(valor); return; }
    var ini = null;
    function passo(t) {
      if (!ini) ini = t;
      var p = Math.min(1, (t - ini) / dur);
      alvoEl.textContent = formato(valor * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }
  function depois(ms, fn) { return setTimeout(fn, calmo ? 0 : ms); }

  /* =======================================================
     1) PERGUNTE À SUA LOJA
     ======================================================= */
  (function perguntes() {
    var ancora = document.getElementById("galeria");
    var secaoGaleria = ancora && ancora.closest("section");
    if (!secaoGaleria || document.getElementById("pergunte")) return;

    var css = `
    #pergunte{padding:120px 0 110px;position:relative;overflow:hidden}
    #pergunte::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
      background:radial-gradient(600px 380px at 50% 0%,rgba(255,255,255,.08),transparent 70%)}
    .pg-selo{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:#a3a3a3;
      border:1px solid #2a2a2a;border-radius:999px;padding:8px 16px;margin-bottom:22px}
    .pg-selo i{width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 10px #22c55e;animation:pgPisca 1.6s infinite}
    @keyframes pgPisca{50%{opacity:.3}}
    .pg-palco{margin:56px auto 0;max-width:1040px;display:grid;grid-template-columns:320px 1fr;gap:20px;text-align:left}
    .pg-lado{display:flex;flex-direction:column;gap:10px}
    .pg-q{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:15px 16px;border-radius:16px;border:1px solid #262626;
      background:#0a0a0a;color:#d4d4d4;font:500 15px Inter,system-ui,sans-serif;cursor:pointer;transition:border-color .25s,background .25s,color .25s,transform .25s}
    .pg-q span.ic{width:32px;height:32px;flex:none;border-radius:10px;display:grid;place-items:center;background:#171717;font-size:15px;transition:background .25s}
    .pg-q.ativo{border-color:#fff;background:#fff;color:#000}
    .pg-q.ativo span.ic{background:#000;color:#fff}
    @media (hover:hover){.pg-q:not(.ativo):hover{border-color:#525252;transform:translateX(4px)}}
    .pg-escreve{display:flex;gap:8px;margin-top:6px}
    .pg-escreve input{flex:1;min-width:0;height:48px;border-radius:14px;border:1px solid #262626;background:#050505;color:#fff;padding:0 14px;
      font:400 16px Inter,system-ui,sans-serif;outline:none;transition:border-color .2s}
    .pg-escreve input:focus{border-color:#737373}
    .pg-escreve button{height:48px;padding:0 16px;border-radius:14px;background:#fff;color:#000;border:0;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}
    .pg-tela{position:relative;min-height:470px;border-radius:26px;border:1px solid #262626;background:linear-gradient(180deg,#0d0d0d,#050505);
      padding:26px;overflow:hidden}
    .pg-tela::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:26px;
      background:radial-gradient(400px 200px at var(--lx,80%) -10%,rgba(255,255,255,.07),transparent 70%)}
    .pg-topo{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:20px}
    .pg-topo b{font:400 14px Michroma,Inter,sans-serif;letter-spacing:.2em}
    .pg-topo small{font-size:12px;color:#737373}
    .pg-pergunta{display:inline-block;max-width:85%;margin-left:auto;padding:11px 15px;border-radius:16px 16px 4px 16px;background:#fff;color:#000;
      font-size:15px;font-weight:500;animation:pgEntra .4s ease}
    .pg-linha-p{display:flex;justify-content:flex-end}
    .pg-lendo{margin-top:18px;display:flex;align-items:center;gap:12px;color:#a3a3a3;font-size:14px;animation:pgEntra .4s ease}
    .pg-orbe{width:30px;height:30px;flex:none;border-radius:50%;position:relative;background:radial-gradient(circle at 35% 30%,#fff,#737373 60%,#262626);
      animation:pgGira 1.2s linear infinite}
    .pg-orbe::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid rgba(255,255,255,.25);animation:pgOnda 1.2s ease-out infinite}
    @keyframes pgGira{to{transform:rotate(360deg)}}
    @keyframes pgOnda{from{transform:scale(.8);opacity:1}to{transform:scale(1.5);opacity:0}}
    .pg-lendo em{font-style:normal;color:#fff;font-variant-numeric:tabular-nums}
    .pg-resp{margin-top:18px;animation:pgEntra .5s ease}
    .pg-texto{font-size:17px;line-height:1.55;color:#e5e5e5;min-height:2.6em}
    .pg-texto b{color:#fff}
    .pg-viz{margin-top:20px}
    .pg-porque{margin-top:18px;font-size:13px;color:#737373;border-top:1px solid #1f1f1f;padding-top:12px;opacity:0;transition:opacity .6s ease}
    .pg-porque.ver{opacity:1}
    .pg-porque b{color:#a3a3a3;font-weight:600}
    .pg-aviso{margin-top:16px;font-size:12.5px;color:#737373}
    @keyframes pgEntra{from{opacity:0;transform:translateY(8px)}}
    .pg-palavra{opacity:0;display:inline;animation:pgPal .35s ease forwards}
    @keyframes pgPal{to{opacity:1}}

    /* visualizações */
    .pv-cascata{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:end;height:190px}
    .pv-col{display:flex;flex-direction:column;justify-content:flex-end;height:100%;gap:8px;text-align:center}
    .pv-col .bar{border-radius:12px 12px 4px 4px;height:0;transition:height 1.1s cubic-bezier(.2,.8,.2,1)}
    .pv-col small{font-size:12px;color:#737373}
    .pv-col strong{font-size:16px;font-variant-numeric:tabular-nums}
    .pv-lista{display:grid;gap:10px}
    .pv-item{display:grid;grid-template-columns:1fr auto;gap:6px 12px;padding:13px 14px;border-radius:14px;background:#111;border:1px solid #1f1f1f;
      opacity:0;transform:translateX(-10px);transition:opacity .5s ease,transform .5s ease}
    .pv-item.ver{opacity:1;transform:none}
    .pv-item b{font-size:14.5px}
    .pv-item span{font-size:13px;color:#a3a3a3;text-align:right}
    .pv-trilho{grid-column:1/-1;height:6px;border-radius:6px;background:#222;overflow:hidden}
    .pv-trilho i{display:block;height:100%;width:100%;border-radius:6px;transition:width 1.4s cubic-bezier(.2,.8,.2,1)}
    .pv-alerta{color:#f87171!important;font-weight:600}
    .pv-gente{display:grid;gap:10px}
    .pv-pessoa{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#111;border:1px solid #1f1f1f;
      opacity:0;transform:scale(.96);transition:opacity .5s ease,transform .5s ease}
    .pv-pessoa.ver{opacity:1;transform:none}
    .pv-av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#000;font-weight:700;font-size:14px;flex:none}
    .pv-pessoa .pv-info{flex:1;min-width:0}
    .pv-pessoa b{display:block;font-size:14.5px}
    .pv-pessoa small{color:#a3a3a3;font-size:12.5px}
    .pv-zap{font-size:12.5px;font-weight:600;padding:8px 12px;border-radius:999px;background:#22c55e;color:#03250f;white-space:nowrap}
    .pv-semana{display:flex;align-items:flex-end;gap:10px;height:190px;padding-top:24px}
    .pv-dia{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:8px;position:relative}
    .pv-dia i{width:100%;max-width:46px;border-radius:10px 10px 4px 4px;background:#333;height:0;transition:height 1s cubic-bezier(.2,.8,.2,1)}
    .pv-dia small{font-size:12px;color:#737373}
    .pv-dia.top i{background:#fff;box-shadow:0 0 30px rgba(255,255,255,.35)}
    .pv-dia.top small{color:#fff;font-weight:600}
    .pv-coroa{position:absolute;top:-4px;font-size:12px;font-weight:700;background:#fff;color:#000;border-radius:999px;padding:3px 9px;
      opacity:0;transform:translateY(8px);transition:opacity .5s ease 1s,transform .5s ease 1s}
    .pv-semana.ver .pv-coroa{opacity:1;transform:none}
    .pv-mesa-total{font-size:clamp(34px,5vw,52px);font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
    .pv-pilha{display:flex;height:16px;border-radius:10px;overflow:hidden;background:#1a1a1a;margin:14px 0 16px}
    .pv-pilha i{height:100%;width:0;transition:width 1s cubic-bezier(.2,.8,.2,1)}
    .pv-leg{display:grid;gap:8px}
    .pv-leg div{display:flex;align-items:center;gap:10px;font-size:14px;color:#d4d4d4;opacity:0;transition:opacity .5s ease}
    .pv-leg div.ver{opacity:1}
    .pv-leg div i{width:10px;height:10px;border-radius:3px;flex:none}
    .pv-leg div b{margin-left:auto;font-variant-numeric:tabular-nums}

    @media (max-width:860px){
      .pg-palco{grid-template-columns:1fr}
      .pg-lado{flex-direction:row;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      .pg-lado::-webkit-scrollbar{display:none}
      .pg-q{flex:none;width:auto;padding:11px 14px;font-size:14px}
      .pg-q span.ic{width:26px;height:26px;font-size:13px}
      .pg-escreve{order:5;flex:none;width:100%;display:none}
      .pg-escreve-mob{display:flex!important}
      .pg-tela{min-height:440px;padding:20px}
    }
    @media (min-width:861px){.pg-escreve-mob{display:none!important}}
    @media (max-width:520px){.pv-zap-l{display:none}.pv-item{grid-template-columns:1fr}.pv-item span{text-align:left}}
    `;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    /* ---------- dados da loja de exemplo ---------- */
    var P = [
      { id: "lucro", ic: "R$", q: "Quanto lucrei este mês?", lendo: 142, lendoTxt: "vendas",
        texto: "Neste mês você vendeu <b>R$ 18.490</b>. Tirando o custo das peças, sobraram <b>R$ 7.320</b> de lucro bruto: <b>39%</b> de margem.",
        porque: "Somei as 142 vendas do mês e subtraí o custo de cada peça vendida.", viz: vizLucro },
      { id: "repor", ic: "↻", q: "O que devo repor primeiro?", lendo: 86, lendoTxt: "produtos e tamanhos",
        texto: "Repor primeiro a <b>Camiseta oversized M</b>: no ritmo atual, ela acaba em <b>2 dias</b>. A <b>Meia cano alto</b> já zerou.",
        porque: "Comparei o estoque de cada tamanho com a média de vendas dos últimos 14 dias.", viz: vizRepor },
      { id: "voltar", ic: "♡", q: "Quem pode voltar a comprar?", lendo: 318, lendoTxt: "clientes",
        texto: "<b>3 clientes</b> que compravam todo mês estão há mais de 30 dias sem voltar. Juntos, eles costumam gastar <b>R$ 760</b>.",
        porque: "Olhei o intervalo normal entre as compras de cada cliente e quem passou dele.", viz: vizVoltar },
      { id: "dia", ic: "★", q: "Qual é o meu melhor dia?", lendo: 90, lendoTxt: "dias de venda",
        texto: "Seu melhor dia é <b>sábado</b>: <b>31%</b> do faturamento. Programe posts e promoções para a <b>sexta à noite</b>.",
        porque: "Somei o faturamento por dia da semana nos últimos 90 dias.", viz: vizDia },
      { id: "mesa", ic: "◎", q: "Quanto estou deixando na mesa?", lendo: 214, lendoTxt: "orçamentos, clientes e produtos",
        texto: "Tem cerca de <b>R$ 2.140</b> esperando por você: orçamentos sem resposta, clientes sumidos e peças paradas.",
        porque: "Somei orçamentos abertos, o gasto médio dos clientes inativos e o valor das peças sem venda há 45 dias.", viz: vizMesa }
    ];

    /* ---------- montar a seção ---------- */
    var sec = el("section", "secao centro");
    sec.id = "pergunte";
    sec.innerHTML =
      '<div class="faixa">' +
        '<span class="pg-selo"><i></i>Inteligência ARYA</span>' +
        '<h2 class="titulo">Pergunte à sua loja.</h2>' +
        '<p class="texto">Toque numa pergunta. A ARYA lê os números e responde na hora, <span class="destaque-texto">sempre explicando o porquê</span>.</p>' +
        '<div class="pg-palco">' +
          '<div class="pg-lado" role="tablist" aria-label="Perguntas"></div>' +
          '<div class="pg-tela" aria-live="polite">' +
            '<div class="pg-topo"><b>ARYA</b><small>Loja de exemplo · dados de demonstração</small></div>' +
            '<div class="pg-conversa"></div>' +
          '</div>' +
        '</div>' +
        '<p class="pg-aviso">Na sua loja, as respostas vêm dos seus números de verdade.</p>' +
      '</div>';
    secaoGaleria.parentNode.insertBefore(sec, secaoGaleria);

    var lado = sec.querySelector(".pg-lado");
    var conversa = sec.querySelector(".pg-conversa");
    var tela = sec.querySelector(".pg-tela");
    var botoes = [];
    P.forEach(function (p, i) {
      var b = el("button", "pg-q", '<span class="ic"></span><span class="tx"></span>');
      b.type = "button"; b.setAttribute("role", "tab");
      b.querySelector(".ic").textContent = p.ic;
      b.querySelector(".tx").textContent = p.q;
      b.addEventListener("click", function () { mexeu = true; responder(i); });
      lado.appendChild(b); botoes.push(b);
    });

    // Caixa para escrever (computador: embaixo das perguntas; celular: embaixo da tela)
    function caixa(extra) {
      var f = el("form", "pg-escreve" + (extra ? " " + extra : ""));
      f.innerHTML = '<input type="text" placeholder="Ou escreva sua pergunta..." aria-label="Escreva sua pergunta" maxlength="120"><button type="submit">Perguntar</button>';
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = f.querySelector("input"), t = inp.value.trim();
        if (!t) return;
        mexeu = true; inp.value = ""; inp.blur();
        entender(t);
      });
      return f;
    }
    lado.appendChild(caixa());
    var cxMob = caixa("pg-escreve-mob"); cxMob.style.marginTop = "14px";
    sec.querySelector(".pg-palco").appendChild(cxMob);

    // Entende a pergunta escrita por palavras-chave
    var chaves = [
      ["lucro", /lucr|ganh|sobr|margem|fatur|vend[ie] quanto|dinheiro do m[eê]s/],
      ["repor", /repor|estoque|acab|falt|comprar mercadoria|reposi|zer/],
      ["voltar", /client|volt|sumi|inativ|fideli|recompra/],
      ["dia", /dia|semana|s[aá]bado|hor[aá]rio|quando vend|melhor/],
      ["mesa", /mesa|perd|deixando|or[cç]amento|parad|oportunid/]
    ];
    function semAcento(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    function entender(t) {
      var s = semAcento(t);
      for (var k = 0; k < chaves.length; k++) {
        if (chaves[k][1].test(s)) {
          var idx = P.findIndex(function (p) { return p.id === chaves[k][0]; });
          responder(idx, t); return;
        }
      }
      naoEntendi(t);
    }

    var vez = 0, timers = [];
    function limpar() { vez++; timers.forEach(clearTimeout); timers = []; }
    function agenda(ms, fn) { var v = vez; timers.push(depois(ms, function () { if (v === vez) fn(); })); }

    function balaoPergunta(txt) {
      var l = el("div", "pg-linha-p"); var b = el("div", "pg-pergunta"); b.textContent = txt; l.appendChild(b); return l;
    }

    function responder(i, textoDigitado) {
      limpar();
      var p = P[i];
      botoes.forEach(function (b, k) { b.classList.toggle("ativo", k === i); b.setAttribute("aria-selected", k === i ? "true" : "false"); });
      if (window.innerWidth <= 860 && botoes[i].scrollIntoView) {
        try { lado.scrollTo({ left: botoes[i].offsetLeft - 16, behavior: calmo ? "auto" : "smooth" }); } catch (e) {}
      }
      tela.style.setProperty("--lx", (20 + i * 15) + "%");
      conversa.innerHTML = "";
      conversa.appendChild(balaoPergunta(textoDigitado || p.q));

      var lendo = el("div", "pg-lendo", '<div class="pg-orbe"></div><span>Lendo <em>0</em> ' + p.lendoTxt + '...</span>');
      agenda(250, function () {
        conversa.appendChild(lendo);
        contar(lendo.querySelector("em"), p.lendo, function (n) { return Math.round(n).toLocaleString("pt-BR"); }, 900);
      });
      agenda(1250, function () {
        lendo.remove();
        var r = el("div", "pg-resp", '<div class="pg-texto"></div><div class="pg-viz"></div><div class="pg-porque"></div>');
        conversa.appendChild(r);
        escrever(r.querySelector(".pg-texto"), p.texto);
        agenda(500, function () { p.viz(r.querySelector(".pg-viz")); });
        var pq = r.querySelector(".pg-porque");
        pq.innerHTML = "<b>Por que eu digo isso?</b> " + p.porque;
        agenda(2000, function () { pq.classList.add("ver"); });
      });
    }

    function naoEntendi(t) {
      limpar();
      botoes.forEach(function (b) { b.classList.remove("ativo"); });
      conversa.innerHTML = "";
      conversa.appendChild(balaoPergunta(t));
      agenda(500, function () {
        var r = el("div", "pg-resp", '<div class="pg-texto"></div>');
        conversa.appendChild(r);
        escrever(r.querySelector(".pg-texto"), "Nesta loja de exemplo eu respondo sobre <b>lucro</b>, <b>estoque</b>, <b>clientes</b>, <b>melhores dias</b> e <b>dinheiro parado</b>. Na sua loja, com os seus dados, eu vou bem além. Toque numa das perguntas.");
      });
    }

    // Texto aparecendo palavra por palavra (mantém o negrito)
    function escrever(alvo, html) {
      if (calmo) { alvo.innerHTML = html; return; }
      var tmp = el("div", null, html), n = 0;
      alvo.innerHTML = "";
      Array.prototype.forEach.call(tmp.childNodes, function (no) {
        var forte = no.nodeType === 1, txt = no.textContent;
        txt.split(/(\s+)/).forEach(function (pedaco) {
          if (!pedaco) return;
          if (/^\s+$/.test(pedaco)) { alvo.appendChild(document.createTextNode(pedaco)); return; }
          var s = el(forte ? "b" : "span", "pg-palavra"); s.textContent = pedaco;
          s.style.animationDelay = (n++ * 45) + "ms";
          alvo.appendChild(s);
        });
      });
    }

    /* ---------- visualizações ---------- */
    function vizLucro(box) {
      var cols = [["Vendido", 18490, "#fff"], ["Custo das peças", 11170, "#3f3f46"], ["Lucro", 7320, "#22c55e"]];
      var g = el("div", "pv-cascata");
      cols.forEach(function (c) {
        var col = el("div", "pv-col", '<strong>R$ 0</strong><div class="bar"></div><small></small>');
        col.querySelector(".bar").style.background = c[2];
        col.querySelector("small").textContent = c[0];
        g.appendChild(col);
      });
      box.appendChild(g);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        g.querySelectorAll(".pv-col").forEach(function (col, k) {
          col.querySelector(".bar").style.height = Math.round(cols[k][1] / 18490 * 140) + "px";
          contar(col.querySelector("strong"), cols[k][1], brl, 1100);
        });
      }); });
    }
    function vizRepor(box) {
      var itens = [["Camiseta oversized M · Preto", "2 em estoque · acaba em 2 dias", 12, "#f87171", true],
                   ["Meia cano alto", "Zerada · 9 vendas no mês", 0, "#f87171", true],
                   ["Calça cargo 40", "6 em estoque · dura 11 dias", 45, "#fbbf24", false],
                   ["Boné aba reta", "14 em estoque · tranquilo", 85, "#ffffff", false]];
      var l = el("div", "pv-lista");
      itens.forEach(function (it, k) {
        var d = el("div", "pv-item", "<b></b><span></span><div class='pv-trilho'><i></i></div>");
        d.querySelector("b").textContent = it[0];
        var sp = d.querySelector("span"); sp.textContent = it[1]; if (it[4]) sp.classList.add("pv-alerta");
        d.querySelector("i").style.background = it[3];
        l.appendChild(d);
        agenda(k * 160, function () {
          d.classList.add("ver");
          depois(200, function () { d.querySelector("i").style.width = it[2] + "%"; });
        });
      });
      box.appendChild(l);
    }
    function vizVoltar(box) {
      var gente = [["MA", "Maria Alves", "Comprava todo mês · última vez há 34 dias"],
                   ["JS", "Júlia Santos", "Ticket médio R$ 280 · há 41 dias"],
                   ["RC", "Rafael Costa", "Cliente fiel · há 38 dias"]];
      var g = el("div", "pv-gente");
      gente.forEach(function (p, k) {
        var d = el("div", "pv-pessoa", '<div class="pv-av"></div><div class="pv-info"><b></b><small></small></div><span class="pv-zap"><span class="pv-zap-l">Chamar no </span>WhatsApp</span>');
        d.querySelector(".pv-av").textContent = p[0];
        d.querySelector("b").textContent = p[1];
        d.querySelector("small").textContent = p[2];
        g.appendChild(d);
        agenda(k * 200, function () { d.classList.add("ver"); });
      });
      box.appendChild(g);
    }
    function vizDia(box) {
      var dias = [["Seg", 38], ["Ter", 46], ["Qua", 52], ["Qui", 49], ["Sex", 70], ["Sáb", 100], ["Dom", 24]];
      var g = el("div", "pv-semana");
      dias.forEach(function (d) {
        var c = el("div", "pv-dia" + (d[1] === 100 ? " top" : ""), (d[1] === 100 ? '<span class="pv-coroa">31%</span>' : "") + "<i></i><small></small>");
        c.querySelector("small").textContent = d[0];
        g.appendChild(c);
      });
      box.appendChild(g);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        g.classList.add("ver");
        g.querySelectorAll(".pv-dia i").forEach(function (b, k) {
          b.style.transitionDelay = (k * 70) + "ms";
          b.style.height = Math.round(dias[k][1] * 1.3) + "px";
        });
      }); });
    }
    function vizMesa(box) {
      var partes = [["Orçamentos sem resposta", 980, "#fff"], ["Clientes que sumiram", 760, "#22c55e"], ["Peças paradas há 45 dias", 400, "#737373"]];
      var tot = el("div", "pv-mesa-total", "R$ 0");
      var pilha = el("div", "pv-pilha");
      var leg = el("div", "pv-leg");
      partes.forEach(function (p) {
        var i = el("i"); i.style.background = p[2]; pilha.appendChild(i);
        var d = el("div", null, "<i></i><span></span><b></b>");
        d.querySelector("i").style.background = p[2];
        d.querySelector("span").textContent = p[0];
        d.querySelector("b").textContent = brl(p[1]);
        leg.appendChild(d);
      });
      box.appendChild(tot); box.appendChild(pilha); box.appendChild(leg);
      contar(tot, 2140, brl, 1300);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        pilha.querySelectorAll("i").forEach(function (i, k) {
          i.style.transitionDelay = (k * 250) + "ms";
          i.style.width = (partes[k][1] / 2140 * 100) + "%";
        });
        leg.querySelectorAll("div").forEach(function (d, k) { agenda(300 + k * 250, function () { d.classList.add("ver"); }); });
      }); });
    }

    /* ---------- começa sozinho quando aparece na tela ---------- */
    var mexeu = false, comecou = false, prox = 0, ciclo = null;
    function visivelAgora() { var r = sec.getBoundingClientRect(); return r.top < window.innerHeight * 0.8 && r.bottom > window.innerHeight * 0.2; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || comecou) return;
        comecou = true;
        responder(0);
        if (!calmo) ciclo = setInterval(function () {
          if (mexeu) { clearInterval(ciclo); return; }
          if (!visivelAgora() || document.hidden) return;
          prox = (prox + 1) % P.length;
          responder(prox);
        }, 9000);
      }, { threshold: 0.35 }).observe(sec);
    } else {
      responder(0);
    }
  })();
})();
