"use strict";

/* ==========================================================
   Navegação
   ========================================================== */
const pageIds = {
  home: "homePage",
  search: "searchPage",
  library: "libraryPage",
  videos: "videosPage"
};

const pageOrder = ["home", "search", "library", "videos"];
let pageTimer = null;

function cleanupLeaving() {
  document.querySelectorAll(".page.leaving").forEach(p => {
    p.classList.remove("leaving", "leave-left", "leave-right");
    p.style.transform = "";
    p.style.opacity = "";
    p.style.transition = "";
  });
}

function openPage(name, opts) {
  opts = opts || {};
  const prev = document.body.dataset.page;
  const same = prev === name;
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  clearTimeout(pageTimer);
  cleanupLeaving();
  // "no-enter" ficava preso quando o timer era cancelado por outra troca rápida e
  // bloqueava a animação de saída da página (ela ficava parada por cima da nova)
  document.querySelectorAll(".page.no-enter").forEach(p => p.classList.remove("no-enter"));

  const dir = pageOrder.indexOf(name) > pageOrder.indexOf(prev) ? 1 : -1; // 1 = vai para a direita (próxima)
  const outEl = $(pageIds[prev]);
  const inEl = $(pageIds[name]);

  document.body.dataset.page = name;

  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active", "enter-from-right", "enter-from-left", "stagger");
  });
  inEl.classList.add("active");

  if (!same && !reduced) {
    outEl.classList.add("leaving", dir > 0 ? "leave-left" : "leave-right");
    if (opts.fromDrag) inEl.classList.add("no-enter");
    else inEl.classList.add(dir > 0 ? "enter-from-right" : "enter-from-left", "stagger");
    pageTimer = setTimeout(() => {
      cleanupLeaving();
      inEl.classList.remove("enter-from-right", "enter-from-left", "stagger", "no-enter");
    }, 650);
  }

  document.querySelectorAll(".nav-item").forEach(b => {
    const active = b.dataset.target === name;
    b.classList.toggle("active", active);
    if (active) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });

  window.scrollTo({ top: 0, behavior: same ? "smooth" : "auto" });

  if (name === "search") renderSearch();
  if (name === "library") renderLibrary();
  if (name === "videos" && typeof renderVideos === "function") renderVideos();
}

document.querySelectorAll(".nav-item").forEach(b => {
  b.addEventListener("click", () => openPage(b.dataset.target));
});

/* ==========================================================
   Deslizar entre as páginas (Your Mix ⇄ Search ⇄ Library)
   ========================================================== */
