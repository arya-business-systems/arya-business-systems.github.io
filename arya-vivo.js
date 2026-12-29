/* =========================================================
   ARYA — Site vivo
   Arquivo único para as experiências interativas do site.
   Ligado no index.html com <script src="arya-vivo.js"></script> antes do </body>.
   Módulos:
     1) Pergunte à sua loja
     2) Sua loja em 30 segundos
     3) Rolagem viva (títulos, barra de progresso, luz que segue o dedo, problemas que viram solução)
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
        '<h2 class="titulo">Pergunte à sua empresa.</h2>' +
        '<p class="texto">Toque numa pergunta. A ARYA lê os números e responde na hora, <span class="destaque-texto">sempre explicando o porquê</span>.</p>' +
        '<div class="pg-palco">' +
          '<div class="pg-lado" role="tablist" aria-label="Perguntas"></div>' +
          '<div class="pg-tela" aria-live="polite">' +
            '<div class="pg-topo"><b>ARYA</b><small>Empresa de exemplo · dados de demonstração</small></div>' +
            '<div class="pg-conversa"></div>' +
          '</div>' +
        '</div>' +
        '<p class="pg-aviso">Na sua empresa, as respostas vêm dos seus números de verdade.</p>' +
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
        escrever(r.querySelector(".pg-texto"), "Nesta empresa de exemplo eu respondo sobre <b>lucro</b>, <b>estoque</b>, <b>clientes</b>, <b>melhores dias</b> e <b>dinheiro parado</b>. Na sua empresa, com os seus dados, eu vou bem além. Toque numa das perguntas.");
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
  /* =======================================================
     2) SUA LOJA EM 30 SEGUNDOS
     ======================================================= */
  (function suaLoja() {
    var preco = document.getElementById("preco");
    if (!preco || document.getElementById("sua-loja")) return;

    var css = `
    #sua-loja{padding:120px 0 90px;position:relative}
    .sl-caixa{margin:50px auto 0;max-width:980px;border:1px solid #262626;border-radius:30px;background:#070707;padding:34px;position:relative;overflow:hidden;text-align:left}
    .sl-caixa::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(500px 260px at 50% -20%,rgba(255,255,255,.08),transparent 70%)}
    .sl-passos{display:flex;gap:8px;margin-bottom:26px}
    .sl-passos i{flex:1;height:4px;border-radius:4px;background:#1f1f1f;overflow:hidden;position:relative}
    .sl-passos i::after{content:"";position:absolute;inset:0;background:#fff;transform:scaleX(0);transform-origin:0 50%;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
    .sl-passos i.on::after{transform:none}
    .sl-etapa{animation:slEntra .45s cubic-bezier(.2,.8,.2,1)}
    @keyframes slEntra{from{opacity:0;transform:translateX(24px)}}
    .sl-n{font-size:12px;letter-spacing:.25em;color:#737373;text-transform:uppercase}
    .sl-p{font:400 clamp(20px,2.6vw,28px)/1.3 Michroma,Inter,sans-serif;margin:10px 0 22px}
    .sl-ops{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .sl-op{display:flex;align-items:center;gap:12px;padding:18px;border-radius:18px;border:1px solid #262626;background:#0d0d0d;color:#e5e5e5;
      font:500 16px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;transition:border-color .2s,transform .2s,background .2s}
    .sl-op .ic{width:40px;height:40px;flex:none;border-radius:12px;background:#1a1a1a;display:grid;place-items:center;font-size:19px}
    .sl-op small{display:block;color:#737373;font-size:13px;font-weight:400;margin-top:2px}
    .sl-op.escolhido{border-color:#fff;background:#fff;color:#000;transform:scale(.98)}
    .sl-op.escolhido .ic{background:#000;color:#fff}
    .sl-op.escolhido small{color:#525252}
    @media (hover:hover){.sl-op:hover{border-color:#525252;transform:translateY(-3px)}}
    .sl-voltar{margin-top:18px;background:none;border:0;color:#737373;font:500 14px Inter,system-ui,sans-serif;cursor:pointer;padding:6px 0}
    .sl-montando{min-height:360px;display:grid;place-items:center;text-align:center}
    .sl-anel{width:84px;height:84px;margin:0 auto 22px;border-radius:50%;border:2px solid #1f1f1f;border-top-color:#fff;animation:slGira .9s linear infinite}
    @keyframes slGira{to{transform:rotate(360deg)}}
    .sl-check{display:grid;gap:10px;margin-top:20px;text-align:left;font-size:15px;color:#525252}
    .sl-check div{display:flex;align-items:center;gap:10px;transition:color .3s}
    .sl-check div b{width:22px;height:22px;border-radius:50%;border:1px solid #333;display:grid;place-items:center;font-size:12px;transition:.3s}
    .sl-check div.ok{color:#fff}
    .sl-check div.ok b{background:#22c55e;border-color:#22c55e;color:#03250f}
    .sl-res-topo{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px}
    .sl-res-topo h3{font:400 clamp(18px,2.2vw,24px)/1.3 Michroma,Inter,sans-serif}
    .sl-res-topo small{color:#737373;font-size:13px}
    .sl-app{background:#fafafa;color:#000;border-radius:22px;padding:18px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .sl-c{background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:14px 16px;opacity:0;transform:translateY(16px) scale(.98);
      transition:opacity .5s ease,transform .6s cubic-bezier(.2,.8,.2,1)}
    .sl-c.ver{opacity:1;transform:none}
    .sl-c.preto{background:#000;color:#fff;border-color:#000}
    .sl-c small{display:block;font-size:12px;color:#a1a1aa}
    .sl-c strong{display:block;font-size:24px;font-weight:600;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums}
    .sl-largo{grid-column:span 2}
    .sl-todo{grid-column:1/-1}
    .sl-barras{display:flex;align-items:flex-end;gap:7px;height:110px;margin-top:10px}
    .sl-barras i{flex:1;background:#000;border-radius:6px 6px 2px 2px;height:4%;transition:height 1s cubic-bezier(.2,.8,.2,1)}
    .sl-barras i:last-child{background:#22c55e}
    .sl-top div{display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-top:1px solid #f4f4f5}
    .sl-top div:first-of-type{border-top:0}
    .sl-rec{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-top:1px solid #f4f4f5;font-size:14px;line-height:1.45}
    .sl-rec:first-of-type{border-top:0}
    .sl-rec i{width:10px;height:10px;border-radius:50%;flex:none;margin-top:5px}
    .sl-rec b{font-weight:600}
    .sl-rec em{font-style:normal;margin-left:auto;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#000;background:#f4f4f5;border-radius:999px;padding:3px 8px;white-space:nowrap}
    .sl-acoes{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:22px}
    .sl-aviso{margin-top:14px;font-size:12.5px;color:#737373}
    @media (max-width:760px){
      .sl-caixa{padding:22px 16px;border-radius:24px}
      .sl-ops{grid-template-columns:1fr 1fr}
      .sl-op{padding:14px;font-size:14.5px;gap:10px}
      .sl-op .ic{width:34px;height:34px;font-size:16px}
      .sl-app{grid-template-columns:1fr 1fr;padding:12px;gap:10px}
      .sl-largo,.sl-c.preto,.sl-top{grid-column:1/-1}
      .sl-c strong{font-size:20px}
    }
    `;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    var TIPOS = [
      { id: "fem", ic: "♀", nome: "Moda feminina", tk: 140, prods: ["Vestido midi", "Blusa cropped", "Calça wide leg", "Saia jeans"], peca: "Vestido midi M" },
      { id: "street", ic: "◆", nome: "Streetwear", tk: 150, prods: ["Camiseta oversized", "Calça cargo", "Moletom canguru", "Boné aba reta"], peca: "Camiseta oversized M" },
      { id: "acess", ic: "◎", nome: "Acessórios", tk: 70, prods: ["Brinco argola", "Colar ponto de luz", "Óculos de sol", "Bolsa transversal"], peca: "Brinco argola dourado" },
      { id: "calc", ic: "▲", nome: "Calçados", tk: 180, prods: ["Tênis casual", "Sandália rasteira", "Bota coturno", "Chinelo slide"], peca: "Tênis casual 37" },
      { id: "inf", ic: "☺", nome: "Moda infantil", tk: 95, prods: ["Conjunto moletom", "Body manga curta", "Vestido infantil", "Tênis infantil"], peca: "Conjunto moletom 4 anos" },
      { id: "outro", ic: "✦", nome: "Outro comércio", tk: 60, prods: ["Kit presente", "Garrafa térmica", "Caderno", "Fone de ouvido"], peca: "Kit presente" }
    ];
    var FAIXAS = [
      { nome: "Até R$ 10 mil", sub: "por mês", v: 7000 },
      { nome: "R$ 10 a 30 mil", sub: "por mês", v: 20000 },
      { nome: "R$ 30 a 80 mil", sub: "por mês", v: 55000 },
      { nome: "Mais de R$ 80 mil", sub: "por mês", v: 110000 }
    ];
    var DESAFIOS = [
      { id: "estoque", ic: "↻", nome: "Peça que acaba sem eu ver", sub: "Estoque e grade" },
      { id: "clientes", ic: "♡", nome: "Cliente que não volta", sub: "Fidelização" },
      { id: "lucro", ic: "R$", nome: "Não sei quanto lucro", sub: "Números do mês" },
      { id: "online", ic: "⇄", nome: "Vender mais online", sub: "E-commerce" }
    ];

    var sec = el("section", "secao centro");
    sec.id = "sua-loja";
    sec.innerHTML =
      '<div class="faixa">' +
        '<span class="pg-selo"><i></i>Experimente</span>' +
        '<h2 class="titulo">Sua empresa em 30 segundos.</h2>' +
        '<p class="texto">Responda 3 perguntas e veja <span class="destaque-texto">a ARYA montada para o seu negócio</span>. Sem cadastro.</p>' +
        '<div class="sl-caixa"><div class="sl-passos"><i></i><i></i><i></i></div><div class="sl-corpo"></div></div>' +
      '</div>';
    preco.parentNode.insertBefore(sec, preco);
    var corpo = sec.querySelector(".sl-corpo");
    var barrinhas = sec.querySelectorAll(".sl-passos i");
    var esc = {};

    function marcar(n) { barrinhas.forEach(function (b, k) { b.classList.toggle("on", k < n); }); }

    function etapa(n, pergunta, lista, campo) {
      marcar(n - 1);
      corpo.innerHTML = "";
      var d = el("div", "sl-etapa", '<span class="sl-n">Pergunta ' + n + ' de 3</span><p class="sl-p"></p><div class="sl-ops"></div>');
      d.querySelector(".sl-p").textContent = pergunta;
      var ops = d.querySelector(".sl-ops");
      lista.forEach(function (o, i) {
        var b = el("button", "sl-op", '<span class="ic"></span><span><span class="nm"></span><small></small></span>');
        b.type = "button";
        b.querySelector(".ic").textContent = o.ic || String(i + 1);
        b.querySelector(".nm").textContent = o.nome;
        b.querySelector("small").textContent = o.sub || "";
        if (!o.sub) b.querySelector("small").remove();
        b.addEventListener("click", function () {
          b.classList.add("escolhido");
          esc[campo] = o;
          depois(320, function () { proxima(n); });
        });
        ops.appendChild(b);
      });
      if (n > 1) {
        var v = el("button", "sl-voltar", "← Voltar"); v.type = "button";
        v.addEventListener("click", function () { mostrar(n - 1); });
        d.appendChild(v);
      }
      corpo.appendChild(d);
    }
    function mostrar(n) {
      if (n === 1) etapa(1, "Que tipo de empresa você tem?", TIPOS, "tipo");
      if (n === 2) etapa(2, "Quanto a empresa vende por mês, mais ou menos?", FAIXAS, "faixa");
      if (n === 3) etapa(3, "O que mais tira o seu sono hoje?", DESAFIOS, "desafio");
    }
    function proxima(n) { if (n < 3) mostrar(n + 1); else montar(); }

    function montar() {
      marcar(3);
      corpo.innerHTML = "";
      var m = el("div", "sl-etapa sl-montando",
        '<div><div class="sl-anel"></div><p class="sl-p" style="margin:0">Montando a sua ARYA...</p>' +
        '<div class="sl-check"><div><b>✓</b>Criando o painel da empresa</div><div><b>✓</b>Ajustando produtos e grade</div><div><b>✓</b>Ligando o ARYA Pulso</div><div><b>✓</b>Separando o que fazer primeiro</div></div></div>');
      corpo.appendChild(m);
      m.querySelectorAll(".sl-check div").forEach(function (d, k) { depois(350 + k * 380, function () { d.classList.add("ok"); }); });
      depois(2100, resultado);
    }

    function resultado() {
      var t = esc.tipo, f = esc.faixa, ds = esc.desafio;
      var fat = f.v, vendas = Math.max(1, Math.round(fat / t.tk)), lucro = fat * 0.38;
      var semana = [.48, .55, .62, .58, .78, 1, .32];
      var recs = {
        estoque: ["#f87171", "<b>" + t.peca + "</b> acaba em 3 dias no ritmo atual. A ARYA avisa antes de faltar.", "Estoque"],
        clientes: ["#22c55e", "<b>" + Math.max(2, Math.round(vendas * 0.06)) + " clientes</b> não voltam há mais de 30 dias. Um toque e a mensagem sai no WhatsApp.", "Clientes"],
        lucro: ["#fff", "Lucro estimado do mês: <b>" + brl(lucro) + "</b>. Todo dia você sabe quanto sobrou de verdade.", "Lucro"],
        online: ["#60a5fa", "Pedidos do e-commerce entram sozinhos como venda e <b>já baixam o estoque</b>.", "Online"]
      };
      var ordem = [ds.id].concat(["estoque", "clientes", "lucro", "online"].filter(function (x) { return x !== ds.id; })).slice(0, 3);

      corpo.innerHTML = "";
      var r = el("div", "sl-etapa");
      r.innerHTML =
        '<div class="sl-res-topo"><div><span class="sl-n">Pronto</span><h3></h3></div><small>Exemplo montado com as suas respostas</small></div>' +
        '<div class="sl-app">' +
          '<div class="sl-c preto"><small>Faturamento do mês</small><strong data-v="' + fat + '" data-m="1">R$ 0</strong></div>' +
          '<div class="sl-c"><small>Vendas</small><strong data-v="' + vendas + '">0</strong></div>' +
          '<div class="sl-c"><small>Ticket médio</small><strong data-v="' + t.tk + '" data-m="1">R$ 0</strong></div>' +
          '<div class="sl-c sl-largo"><small>Últimos 7 dias</small><div class="sl-barras">' + semana.map(function () { return "<i></i>"; }).join("") + '</div></div>' +
          '<div class="sl-c sl-top"><small style="margin-bottom:6px">Mais vendidos</small></div>' +
          '<div class="sl-c sl-todo"><small style="margin-bottom:4px">✦ ARYA Pulso · o que fazer primeiro</small></div>' +
        '</div>' +
        '<div class="sl-acoes"><a class="botao botao-luz" href="app.html#criar">Começar grátis com essa empresa</a><button type="button" class="botao botao-contorno sl-refazer">Refazer</button></div>' +
        '<p class="sl-aviso">Números de exemplo, calculados a partir das suas respostas. Na ARYA, eles vêm das vendas reais da sua empresa.</p>';
      r.querySelector("h3").textContent = "Sua empresa de " + t.nome.toLowerCase();
      var top = r.querySelector(".sl-top");
      t.prods.slice(0, 3).forEach(function (pn, k) {
        var d = el("div", null, "<span></span><b></b>");
        d.querySelector("span").textContent = pn;
        d.querySelector("b").textContent = Math.max(1, Math.round(vendas * [0.18, 0.12, 0.09][k])) + " un.";
        top.appendChild(d);
      });
      var pul = r.querySelector(".sl-todo");
      ordem.forEach(function (id, k) {
        var rc = recs[id];
        var d = el("div", "sl-rec", "<i></i><span></span>" + (k === 0 ? "<em>Primeiro</em>" : ""));
        d.querySelector("i").style.background = rc[0] === "#fff" ? "#000" : rc[0];
        d.querySelector("span").innerHTML = rc[1];
        pul.appendChild(d);
      });
      r.querySelector(".sl-refazer").addEventListener("click", function () { esc = {}; mostrar(1); });
      corpo.appendChild(r);

      r.querySelectorAll(".sl-c").forEach(function (c, k) { depois(80 + k * 110, function () { c.classList.add("ver"); }); });
      r.querySelectorAll("strong[data-v]").forEach(function (s) {
        var v = Number(s.dataset.v), m = s.dataset.m === "1";
        depois(300, function () { contar(s, v, m ? brl : function (n) { return Math.round(n).toLocaleString("pt-BR"); }, 1200); });
      });
      depois(500, function () {
        r.querySelectorAll(".sl-barras i").forEach(function (b, k) {
          b.style.transitionDelay = (k * 70) + "ms";
          b.style.height = Math.round(semana[k] * 100) + "%";
        });
      });
      var y = sec.getBoundingClientRect().top + window.pageYOffset - 70;
      if (sec.getBoundingClientRect().top < 0) window.scrollTo({ top: y, behavior: calmo ? "auto" : "smooth" });
    }

    mostrar(1);
  })();
  /* =======================================================
     3) ROLAGEM VIVA
     ======================================================= */
  (function rolagemViva() {
    if (calmo || !("IntersectionObserver" in window)) return;

    var css = `
    .rv-p{display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.08em;margin-bottom:-.08em}
    .rv-p>span{display:inline-block;transform:translateY(105%);opacity:0;filter:blur(6px);
      transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .9s ease,filter .9s ease}
    .rv-on .rv-p>span{transform:none;opacity:1;filter:none}
    .rv-barra{position:fixed;left:0;top:0;height:2px;width:100%;z-index:9999;pointer-events:none;transform-origin:0 50%;transform:scaleX(0);
      background:linear-gradient(90deg,rgba(255,255,255,.2),#fff)}
    .rv-luz{position:fixed;left:0;top:0;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;z-index:1;
      background:radial-gradient(circle,rgba(255,255,255,.075),rgba(255,255,255,0) 65%);opacity:0;transition:opacity .6s ease;will-change:transform}
    .rv-luz.on{opacity:1}
    .dor-item{position:relative}
    .dor-item i{transition:transform .6s cubic-bezier(.2,.8,.2,1),background .4s,color .4s,border-color .4s}
    .dor-item p{text-decoration:line-through;text-decoration-color:transparent;text-decoration-thickness:1.5px;transition:color .5s ease,text-decoration-color .6s ease .15s}
    .dor-item.resolvido i{transform:rotate(360deg);background:#22c55e!important;color:#03250f!important;border-color:#22c55e!important}
    .dor-item.resolvido p{color:#737373;text-decoration-color:#737373}
    .dor-sol{display:block;font-size:14px;font-weight:600;color:#22c55e;margin-top:6px;opacity:0;transform:translateY(6px);transition:opacity .5s ease .5s,transform .5s ease .5s}
    .dor-item.resolvido .dor-sol{opacity:1;transform:none}
    `;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    /* --- títulos que se montam palavra por palavra --- */
    var titulos = Array.prototype.filter.call(document.querySelectorAll(".secao .titulo"), function (t) {
      return !t.closest("#por-dentro") && !t.closest(".hero") && t.children.length === 0;
    });
    titulos.forEach(function (t) {
      var palavras = t.textContent.trim().split(/\s+/);
      t.setAttribute("aria-label", t.textContent.trim());
      t.innerHTML = "";
      palavras.forEach(function (w, i) {
        var p = el("span", "rv-p"); p.setAttribute("aria-hidden", "true");
        var s = el("span"); s.textContent = w; s.style.transitionDelay = (i * 70) + "ms";
        p.appendChild(s); t.appendChild(p);
        if (i < palavras.length - 1) t.appendChild(document.createTextNode(" "));
      });
    });
    var obsT = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("rv-on"); obsT.unobserve(e.target); } });
    }, { threshold: 0.4, rootMargin: "0px 0px -8% 0px" });
    titulos.forEach(function (t) { obsT.observe(t); });
    // segurança: se por algum motivo não aparecerem, mostra depois de 6s quando estiverem na tela
    setTimeout(function () {
      titulos.forEach(function (t) { var r = t.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) t.classList.add("rv-on"); });
    }, 6000);

    /* --- barra de progresso da leitura --- */
    var barra = el("div", "rv-barra"); document.body.appendChild(barra);
    var pedido = false;
    function atualizaBarra() {
      pedido = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      barra.style.transform = "scaleX(" + (max > 0 ? Math.min(1, pageYOffset / max) : 0) + ")";
    }
    addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(atualizaBarra); } }, { passive: true });
    atualizaBarra();

    /* --- luz que segue o mouse ou o dedo --- */
    var luz = el("div", "rv-luz"); document.body.appendChild(luz);
    var lx = innerWidth / 2, ly = innerHeight / 2, ax = lx, ay = ly, andando = false, apaga = null;
    function moveLuz() {
      ax += (lx - ax) * 0.14; ay += (ly - ay) * 0.14;
      luz.style.transform = "translate3d(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px,0)";
      if (Math.abs(lx - ax) + Math.abs(ly - ay) > 0.5) requestAnimationFrame(moveLuz); else andando = false;
    }
    function aponta(x, y, toque) {
      lx = x; ly = y; luz.classList.add("on");
      if (!andando) { andando = true; requestAnimationFrame(moveLuz); }
      clearTimeout(apaga);
      if (toque) apaga = setTimeout(function () { luz.classList.remove("on"); }, 1200);
    }
    addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") aponta(e.clientX, e.clientY, false); }, { passive: true });
    addEventListener("touchstart", function (e) { var t = e.touches[0]; if (t) aponta(t.clientX, t.clientY, true); }, { passive: true });
    addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) aponta(t.clientX, t.clientY, true); }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { luz.classList.remove("on"); });

    /* --- problemas que viram solução --- */
    var solucoes = ["A ARYA avisa antes de acabar.", "Lucro do mês na tela, todo dia.", "O ARYA Cresce lembra quem chamar.", "Orçamentos organizados, com alerta."];
    var dores = document.querySelectorAll(".dor-item");
    dores.forEach(function (d, k) {
      if (!solucoes[k]) return;
      var p = d.querySelector("p");
      if (!p) return;
      var caixa = el("div"); caixa.style.flex = "1";
      p.parentNode.insertBefore(caixa, p);
      caixa.appendChild(p);
      var sol = el("span", "dor-sol"); sol.textContent = solucoes[k];
      caixa.appendChild(sol);
    });
    var obsD = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var d = e.target, k = Array.prototype.indexOf.call(dores, d);
        obsD.unobserve(d);
        setTimeout(function () {
          d.classList.add("resolvido");
          var ic = d.querySelector("i"); if (ic) setTimeout(function () { ic.textContent = "✓"; }, 300);
        }, 1400 + k * 350);
      });
    }, { threshold: 0.8 });
    dores.forEach(function (d) { obsD.observe(d); });
  })();
})();
