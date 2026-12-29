/* =========================================================
   ARYA — Abertura: partículas de luz formam o símbolo da ARYA
   Arquivo independente. Ligar com <script src="abertura.js"></script>
   logo depois do <body> no index.html.
   - Aparece 1 vez por visita (não repete a cada página).
   - Toque/clique pula a abertura.
   - Quem usa "Reduzir movimento" não vê a abertura.
   ========================================================= */
(function () {
  try {
    var calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var jaViu = false;
    try { jaViu = sessionStorage.getItem("arya-abertura") === "1"; } catch (e) {}
    if (calmo || jaViu || !document.body) return;
    try { sessionStorage.setItem("arya-abertura", "1"); } catch (e) {}

    var html = document.documentElement;
    html.classList.add("arya-abrindo");

    var css = document.createElement("style");
    css.textContent =
      ".arya-ab{position:fixed;inset:0;z-index:99999;background:#000;display:block;transition:opacity .7s ease,visibility .7s;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      ".arya-ab canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
      ".arya-ab .ab-nome{position:absolute;left:0;right:0;text-align:center;font-family:Michroma,Inter,sans-serif;color:#fff;letter-spacing:.9em;text-indent:.9em;font-size:clamp(16px,2.4vw,24px);opacity:0;transform:translateY(12px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.8,.2,1),letter-spacing 1.2s cubic-bezier(.2,.8,.2,1)}" +
      ".arya-ab .ab-nome.ver{opacity:1;transform:none;letter-spacing:.5em;text-indent:.5em}" +
      ".arya-ab .ab-frase{position:absolute;left:0;right:0;text-align:center;font-family:Inter,system-ui,sans-serif;color:#8a8a8a;font-size:13px;letter-spacing:.3em;text-transform:uppercase;opacity:0;transition:opacity .8s ease .25s}" +
      ".arya-ab .ab-frase.ver{opacity:1}" +
      ".arya-ab .ab-pular{position:absolute;right:20px;bottom:calc(18px + env(safe-area-inset-bottom));font:500 12px Inter,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#555}" +
      ".arya-ab.sai{opacity:0;visibility:hidden}" +
      "html.arya-abrindo{overflow:hidden}" +
      "html.arya-abrindo .hero h1 span,html.arya-abrindo .celular,html.arya-abrindo .num-card{animation-play-state:paused}";
    document.head.appendChild(css);

    var tela = document.createElement("div");
    tela.className = "arya-ab";
    tela.setAttribute("aria-hidden", "true");
    tela.innerHTML = '<canvas></canvas><div class="ab-nome">ARYA</div><div class="ab-frase">Sua empresa pensa com você</div><div class="ab-pular">Toque para entrar</div>';
    document.body.insertBefore(tela, document.body.firstChild);

    var cv = tela.querySelector("canvas");
    var c = cv.getContext("2d");
    var nome = tela.querySelector(".ab-nome");
    var frase = tela.querySelector(".ab-frase");

    // Símbolo oficial da ARYA (mesmo desenho do site, viewBox 387 x 213)
    var SIMBOLO = new Path2D("M215 127 208 118 200 111 192 105 179 100 165 98 151 98 138 100 126 104 114 110 104 116 91 126 78 136 66 147 18 193 8 204 7 206 28 206 82 206 119 165 157 121 164 114 172 110 177 109 183 109 192 111 202 117 208 121 215 128ZM356 74 356 75 354 84 348 92 341 97 332 100 339 102 344 104 351 110 354 116 356 124 358 118 359 114 364 108 368 104 372 102 380 100 370 96 366 94 363 91 358 82ZM92 104 92 104 94 103 100 97 114 85 126 76 134 71 144 66 151 63 162 61 171 61 179 64 187 68 194 76 270 178 276 186 282 191 294 199 300 202 308 204 320 206 352 206 352 204 347 197 341 190 337 184 221 26 218 23 212 17 206 13 201 11 194 9 188 8 175 9 166 12 157 18 150 26 146 30 140 38 136 45Z");

    var W, H, dpr, larg, ox, oy, escala;
    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      larg = Math.min(W * 0.62, 460);
      escala = larg / 387;
      ox = (W - larg) / 2;
      oy = H * 0.44 - (213 * escala) / 2;
      nome.style.top = (oy + 213 * escala + 34) + "px";
      frase.style.top = (oy + 213 * escala + 76) + "px";
    }
    medir();

    // Pontos de destino: amostras de dentro do símbolo
    var amostra = document.createElement("canvas");
    amostra.width = 387; amostra.height = 213;
    var ac = amostra.getContext("2d");
    ac.fillStyle = "#fff"; ac.fill(SIMBOLO, "evenodd");
    var dados = ac.getImageData(0, 0, 387, 213).data;
    var alvos = [];
    for (var y = 0; y < 213; y += 2) for (var x = 0; x < 387; x += 2) {
      if (dados[(y * 387 + x) * 4 + 3] > 128) alvos.push([x, y]);
    }
    var toque = (navigator.maxTouchPoints || 0) > 1 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    var N = Math.min(alvos.length, toque ? 900 : 1500);
    // embaralha e pega N
    for (var i = alvos.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0; var t = alvos[i]; alvos[i] = alvos[j]; alvos[j] = t; }

    var parts = [];
    for (var k = 0; k < N; k++) {
      var ang = Math.random() * Math.PI * 2, raio = Math.max(W, H) * (0.45 + Math.random() * 0.6);
      parts.push({
        tx: alvos[k][0], ty: alvos[k][1],
        sx: W / 2 + Math.cos(ang) * raio, sy: H / 2 + Math.sin(ang) * raio,
        atraso: Math.random() * 0.35,
        tam: 0.7 + Math.random() * 1.3,
        brilho: 0.5 + Math.random() * 0.5,
        fase: Math.random() * Math.PI * 2
      });
    }

    var inicio = null, terminou = false, nomeMostrado = false;
    var DUR = 1.5;          // tempo para as partículas chegarem
    var FIM = 2.9;          // quando a abertura some
    function suave(p) { return 1 - Math.pow(1 - p, 4); }

    function quadro(agora) {
      if (terminou) return;
      if (!inicio) inicio = agora;
      var s = (agora - inicio) / 1000;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "rgba(0,0,0,.35)";
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";

      for (var n = 0; n < parts.length; n++) {
        var p = parts[n];
        var q = Math.min(1, Math.max(0, (s - p.atraso) / DUR));
        var e = suave(q);
        var tx = ox + p.tx * escala, ty = oy + p.ty * escala;
        // leve espiral no caminho
        var curva = (1 - e) * 60 * Math.sin(p.fase + q * 3);
        var x = p.sx + (tx - p.sx) * e + curva;
        var y = p.sy + (ty - p.sy) * e - curva * 0.5;
        if (q >= 1) { x += Math.sin(s * 2 + p.fase) * 0.6; y += Math.cos(s * 2 + p.fase) * 0.6; }
        var a = p.brilho * (0.35 + 0.65 * e);
        c.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
        c.fillRect(x, y, p.tam, p.tam);
      }

      // Quando o símbolo fica pronto: um brilho passa por ele
      if (s > DUR + 0.15) {
        var passada = (s - DUR - 0.15) / 0.8;
        if (passada < 1) {
          var gx = ox - 120 + (larg + 240) * passada;
          var g = c.createLinearGradient(gx - 80, 0, gx + 80, 0);
          g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
          c.save(); c.translate(ox, oy); c.scale(escala, escala);
          c.globalCompositeOperation = "source-over";
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.translate(ox, oy); c.scale(escala, escala);
          c.clip(SIMBOLO, "evenodd");
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.fillStyle = g; c.fillRect(gx - 80, oy - 10, 160, 213 * escala + 20);
          c.restore();
        }
        if (!nomeMostrado) { nomeMostrado = true; nome.classList.add("ver"); frase.classList.add("ver"); }
      }

      if (s >= FIM) { fechar(); return; }
      requestAnimationFrame(quadro);
    }

    function fechar() {
      if (terminou) return;
      terminou = true;
      tela.classList.add("sai");
      html.classList.remove("arya-abrindo");
      setTimeout(function () { if (tela.parentNode) tela.parentNode.removeChild(tela); }, 800);
    }

    tela.addEventListener("click", fechar);
    window.addEventListener("resize", function () { if (!terminou) medir(); });
    // Segurança: se algo travar, o site aparece mesmo assim
    setTimeout(fechar, 5000);
    requestAnimationFrame(quadro);
  } catch (erro) {
    document.documentElement.classList.remove("arya-abrindo");
    var t = document.querySelector(".arya-ab");
    if (t && t.parentNode) t.parentNode.removeChild(t);
  }
})();