(function initPageSwipe() {
  let sx = 0, sy = 0, st = 0, dx = 0;
  let active = false, engaged = false, page = null;
  let peekName = null, peekEl = null;

  const BLOCK = ".hscroll, .filters, input, textarea, .seek-wrap, .sheet, .dialog, .scrim, .full-player, .now-playing, .bottom-nav, .playlist-bar, .settings-page";
  const EASE = "cubic-bezier(.22, 1, .36, 1)";

  function neighborFor(delta) {
    const i = pageOrder.indexOf(document.body.dataset.page);
    const step = (delta < 0 ? 1 : -1) * (settings.swipeInvert ? -1 : 1);
    return pageOrder[i + step] || null;
  }

  function width() {
    return (page && page.getBoundingClientRect().width) || window.innerWidth;
  }

  // mostra a página do lado junto com a atual (assim nunca fica tela vazia)
  function setPeek(name) {
    if (name === peekName) return;
    clearPeek();
    if (!name) return;
    peekName = name;
    peekEl = $(pageIds[name]);
    if (name === "search") renderSearch();
    if (name === "library") renderLibrary();
    if (name === "videos" && typeof renderVideos === "function") renderVideos();
    peekEl.style.transition = "none";
    peekEl.classList.add("peek");
  }

  function clearPeek() {
    if (peekEl) {
      peekEl.classList.remove("peek");
      peekEl.style.transform = "";
      peekEl.style.transition = "";
    }
    peekName = null;
    peekEl = null;
  }

  document.addEventListener("touchstart", e => {
    active = false;
    if (!settings.swipe || e.touches.length !== 1 || fpOpen) return;
    if (document.querySelector(".scrim, .dialog")) return;
    if (e.target.closest && e.target.closest(BLOCK)) return;

    const t = e.touches[0];
    sx = t.clientX;
    sy = t.clientY;
    st = performance.now();
    dx = 0;
    engaged = false;
    active = true;
    page = $(pageIds[document.body.dataset.page]);
    clearPeek();
  }, { passive: true });

  document.addEventListener("touchmove", e => {
    if (!active) return;
    const t = e.touches[0];
    const mx = t.clientX - sx;
    const my = t.clientY - sy;

    if (!engaged) {
      if (Math.abs(my) > 12 && Math.abs(my) > Math.abs(mx)) { active = false; return; } // rolagem vertical
      if (Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.4) {
        engaged = true;
        page.style.transition = "none";
        page.classList.add("dragging");
      } else return;
    }

    e.preventDefault();
    dx = mx;
    const target = neighborFor(dx);
    setPeek(target);

    const W = width();
    if (target) {
      page.style.transform = "translateX(" + dx.toFixed(1) + "px)";
      peekEl.style.transform = "translateX(" + (dx + (dx < 0 ? W : -W)).toFixed(1) + "px)";
    } else {
      page.style.transform = "translateX(" + (dx * 0.16).toFixed(1) + "px)"; // sem página do outro lado: elástico
    }
  }, { passive: false });

  function finish() {
    if (!active) return;
    active = false;
    if (!engaged) return;
    engaged = false;

    const v = Math.abs(dx) / Math.max(1, performance.now() - st);
    const target = neighborFor(dx);
    const W = width();
    page.classList.remove("dragging");

    if (target && peekEl && (Math.abs(dx) > 70 || v > 0.5)) {
      // conclui: a página do lado termina de entrar, a atual termina de sair
      const inEl = peekEl;
      peekName = null;
      peekEl = null;
      page.style.transition = "";
      openPage(target, { fromDrag: true });
      inEl.classList.remove("peek");
      void inEl.offsetWidth;
      inEl.style.transition = "transform .42s " + EASE;
      inEl.style.transform = "";
      setTimeout(() => { inEl.style.transition = ""; }, 460);
    } else {
      // volta com efeito de mola
      const cur = page;
      const other = peekEl;
      cur.style.transition = "transform .5s var(--spring)";
      cur.style.transform = "";
      if (other) {
        other.style.transition = "transform .5s var(--spring)";
        other.style.transform = "translateX(" + (dx < 0 ? W : -W) + "px)";
      }
      setTimeout(() => {
        cur.style.transition = "";
        clearPeek();
      }, 520);
    }
  }

  function cancel() {
    if (!active && !engaged && !peekEl) return;

    const cur = page;
    const other = peekEl;
    const canceledDx = dx;
    const W = width();
    const wasEngaged = engaged;

    active = false;
    engaged = false;
    sx = 0;
    sy = 0;
    st = 0;
    dx = 0;
    page = null;

    if (!cur) {
      clearPeek();
      return;
    }
    cur.classList.remove("dragging");
    if (!wasEngaged) {
      cur.style.transform = "";
      cur.style.transition = "";
      clearPeek();
      return;
    }

    // Um gesto cancelado sempre volta ao estado inicial; nunca conclui a navegação.
    cur.style.transition = "transform .5s var(--spring)";
    cur.style.transform = "";
    if (other) {
      other.style.transition = "transform .5s var(--spring)";
      other.style.transform = "translateX(" + (canceledDx < 0 ? W : -W) + "px)";
    }
    setTimeout(() => {
      if (page !== null || peekEl !== other) return;
      cur.style.transition = "";
      clearPeek();
    }, 520);
  }

  document.addEventListener("touchend", finish, { passive: true });
  document.addEventListener("touchcancel", cancel, { passive: true });
})();

