/* Vídeos do aparelho: lista e player em tela cheia. */
(() => {
  const botao = document.getElementById("videosOpen");
  const C = window.Capacitor;
  const audio = document.getElementById("audio");
  if (!botao || !C || !C.isNativePlatform || !C.isNativePlatform()) {
    if (botao) botao.hidden = true;
    return;
  }
  const nativo = C.registerPlugin ? C.registerPlugin("MusicaNative") : C.Plugins.MusicaNative;

  const css = document.createElement("style");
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
    .videos-tela video{flex:1;min-height:0;width:100%;background:#000}`;
  document.head.appendChild(css);

  const tela = document.createElement("div");
  tela.className = "videos-tela";
  tela.hidden = true;
  tela.innerHTML = '<div class="videos-topo"><button type="button" aria-label="Voltar">←</button><h2>Vídeos</h2></div><div class="videos-lista"></div><video controls playsinline hidden></video>';
  document.body.appendChild(tela);
  const [topo, lista, video] = tela.children;
  const voltar = topo.firstElementChild;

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
  }), { root: lista, rootMargin: "200px" });

  const tempo = ms => {
    const s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  function fecharVideo() {
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("aria-label");
    video.load();
    video.hidden = true;
    lista.hidden = false;
    lista.style.display = "";
  }

  function tocar(v) {
    if (audio && !audio.paused) audio.pause();
    lista.style.display = "none";
    video.hidden = false;
    video.src = C.convertFileSrc(v.uri);
    video.setAttribute("aria-label", v.name || "Vídeo");
    video.play().catch(() => {});
  }

  voltar.onclick = () => {
    if (!video.hidden) fecharVideo();
    else tela.hidden = true;
  };

  botao.onclick = async () => {
    tela.hidden = false;
    fecharVideo();
    lista.textContent = "Procurando vídeos…";
    try {
      const { videos } = await nativo.listVideos();
      observar.disconnect();
      lista.innerHTML = videos.length ? "" : "<p>Nenhum vídeo encontrado.</p>";
      videos.forEach(v => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "videos-card";
        item.innerHTML = '<span class="videos-capa"><small></small></span><span></span>';
        const [capa, nome] = item.children;
        capa.dataset.uri = v.uri;
        capa.dataset.path = v.path || "";
        capa.firstElementChild.textContent = tempo(v.duration);
        nome.textContent = v.name.replace(/\.[^.]+$/, "").replace(/_/g, " ");
        item.onclick = () => tocar(v);
        lista.appendChild(item);
        observar.observe(capa);
      });
    } catch (e) {
      lista.textContent = e.message || "Não foi possível abrir os vídeos.";
    }
  };
})();
