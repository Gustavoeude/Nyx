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
    .videos-open{display:flex;gap:8px;align-items:center;margin:8px 16px;width:max-content;padding:12px 20px;border:0;border-radius:24px;background:#8884;color:inherit;font:inherit}
    .videos-tela{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#111;color:#fff;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
    .videos-tela[hidden],.videos-tela video[hidden]{display:none}
    .videos-tela button{border:0;color:#fff;background:#fff2;border-radius:20px;padding:14px 18px;font:inherit;text-align:left}
    .videos-lista{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:12px}
    .videos-tela video{flex:1;min-height:0;width:100%;background:#000}
    .videos-vazio{padding:24px 12px;color:#bbb;text-align:center}`;
  document.head.appendChild(css);

  const tela = document.createElement("div");
  tela.className = "videos-tela";
  tela.hidden = true;
  tela.innerHTML = '<button type="button">← Voltar</button><div class="videos-lista"></div><video controls playsinline hidden></video>';
  document.body.appendChild(tela);
  const [voltar, lista, video] = tela.children;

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
      lista.textContent = "";
      lista.classList.toggle("videos-vazio", !videos.length);
      if (!videos.length) {
        lista.textContent = "Nenhum vídeo encontrado no aparelho.";
        return;
      }
      videos.forEach(v => {
        const item = document.createElement("button");
        item.type = "button";
        item.textContent = v.name + " · " + tempo(v.duration);
        item.onclick = () => tocar(v);
        lista.appendChild(item);
      });
    } catch (e) {
      lista.classList.add("videos-vazio");
      lista.textContent = e.message || "Não foi possível abrir os vídeos.";
    }
  };
})();