/* ==========================================================
   Puxar para atualizar (Início, Buscar e Biblioteca)
   ========================================================== */
(function initPullToRefresh() {
  const indicator = $("pullRefreshIndicator");
  const shape = indicator && indicator.querySelector(".pull-refresh-shape");
  const status = $("pullRefreshStatus");
  if (!indicator || !shape || !status) return;

  const THRESHOLD = 92;
  const MAX_HEIGHT = 48;
  const BLOCK = ".hscroll, .filters, #homeChips, input, textarea, select, [contenteditable='true'], .seek-wrap, .sheet, .dialog, .scrim, .full-player, .now-playing, .bottom-nav, .playlist-bar, .settings-page, .ob";
  let startX = 0;
  let startY = 0;
  let distance = 0;
  let active = false;
  let pulling = false;
  let refreshPromise = null;
  let settleTimer = 0;

  function setStatus(text) {
    status.textContent = text;
  }

  function settleIndicator(clearStatus) {
    active = false;
    pulling = false;
    distance = 0;
    indicator.classList.remove("is-pulling", "is-refreshing");
    indicator.style.height = "0px";
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (refreshPromise) return;
      shape.style.removeProperty("--pull-scale");
      shape.style.removeProperty("--pull-rotation");
      shape.style.removeProperty("--pull-opacity");
      if (clearStatus) setStatus("");
    }, 360);
  }

  function canStart(e) {
    const page = $(pageIds[document.body.dataset.page]);
    if (!page || !page.classList.contains("active") || !page.contains(e.target)) return false;
    if (window.scrollY > 1 || fpOpen || refreshPromise) return false;
    if (document.body.classList.contains("no-scroll") || document.body.classList.contains("settings-open")) return false;
    if (document.querySelector(".scrim, .dialog, .sheet, .ob")) return false;
    return !(e.target.closest && e.target.closest(BLOCK));
  }

  async function refreshLibrary() {
    if (refreshPromise) return refreshPromise;
    indicator.classList.remove("is-pulling");
    indicator.classList.add("is-refreshing");
    indicator.style.height = MAX_HEIGHT + "px";
    shape.style.setProperty("--pull-scale", "1");
    shape.style.setProperty("--pull-rotation", "0deg");
    shape.style.setProperty("--pull-opacity", "1");
    setStatus("Atualizando biblioteca…");

    const startedAt = performance.now();
    refreshPromise = (async () => {
      try {
        let mediaStoreActive = false;
        let watchedActive = false;
        let sourceSuccesses = 0;
        let sourceFailures = 0;
        if (MN && lsGet("mediaAudioEnabled", false) && typeof syncMediaAudioLibrary === "function") {
          mediaStoreActive = true;
          const result = await syncMediaAudioLibrary(true);
          if (result && typeof result === "object" && !(Number(result.failed) > 0)) sourceSuccesses++;
          else sourceFailures++;
        }
        const watchedFolders = typeof getWatchedFolders === "function" ? getWatchedFolders() : [];
        if (watchedFolders.length && typeof syncWatchedFolder === "function") {
          watchedActive = true;
          const result = await syncWatchedFolder(!mediaStoreActive);
          if (result === true) sourceSuccesses++;
          else sourceFailures++;
        }
        if (typeof refreshAll === "function") refreshAll();
        if (!mediaStoreActive && !watchedActive) {
          showToast("Nenhuma fonte monitorada para atualizar.");
          setStatus("Nenhuma fonte monitorada para atualizar.");
        } else if (sourceSuccesses && sourceFailures) {
          setStatus("Atualização concluída com alguns erros.");
          showToast("Atualização concluída com alguns erros.");
        } else if (sourceFailures) setStatus("Não foi possível atualizar a biblioteca.");
        else setStatus("Biblioteca atualizada.");
      } catch (error) {
        logErr("pull-refresh", error);
        setStatus("Não foi possível atualizar a biblioteca.");
        showToast("Não foi possível atualizar a biblioteca.");
      }

      const remaining = Math.max(0, 480 - (performance.now() - startedAt));
      if (remaining) await new Promise(resolve => setTimeout(resolve, remaining));
    })().finally(() => {
      indicator.classList.remove("is-refreshing");
      indicator.style.height = "0px";
      refreshPromise = null;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        shape.style.removeProperty("--pull-scale");
        shape.style.removeProperty("--pull-rotation");
        shape.style.removeProperty("--pull-opacity");
        setStatus("");
      }, 360);
    });
    return refreshPromise;
  }

  document.addEventListener("touchstart", e => {
    if (pulling) settleIndicator(true);
    else {
      active = false;
      pulling = false;
      distance = 0;
    }
    if (e.touches.length !== 1 || !canStart(e)) return;
    clearTimeout(settleTimer);
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    active = true;
  }, { passive: true });

  document.addEventListener("touchmove", e => {
    if (!active) return;
    if (e.touches.length !== 1 || window.scrollY > 1) {
      settleIndicator(true);
      return;
    }

    const touch = e.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (!pulling) {
      if (dy <= 8) {
        if (dy < -8 || Math.abs(dx) > 14) active = false;
        return;
      }
      if (Math.abs(dx) > Math.max(10, dy * 1.15)) {
        active = false;
        return;
      }
      pulling = true;
      indicator.classList.add("is-pulling");
    } else if (dy <= 0 || Math.abs(dx) > dy * 1.15) {
      settleIndicator(true);
      return;
    }

    e.preventDefault();
    distance = dy;
    const progress = Math.min(1.25, distance / THRESHOLD);
    indicator.style.height = Math.min(MAX_HEIGHT, distance * 0.52) + "px";
    shape.style.setProperty("--pull-scale", String((0.48 + Math.min(1, progress) * 0.52).toFixed(3)));
    shape.style.setProperty("--pull-rotation", (progress * 150).toFixed(1) + "deg");
    shape.style.setProperty("--pull-opacity", String(Math.min(1, progress * 1.15).toFixed(3)));
    setStatus(progress >= 1 ? "Solte para atualizar." : "Puxe para atualizar a biblioteca.");
  }, { passive: false });

  document.addEventListener("touchend", () => {
    if (!active) return;
    active = false;
    if (!pulling) return;
    if (distance >= THRESHOLD) refreshLibrary();
    else settleIndicator(true);
  }, { passive: true });

  document.addEventListener("touchcancel", () => {
    if (active || pulling) settleIndicator(true);
  }, { passive: true });
})();

