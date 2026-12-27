/* Vídeos do aparelho: lista e player em tela cheia. */
(() => {
  const pagina = document.getElementById("videosPage");
  const C = window.Capacitor;
  const audio = document.getElementById("audio");
  if (!pagina || !C || !C.isNativePlatform || !C.isNativePlatform()) {
    document.querySelector('.nav-item[data-target="videos"]')?.remove();
    return;
  }
  const nativo = C.registerPlugin ? C.registerPlugin("MusicaNative") : C.Plugins.MusicaNative;

  const css = document.createElement("style");
  const icone = d => `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  const PLAY = icone("M8 5v14l11-7z"), PAUSA = icone("M6 5h4v14H6zm8 0h4v14h-4z");
  const traco = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  css.textContent = `
    .videos-open{display:flex;gap:8px;align-items:center;margin:8px 16px;width:max-content;padding:12px 20px;border:0;border-radius:24px;background:var(--md-secondary-container);color:var(--md-on-secondary-container);font:inherit}
    .videos-tela{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--md-surface);color:var(--md-on-surface);padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
    .videos-tela[hidden],.videos-tela video[hidden]{display:none}
    .videos-topo{display:flex;align-items:center;gap:12px;padding:16px}
    .videos-topo h2{margin:0;font-size:34px;font-weight:800}
    .videos-topo button{width:48px;height:48px;border:0;border-radius:16px;background:var(--md-surface-container-high);color:inherit;font-size:22px}
    .videos-lista{flex:1;overflow:auto;display:grid;grid-template-columns:1fr 1fr;align-content:start;gap:16px 12px;padding:0 16px 24px}
    .videos-card{border:0;padding:0;background:none;color:inherit;font:inherit;text-align:left;min-width:0;transition:transform .35s var(--m3e-spring,ease)}
    .videos-card:active{transform:scale(.94)}
    .videos-capa{position:relative;display:block;aspect-ratio:1;border-radius:28px;overflow:hidden;background:var(--md-primary-container)}
    .videos-capa img{width:100%;height:100%;object-fit:cover}
    .videos-capa small{position:absolute;right:10px;bottom:10px;padding:4px 10px;border-radius:12px;background:var(--md-primary);color:var(--md-on-primary);font-weight:700}
    .videos-card>span:last-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:8px 4px 0;font-weight:600;overflow-wrap:anywhere}
    .videos-card:first-child{grid-column:1/-1}
    .videos-card:first-child .videos-capa{aspect-ratio:16/9;border-radius:36px}
    .videos-lista>p{grid-column:1/-1;text-align:center}
    .vp{position:absolute;inset:0;background:#000;color:#fff}.vp[hidden],.videos-topo[hidden]{display:none}
    .vp video{width:100%;height:100%;object-fit:contain}
    .vp-ui{position:absolute;inset:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);display:flex;flex-direction:column;justify-content:space-between;transition:opacity .3s}
    .vp-ui.oculto{opacity:0}.vp-ui.oculto *{pointer-events:none}
    .vp button{border:0;background:#0009;color:#fff;border-radius:20px;min-width:48px;height:48px;padding:0 14px;font:700 15px inherit;font-family:inherit;transition:border-radius .3s,transform .3s var(--m3e-spring,ease)}
    .vp button:active{transform:scale(.88)}
    .vp-top{display:flex;gap:12px;align-items:center;padding:12px}.vp-top b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .vp-meio{display:flex;justify-content:center;align-items:center;gap:8px}
    .vp .vp-play{width:88px;height:88px;border-radius:44px;font-size:30px;background:var(--md-primary);color:var(--md-on-primary)}
    .vp .vp-play.tocando{border-radius:28px}
    .vp-base{margin:12px;padding:16px;border-radius:32px;background:#000a}
    .vp-base input{width:100%;height:32px;accent-color:var(--md-primary)}
    .vp-base div{display:flex;justify-content:space-between;gap:6px;margin-top:8px}
    .vp .vp-base button{background:#fff2;flex:1;padding:0}
    .vp .vp-base button.ativo{background:var(--md-primary);color:var(--md-on-primary)}
    .vp-ui{background:linear-gradient(#000b,#0000 25%,#0000 60%,#000c)}
    .vp-top button{background:var(--md-secondary-container);color:var(--md-on-secondary-container);border-radius:16px}
    .vp-base{background:var(--md-surface-container);color:var(--md-on-surface);border-radius:36px;padding:20px 16px 16px}
    .vp-base>span{display:block;font-weight:700;margin:0 4px 6px}
    .vp-base input{-webkit-appearance:none;appearance:none;width:100%;height:16px;border-radius:8px;margin:8px 0 12px;background:linear-gradient(90deg,var(--md-primary) var(--p,0%),var(--md-secondary-container) var(--p,0%))}
    .vp-base input::-webkit-slider-thumb{-webkit-appearance:none;width:6px;height:40px;border-radius:3px;background:var(--md-primary)}
    .vp .vp-meio{gap:8px;margin:0 0 12px}
    .vp .vp-meio button{flex:1;height:64px;min-width:0;padding:0;border-radius:32px;background:var(--md-secondary-container);color:var(--md-on-secondary-container)}
    .vp .vp-meio .vp-play{flex:1.8;height:72px;border-radius:36px;background:var(--md-primary);color:var(--md-on-primary)}
    .vp .vp-meio .vp-play.tocando{border-radius:22px}
    .vp .vp-base div:last-child button{background:var(--md-surface-container-highest);color:var(--md-on-surface);border-radius:16px;font-size:13px}
    .vp .vp-base div:last-child button.ativo{background:var(--md-primary);color:var(--md-on-primary)}
    .vp-base,.vp-top button,.vp button{transition:background-color .8s,color .8s,transform .3s,border-radius .3s}
    .vp .vp-top button{width:52px;height:52px;padding:0;border-radius:50%;background:var(--md-primary);color:var(--md-on-primary);display:grid;place-items:center}
    .vp .vp-base div:last-child button{display:grid;place-items:center}
    @media (orientation:landscape){
      .vp .vp-base{display:flex;flex-wrap:wrap;align-items:center;column-gap:12px;margin:8px 24px;padding:8px 16px;border-radius:28px}
      .vp .vp-base>span{margin:0;font-size:13px}
      .vp .vp-base>input{flex:1;width:auto;margin:8px 0 20px}
      .vp .vp-base>.vp-meio{flex:1.4;margin:0}
      .vp .vp-base>div:last-child{flex:1;margin:0}
      .vp .vp-base>input{flex-basis:70%}
      .vp .vp-base button,.vp .vp-meio .vp-play{height:48px;min-width:40px}
      .vp .vp-top{padding:8px 24px}
    }
    .vp .vp-base{background:none;color:#fff}
    .vp{touch-action:none}
    .vp-tempo{display:flex;align-items:center;gap:12px;font-weight:700;font-size:14px}
    .vp .vp-tempo input{flex:1;min-width:0}
    .vp-aviso{position:absolute;top:40%;left:50%;transform:translate(-50%,-50%);z-index:2;padding:14px 22px;border-radius:28px;background:#000b;font-size:22px;font-weight:700;pointer-events:none}
    .vp-aviso[hidden]{display:none}
    @media (orientation:landscape){.vp .vp-base>.vp-tempo{flex-basis:100%}.vp .vp-tempo input{margin:8px 0 14px}}
    @media (max-width:320px),(max-height:260px){.vp-ui,.vp-aviso{display:none}}
    .vp-onda{position:relative;flex:1;min-width:0;height:40px;--onda:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='16'%3E%3Cpath d='M-8 8Q0 0 8 8T24 8T40 8' fill='none' stroke='black' stroke-width='4.5'/%3E%3C/svg%3E")}
    .vp-onda i{position:absolute;top:12px;height:16px}
    .vp-onda i:first-child{left:0;width:var(--p,0%);background:var(--md-primary);-webkit-mask:var(--onda) repeat-x 0 0/32px 16px;mask:var(--onda) repeat-x 0 0/32px 16px}
    .vp-onda i:nth-child(2){left:calc(var(--p,0%) + 6px);right:0;top:18px;height:4px;border-radius:2px;background:var(--md-secondary-container)}
    .vp-onda.andando i:first-child{animation:vp-onda 1s linear infinite}
    @keyframes vp-onda{to{-webkit-mask-position:32px 0;mask-position:32px 0}}
    .vp .vp-base .vp-onda input{position:absolute;inset:0;width:100%;height:100%;margin:0;background:none}
    @media (orientation:landscape){.vp .vp-base .vp-onda{margin:4px 0 10px}}
    .videos-tela:has(.vp:not([hidden])){position:fixed;inset:0;width:100vw;height:100dvh;margin:0;padding:0;background:#000;overflow:hidden}
    .videos-tela:has(.vp:not([hidden])) .vp{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0}
    .vp .vp-ui{left:0;right:0}
    .videos-topo{display:none!important}
    #videosPage .videos-lista{overflow:visible;padding:0 16px 24px}
    .videos-filtros{display:flex;gap:8px;padding:0 16px 16px}
    .videos-filtros button{border:0;border-radius:20px;padding:12px 20px;font:600 15px inherit;font-family:inherit;background:var(--md-surface-container-high);color:var(--md-on-surface)}
    .videos-filtros button.ativo{background:var(--md-primary);color:var(--md-on-primary)}`;
  document.head.appendChild(css);

  const tela = document.createElement("div");
  tela.className = "videos-tela";
  tela.hidden = true;
  tela.innerHTML = `<div class="videos-topo"><button type="button" aria-label="Voltar">←</button><h2>Vídeos</h2></div><div class="videos-lista"></div><div class="vp" hidden><video playsinline></video><output class="vp-aviso" hidden></output><div class="vp-ui"><div class="vp-top"><button data-a="sair" aria-label="Voltar">${traco("M19 12H5M11 6l-6 6 6 6")}</button><b></b></div><div class="vp-base"><div class="vp-tempo"><span>0:00</span><div class="vp-onda"><i></i><i></i><input type="range" min="0" max="1000" value="0" aria-label="Posição"></div><span>0:00</span></div><div class="vp-meio"><button data-a="ant" aria-label="Anterior">${icone("M6 6h2v12H6zm3.500 6 8.500 6V6z")}</button><button data-a="play" class="vp-play" aria-label="Tocar ou pausar">${PLAY}</button><button data-a="prox" aria-label="Próximo">${icone("M6 18l8.500-6L6 6zM16 6v12h2V6z")}</button></div><div><button data-a="vel">1×</button><button data-a="loop" aria-label="Repetir">${traco("M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3")}</button><button data-a="zoom" aria-label="Preencher a tela">${traco("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5")}</button><button data-a="pip" aria-label="Janela flutuante">${traco("M3 5h18v14H3zM12 12h6v4h-6z")}</button><button data-a="girar" aria-label="Girar">${traco("M3 12a9 9 0 0 1 15-6.700L21 8M21 3v5h-5M8 12h8v8H8z")}</button></div></div></div></div>`;
  document.body.appendChild(tela);
  const [topo, lista, player] = tela.children;
  const [video, aviso, ui] = player.children;
  const titulo = ui.querySelector("b"), [relogio, total] = ui.querySelectorAll(".vp-tempo span");
  const barra = ui.querySelector("input"), play = ui.querySelector(".vp-play");
  let todos = [], atual = 0, sumir, deitado = false;
  const limpo = n => n.replace(/\.[^.]+$/, "").replace(/_/g, " ");

  function mostrar() {
    ui.classList.remove("oculto");
    clearTimeout(sumir);
    sumir = setTimeout(() => { if (!video.paused) ui.classList.add("oculto"); }, 3500);
  }
  function girar(valor) {
    deitado = valor;
    nativo.setLandscape({ value: valor }).catch(() => {});
  }
  // Cor do player tirada da cena atual; sem cor definida, fica a do app.
  const tela2d = document.createElement("canvas");
  tela2d.width = tela2d.height = 24;
  const ctx = tela2d.getContext("2d", { willReadFrequently: true });
  const variaveis = ["primary", "on-primary", "secondary-container", "on-secondary-container", "surface-container", "surface-container-highest", "on-surface"];
  let ultimaCor = 0;
  const semCor = () => variaveis.forEach(n => player.style.removeProperty("--md-" + n));

  function colorir() {
    let x = 0, y = 0, sat = 0, peso = 0;
    try {
      ctx.drawImage(video, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
        const max = Math.max(r, g, b), c = max - Math.min(r, g, b);
        if (c < 0.08 || max < 0.15) continue;
        const h = max === r ? (g - b) / c : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
        x += Math.cos(h * Math.PI / 3) * c;
        y += Math.sin(h * Math.PI / 3) * c;
        sat += c * c;
        peso += c;
      }
    } catch (e) { return semCor(); }
    if (peso < 8) return semCor();
    const h = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
    const s = Math.round(Math.min(80, 35 + sat / peso * 70));
    [[s, 75], [s, 12], [s * 0.5, 28], [s, 92], [s * 0.35, 13], [s * 0.35, 23], [s * 0.3, 94]]
      .forEach(([sa, l], i) => player.style.setProperty("--md-" + variaveis[i], `hsl(${h} ${sa}% ${l}%)`));
  }

  const acoes = {
    sair: () => fecharVideo(),
    ant: () => atual > 0 && tocar(todos[atual - 1]),
    prox: () => atual < todos.length - 1 && tocar(todos[atual + 1]),
    pip: () => {
      ui.classList.add("oculto");
      nativo.enterPip().catch(e => avisar(e.message || "Janela flutuante indisponível"));
    },
    play: () => video.paused ? video.play() : video.pause(),
    vel: b => {
      const v = [1, 1.25, 1.5, 2, 0.5];
      video.playbackRate = v[(v.indexOf(video.playbackRate) + 1) % v.length];
      b.textContent = video.playbackRate + "×";
    },
    loop: b => b.classList.toggle("ativo", video.loop = !video.loop),
    zoom: b => {
      const cheio = b.classList.toggle("ativo");
      video.style.objectFit = cheio ? "cover" : "contain";
    },
    girar: () => girar(!deitado)
  };
  player.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    acoes[b.dataset.a](b);
    if (b.dataset.a !== "pip") mostrar();
  });

  // Toque: mostra/esconde. Toque duplo: ±10 s. Arrastar: brilho (esquerda) e volume (direita).
  let toque = null, ultimoToque = 0, simples, apagar;
  const nivel = { brilho: 0.5, volume: 0.5 };
  function avisar(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;
    clearTimeout(apagar);
    apagar = setTimeout(() => aviso.hidden = true, 800);
  }
  player.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.target.closest("button,.vp-tempo")) return;
    const tipo = e.clientX < player.clientWidth / 2 ? "brilho" : "volume";
    toque = { x: e.clientX, y: e.clientY, tipo, inicio: nivel[tipo], arrastou: false };
    player.setPointerCapture(e.pointerId);
  });
  player.addEventListener("pointermove", e => {
    if (!toque || !e.isPrimary) return;
    const dy = toque.y - e.clientY;
    if (!toque.arrastou && (Math.abs(dy) < 16 || Math.abs(dy) < Math.abs(e.clientX - toque.x))) return;
    toque.arrastou = true;
    const valor = Math.min(1, Math.max(0.02, toque.inicio + dy / (player.clientHeight * 0.7)));
    const tipo = toque.tipo;
    nivel[tipo] = valor;
    nativo.setLevel({ type: tipo, value: valor }).catch(() => {});
    avisar((tipo === "brilho" ? "☀ " : "🔊 ") + Math.round(valor * 100) + "%");
  });
  player.addEventListener("pointercancel", () => toque = null);
  player.addEventListener("pointerup", e => {
    if (!toque || !e.isPrimary) return;
    const { arrastou } = toque;
    toque = null;
    if (arrastou) return;
    const agora = Date.now();
    if (agora - ultimoToque < 300) {
      clearTimeout(simples);
      const frente = e.clientX > player.clientWidth / 2;
      video.currentTime += frente ? 10 : -10;
      avisar(frente ? "+10 s" : "−10 s");
    } else {
      simples = setTimeout(() => ui.classList.contains("oculto") ? mostrar() : ui.classList.add("oculto"), 300);
    }
    ultimoToque = agora;
  });
  nativo.addListener("videoBack", () => fecharVideo());
  nativo.addListener("videoStop", () => video.pause());
  video.onplay = video.onpause = () => {
    play.innerHTML = video.paused ? PLAY : PAUSA;
    play.classList.toggle("tocando", !video.paused);
    barra.parentElement.classList.toggle("andando", !video.paused);
    mostrar();
  };
  video.onloadeddata = video.onseeked = colorir;
  video.ontimeupdate = () => {
    if (!video.duration) return;
    if (Date.now() - ultimaCor > 2000) { ultimaCor = Date.now(); colorir(); }
    barra.value = video.currentTime / video.duration * 1000;
    barra.parentElement.style.setProperty("--p", barra.value / 10 + "%");
    relogio.textContent = tempo(video.currentTime * 1000);
    total.textContent = tempo(video.duration * 1000);
  };
  barra.oninput = () => {
    if (video.duration) video.currentTime = barra.value / 1000 * video.duration;
    mostrar();
  };

  // Miniaturas: só dos cartões visíveis, uma de cada vez.
  let fila = Promise.resolve();
  const observar = new IntersectionObserver(entradas => entradas.forEach(e => {
    if (!e.isIntersecting) return;
    observar.unobserve(e.target);
    fila = fila.then(async () => {
      const { image } = await nativo.videoThumbnail({
        uri: e.target.dataset.uri,
        path: e.target.dataset.path || ""
      });
      if (!image) return;
      const img = new Image();
      img.alt = "";
      img.src = "data:image/jpeg;base64," + image;
      e.target.prepend(img);
    }).catch(() => {});
  }), { rootMargin: "200px" });

  const tempo = ms => {
    const s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  function fecharVideo() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    player.hidden = true;
    tela.hidden = true;
    nativo.setVideoMode({ open: false }).catch(() => {});
    topo.hidden = false;
    nativo.resetBrightness().catch(() => {});
    nativo.setImmersive({ value: false }).catch(() => {});
    if (deitado) girar(false);
    lista.style.display = "";
  }

  function tocar(v) {
    if (audio && !audio.paused) audio.pause();
    player.hidden = false;
    tela.hidden = false;
    nativo.setVideoMode({ open: true }).catch(() => {});
    topo.hidden = true;
    nativo.getLevels().then(n => Object.assign(nivel, n)).catch(() => {});
    atual = todos.indexOf(v);
    nativo.setImmersive({ value: true }).catch(() => {});
    titulo.textContent = limpo(v.name);
    semCor();
    barra.value = 0;
    barra.parentElement.style.setProperty("--p", "0%");
    video.src = C.convertFileSrc(v.uri);
    video.playbackRate = 1;
    ui.querySelector('[data-a="vel"]').textContent = "1×";
    video.play().catch(() => {});
  }

  // A lista mora na página Vídeos; a tela por cima serve só para o player.
  pagina.appendChild(lista);
  const filtros = pagina.querySelector(".videos-filtros");
  const doZap = v => /whatsapp/i.test(v.path || "") || /-WA\d+/.test(v.name);
  let filtro = "todos";
  filtros.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    filtro = b.dataset.filtro;
    filtros.querySelectorAll("button").forEach(x => x.classList.toggle("ativo", x === b));
    desenhar();
  };

  window.renderVideos = async () => {
    if (!todos.length) lista.textContent = "Procurando vídeos…";
    try {
      const { videos } = await nativo.listVideos();
      todos = videos;
      desenhar();
    } catch (e) {
      lista.textContent = e.message || "Não foi possível abrir os vídeos.";
    }
  };

  function desenhar() {
    const visiveis = todos.filter(v => filtro === "todos" || (filtro === "whatsapp") === doZap(v));
    document.getElementById("videosBadge").textContent = todos.length;
    document.getElementById("videosCount").textContent = todos.length === 1 ? "1 vídeo" : todos.length + " vídeos";
    observar.disconnect();
    lista.innerHTML = visiveis.length ? "" : "<p>Nenhum vídeo encontrado.</p>";
    visiveis.forEach(v => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "videos-card";
      item.innerHTML = '<span class="videos-capa"><small></small></span><span></span>';
      const [capa, nome] = item.children;
      capa.dataset.uri = v.uri;
      capa.dataset.path = v.path || "";
      capa.firstElementChild.textContent = tempo(v.duration);
      nome.textContent = limpo(v.name);
      item.onclick = () => tocar(v);
      lista.appendChild(item);
      observar.observe(capa);
    });
  }
})();