/* ==========================================================
   Snackbar, bottom sheet e diálogos (Material 3)
   ========================================================== */
let toastTimer = null;

const TOAST_ICONS = {
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
  success: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15-5-5 1.41-1.41L11 14.17l6.59-6.58L19 9l-8 8z"/></svg>',
  warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
  error: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/></svg>'
};

const TOAST_CONTEXT_COPY = {
  app: { pt: "NYX", en: "NYX", es: "NYX" },
  library: { pt: "BIBLIOTECA", en: "LIBRARY", es: "BIBLIOTECA" },
  import: { pt: "IMPORTAÇÃO", en: "IMPORT", es: "IMPORTACIÓN" },
  playback: { pt: "REPRODUÇÃO", en: "PLAYBACK", es: "REPRODUCCIÓN" },
  playlist: { pt: "PLAYLISTA", en: "PLAYLIST", es: "LISTA" },
  lyrics: { pt: "LETRAS", en: "LYRICS", es: "LETRAS" },
  appearance: { pt: "APARÊNCIA", en: "APPEARANCE", es: "APARIENCIA" },
  fonts: { pt: "FONTES", en: "FONTS", es: "FUENTES" },
  folders: { pt: "PASTAS", en: "FOLDERS", es: "CARPETAS" },
  timer: { pt: "TEMPORIZADOR", en: "SLEEP TIMER", es: "TEMPORIZADOR" },
  transition: { pt: "TRANSIÇÃO", en: "TRANSITION", es: "TRANSICIÓN" },
  diagnostics: { pt: "DIAGNÓSTICO", en: "DIAGNOSTICS", es: "DIAGNÓSTICO" },
  permissions: { pt: "PERMISSÕES", en: "PERMISSIONS", es: "PERMISOS" }
};

const TOAST_TONE_COPY = {
  info: { pt: "INFO", en: "INFO", es: "INFO" },
  success: { pt: "SUCESSO", en: "SUCCESS", es: "ÉXITO" },
  warning: { pt: "AVISO", en: "NOTICE", es: "AVISO" },
  error: { pt: "ERRO", en: "ERROR", es: "ERROR" }
};

const TOAST_KICKER_PRESETS = {
  syncComplete: { pt: "SINCRONIZAÇÃO CONCLUÍDA", en: "SYNC COMPLETE", es: "SINCRONIZACIÓN COMPLETADA" },
  importComplete: { pt: "IMPORTAÇÃO CONCLUÍDA", en: "IMPORT COMPLETE", es: "IMPORTACIÓN COMPLETADA" },
  importPartial: { pt: "IMPORTAÇÃO PARCIAL", en: "PARTIAL IMPORT", es: "IMPORTACIÓN PARCIAL" },
  importFailed: { pt: "FALHA NA IMPORTAÇÃO", en: "IMPORT FAILED", es: "ERROR DE IMPORTACIÓN" },
  updateInterrupted: { pt: "ATUALIZAÇÃO INTERROMPIDA", en: "UPDATE INTERRUPTED", es: "ACTUALIZACIÓN INTERRUMPIDA" }
};

function toastToneFor(message) {
  const text = String(message || "").toLocaleLowerCase("pt-BR");
  if (/atualização concluída com alguns erros|alguns erros|algumas falhas/.test(text) || (/alguns|algumas/.test(text) && /(não puderam|não foram|falh|não conseguiram)/.test(text))) return "warning";
  if (/(adicionad[oa]|removid[oa]|aplicad[oa]).*mas não/.test(text)) return "warning";
  if (/só nesta sessão|apenas nesta sessão|removida desta sessão|tentando o seletor|temporariamente limitada|foi desligado depois de falhas|indisponível|só funciona no (?:app )?android|permissão não concedida|permita o acesso|permita notificações/.test(text)) return "warning";
  if (/nenhum erro registrado|já está atualizada|já estão atualizados|já está na lista|já estão na lista|já estão na biblioteca|nenhum gênero novo/.test(text)) return "info";
  if (/não foi possível|não consegui|falh|erro|não puderam|não pode ser|não parece ser|bloqueou|incompatível|não foi salva|não foi salvo/.test(text)) return "error";
  if (/adicionad[oa]s?|importad[oa]s?|criad[oa]s?|atualizad[oa]s?|removid[oa]s?|excluíd[oa]s?|copiad[oa]s?|associad[oa]s?|aplicad[oa]s?|transição suave:/.test(text)) return "success";
  return "info";
}

function translateToastMessage(message) {
  try {
    if (typeof translateString === "function" && typeof currentLang === "string") {
      return translateString(message, currentLang);
    }
  } catch (e) { /* o tradutor pode ainda não ter sido inicializado */ }
  return message;
}

function toastLanguage() {
  try {
    if (currentLang === "en" || currentLang === "es") return currentLang;
  } catch (e) { /* usa português até o tradutor inicializar */ }
  return "pt";
}

function toastContextFor(message, explicitContext) {
  if (Object.prototype.hasOwnProperty.call(TOAST_CONTEXT_COPY, explicitContext)) return explicitContext;
  const text = String(message || "").toLocaleLowerCase("pt-BR");
  if (/temporizador|sleep timer|\btimer\b|música.*pausar|music.*pause/.test(text)) return "timer";
  if (/transição suave|crossfade|\btransition\b/.test(text)) return "transition";
  if (/playlist|lista de reprodução/.test(text)) return "playlist";
  if (/letra|letras|\blrc\b|\blyrics?\b/.test(text)) return "lyrics";
  if (/capa|cover|papel de parede|wallpaper|imagem|\bimage\b|aparência|appearance|\btema\b|\btheme\b/.test(text)) return "appearance";
  if (/(?:fonte|font|fuente|tipograf)[a-záéíóúãõç]*/.test(text) && !/fonte monitorada|monitored source/.test(text)) return "fonts";
  if (/diretório|diretorio|pastas?|folders?|\bdirectory\b/.test(text)) return "folders";
  if (/permiss|permission|permita|acesso aos áudios|audio access|allow access/.test(text)) return "permissions";
  if (/erro registrado|diagn[oó]stic|\blog\b|copiad|copied|armazenamento local|local storage/.test(text)) return "diagnostics";
  if (/aleatório|aleatorio|shuffle|repet|player nativo|native player|reprodução|playback|preparando a música|preparing.*music|tela de bloqueio|lock screen|\bfila\b|\bqueue\b/.test(text)) return "playback";
  if (/biblioteca|library|media store|fonte monitorada|monitored source|gênero|genero|genre/.test(text)) return "library";
  if (/import|áudio|audio|música nova|música (?:foi )?(?:adicionad|importad)|new song|new audio/.test(text)) return "import";
  return "app";
}

function toastKickerFor(message, tone, explicitContext) {
  const language = toastLanguage();
  const context = toastContextFor(message, explicitContext);
  const text = String(message || "").toLocaleLowerCase("pt-BR");
  if (context === "library" && tone === "success") return TOAST_KICKER_PRESETS.syncComplete[language];
  if (context === "import" && tone === "success") return TOAST_KICKER_PRESETS.importComplete[language];
  if (context === "import" && tone === "warning") return TOAST_KICKER_PRESETS.importPartial[language];
  if (context === "import" && tone === "error") return TOAST_KICKER_PRESETS.importFailed[language];
  if (context === "library" && tone === "error" && /atualiz|refresh|update|sync/.test(text)) {
    return TOAST_KICKER_PRESETS.updateInterrupted[language];
  }
  return TOAST_CONTEXT_COPY[context][language] + " · " + TOAST_TONE_COPY[tone][language];
}

function toastCopyParts(message) {
  const text = String(message || "").replace(/\s+/g, " ").trim();
  if (!text) return { title: "", detail: "" };

  const separators = [
    /[:;]\s+/,
    /\s+[—–]\s+/,
    /[.!?…]\s+/,
    /,\s+(?=(?:mas|porém|porque|então|but|pero|because|and|y)(?:\s|$))/i,
    /\s+(?=(?:só|apenas|mas|porém|porque|quando|depois|antes|para|então|only|but|because|when|after|before|solo|pero|cuando|después)(?:\s|$))/i
  ];
  const candidates = separators.flatMap(pattern => {
    const match = pattern.exec(text);
    if (!match) return [];
    const title = text.slice(0, match.index).trim().replace(/[.:;,—–]+$/, "");
    const detail = text.slice(match.index + match[0].length).trim();
    return title.length >= 3 && title.length <= 52 && detail.length >= 8
      ? [{ index: match.index, title, detail }]
      : [];
  }).sort((a, b) => a.index - b.index);

  if (candidates.length) return { title: candidates[0].title, detail: candidates[0].detail };
  if (text.length <= 56) return { title: text, detail: "" };

  let splitAt = text.lastIndexOf(" ", 38);
  if (splitAt < 24) splitAt = text.indexOf(" ", 38);
  if (splitAt >= 20 && text.length - splitAt - 1 >= 12) {
    return {
      title: text.slice(0, splitAt).trim().replace(/[.:;,—–]+$/, ""),
      detail: text.slice(splitAt + 1).trim()
    };
  }
  return { title: text, detail: "" };
}

function showToast(message, options = {}) {
  const text = String(message == null ? "" : message);
  const safeOptions = options && typeof options === "object" ? options : {};
  const displayText = translateToastMessage(text);
  const copy = toastCopyParts(displayText);
  let bar = $("snackbar");

  if (!bar) {
    bar = el("div", "snackbar");
    bar.id = "snackbar";
    document.body.appendChild(bar);
  }

  let icon = bar.querySelector(".snackbar-icon");
  let copyWrap = bar.querySelector(".snackbar-copy");
  let kicker = bar.querySelector(".snackbar-kicker");
  let title = bar.querySelector(".snackbar-title");
  let detail = bar.querySelector(".snackbar-detail");
  if (!icon || !copyWrap || !kicker || !title || !detail) {
    bar.replaceChildren();
    icon = el("span", "snackbar-icon");
    icon.setAttribute("aria-hidden", "true");
    copyWrap = el("span", "snackbar-copy");
    kicker = el("span", "snackbar-kicker");
    kicker.setAttribute("aria-hidden", "true");
    title = el("span", "snackbar-title");
    detail = el("span", "snackbar-detail");
    copyWrap.append(kicker, title, detail);
    bar.append(icon, copyWrap);
  }

  const requestedTone = safeOptions.tone;
  const tone = Object.prototype.hasOwnProperty.call(TOAST_ICONS, requestedTone)
    ? requestedTone
    : toastToneFor(text);
  const kickerText = toastKickerFor(text, tone, safeOptions.context);
  const requestedDuration = Number(safeOptions.duration);
  const duration = Number.isFinite(requestedDuration)
    ? Math.max(1000, Math.min(10000, requestedDuration))
    : copy.detail ? 4400 : 3000;

  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.setAttribute("aria-atomic", "true");
  bar.setAttribute("aria-label", kickerText + ". " + displayText);
  if (typeof translateString === "function") bar.setAttribute("data-notr", "");
  else bar.removeAttribute("data-notr");
  bar.dataset.tone = tone;
  bar._toastSource = text;
  bar._toastOptions = { ...safeOptions };
  bar._toastExpiresAt = Date.now() + duration;
  icon.innerHTML = TOAST_ICONS[tone];
  kicker.textContent = kickerText;
  title.textContent = copy.title;
  detail.textContent = copy.detail;
  detail.hidden = !copy.detail;
  bar.classList.remove("show");
  void bar.offsetWidth;
  bar.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => bar.classList.remove("show"), duration);
}

function refreshToastLanguage() {
  const bar = $("snackbar");
  if (!bar || !bar.classList.contains("show") || typeof bar._toastSource !== "string") return;
  const remaining = bar._toastExpiresAt - Date.now();
  if (remaining <= 0) { bar.classList.remove("show"); return; }
  showToast(bar._toastSource, { ...bar._toastOptions, duration: remaining });
}

let activeSheet = null;
let activeDialog = null;
let modalTitleSerial = 0;

function activeModalElement() {
  if (activeDialog) return activeDialog.dlg;
  if (activeSheet) return activeSheet.sheet;
  if (settingsOpen) return settingsEl;
  return fpOpen ? $("fullPlayer") : null;
}

document.addEventListener("keydown", e => {
  const modal = activeModalElement();
  if (!modal) return;

  if (e.key === "Escape") {
    e.preventDefault();
    if (activeDialog) activeDialog.done(null);
    else if (activeSheet) closeSheet();
    else if (settingsOpen) closeSettings();
    else if (fpOpen) closeFullPlayer();
    return;
  }

  if (e.key !== "Tab") return;
  const focusable = Array.from(modal.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
  )).filter(node => node.getAttribute("aria-hidden") !== "true" && node.getClientRects().length);
  if (!focusable.length) {
    e.preventDefault();
    modal.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

function closeSheet() {
  if (!activeSheet) return;
  const { scrim, sheet, returnFocus } = activeSheet;
  activeSheet = null;

  scrim.classList.remove("show");
  sheet.classList.remove("show");
  sheet.setAttribute("aria-hidden", "true");
  if (returnFocus && returnFocus.isConnected) returnFocus.focus();
  setTimeout(() => {
    scrim.remove();
    sheet.remove();
  }, 260);
}

function presentSheet(scrim, sheet, returnFocus) {
  const title = sheet.querySelector("h3");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("tabindex", "-1");
  if (title) {
    title.id = "sheet-title-" + (++modalTitleSerial);
    sheet.setAttribute("aria-labelledby", title.id);
  } else {
    sheet.setAttribute("aria-label", "Opções");
  }
  scrim.setAttribute("aria-hidden", "true");
  document.body.append(scrim, sheet);
  activeSheet = { scrim, sheet, returnFocus };

  requestAnimationFrame(() => {
    scrim.classList.add("show");
    sheet.classList.add("show");
    const first = sheet.querySelector('button:not([disabled]), input:not([disabled])');
    (first || sheet).focus();
  });
}

function openSheet(title, actions) {
  const returnFocus = activeSheet ? activeSheet.returnFocus : document.activeElement;
  closeSheet();

  const scrim = el("div", "scrim");
  const sheet = el("div", "sheet");
  sheet.appendChild(el("div", "sheet-handle"));
  if (title) sheet.appendChild(el("h3", "", title));

  actions.forEach(a => {
    const btn = el("button", "sheet-item" + (a.danger ? " danger" : ""));
    btn.appendChild(el("span", "material-symbols-rounded", a.icon));
    btn.appendChild(el("span", "", a.label));
    btn.onclick = () => {
      closeSheet();
      a.run();
    };
    sheet.appendChild(btn);
  });

  scrim.onclick = closeSheet;
  presentSheet(scrim, sheet, returnFocus);
}

function showDialog({ title, text, input, confirmLabel = "OK", danger = false }) {
  return new Promise(resolve => {
    const returnFocus = document.activeElement;
    const scrim = el("div", "scrim");
    const dlg = el("div", "dialog");
    const heading = el("h3", "", title);
    heading.id = "dialog-title-" + (++modalTitleSerial);
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    dlg.setAttribute("aria-labelledby", heading.id);
    dlg.setAttribute("tabindex", "-1");
    scrim.setAttribute("aria-hidden", "true");
    dlg.appendChild(heading);
    if (text) dlg.appendChild(el("p", "", text));

    let field = null;
    if (input) {
      field = el("input", "dialog-input");
      field.type = "text";
      field.value = input.value || "";
      field.placeholder = input.placeholder || "";
      field.maxLength = 40;
      dlg.appendChild(field);
    }

    const actions = el("div", "dialog-actions");
    const cancel = el("button", "text-btn", "Cancelar");
    const ok = el("button", "text-btn" + (danger ? " danger" : ""), confirmLabel);
    actions.append(cancel, ok);
    dlg.appendChild(actions);

    let settled = false;
    const done = value => {
      if (settled) return;
      settled = true;
      if (activeDialog && activeDialog.dlg === dlg) activeDialog = null;
      scrim.classList.remove("show");
      dlg.classList.remove("show");
      dlg.setAttribute("aria-hidden", "true");
      setTimeout(() => {
        scrim.remove();
        dlg.remove();
        if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      }, 260);
      resolve(value);
    };

    cancel.onclick = () => done(null);
    scrim.onclick = () => done(null);
    ok.onclick = () => done(field ? field.value.trim() : true);

    if (field) {
      field.addEventListener("keydown", e => {
        if (e.key === "Enter") ok.click();
      });
    }

    document.body.append(scrim, dlg);
    activeDialog = { dlg, done, returnFocus };

    requestAnimationFrame(() => {
      scrim.classList.add("show");
      dlg.classList.add("show");
      if (field) field.focus();
      else ok.focus();
    });
  });
}
