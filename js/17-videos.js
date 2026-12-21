"use strict";

/* ==========================================================
   Vídeos locais: MediaStore + pastas escolhidas pelo usuário
   ========================================================== */
const VIDEO_DB_NAME = "nyx-videos-db";
const VIDEO_STORE = "videos";
const VIDEO_URI_KEY = "nyxVideoFolders";
let videos = [];
let videoSearchQuery = "";
let videoPlayer = null;
let videoDialog = null;
let videoDialogTitle = null;
let videoDialogMeta = null;

function openVideoDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(VIDEO_DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(VIDEO_STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const videoDbReady = openVideoDb().catch(() => null);
async function videoDbAll() {
  const db = await videoDbReady;
  if (!db) return [];
  return new Promise(resolve => {
    try {
      const req = db.transaction(VIDEO_STORE).objectStore(VIDEO_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch (_) { resolve([]); }
  });
}
async function videoDbPut(record) {
  const db = await videoDbReady;
  if (!db) return false;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(VIDEO_STORE, "readwrite");
      tx.objectStore(VIDEO_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = tx.onabort = () => resolve(false);
    } catch (_) { resolve(false); }
  });
}
async function videoDbDelete(id) {
  const db = await videoDbReady;
  if (!db) return false;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(VIDEO_STORE, "readwrite");
      tx.objectStore(VIDEO_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = tx.onabort = () => resolve(false);
    } catch (_) { resolve(false); }
  });
}
function videoFolders() {
  const saved = lsGet(VIDEO_URI_KEY, []);
  return Array.isArray(saved) ? saved.filter(x => x && x.uri) : [];
}
function saveVideoFolders(value) { lsSet(VIDEO_URI_KEY, value); }
function videoKey(uri) { return "video:" + String(uri || ""); }
function videoRecord(item, source) {
  const uri = String(item && item.uri || "");
  const name = String(item && (item.title || item.name || item.displayName) || "Vídeo").trim() || "Vídeo";
  return {
    id: videoKey(uri), uri, name,
    title: String(item && item.title || name).trim() || name,
    artist: String(item && item.artist || "Vídeo local").trim() || "Vídeo local",
    mimeType: String(item && item.mimeType || "video/*"),
    duration: Number(item && item.duration) || 0,
    size: Number(item && item.size) || 0,
    source: source || "device",
    folder: String(item && item.relativePath || ""),
    lastModified: Number(item && item.lastModified) || 0,
    favorite: false,
    lastPlayed: 0,
    position: 0
  };
}
function formatVideoSize(size) {
  const n = Number(size) || 0;
  if (!n) return "";
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(1) + " GB";
  if (n >= 1024 ** 2) return Math.round(n / 1024 ** 2) + " MB";
  return Math.round(n / 1024) + " KB";
}
function videoDuration(seconds) { return Number(seconds) > 0 ? fmt(seconds) : ""; }
function videoLabel(v) { return [videoDuration(v.duration), formatVideoSize(v.size)].filter(Boolean).join(" · "); }
function filteredVideos() {
  const q = videoSearchQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (!q) return videos.slice();
  return videos.filter(v => [v.name, v.title, v.artist, v.folder].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q));
}
function createVideoItem(video) {
  const row = el("button", "video-item");
  row.type = "button";
  row.append(el("span", "video-thumb material-symbols-rounded", "movie"));
  const text = el("span", "video-item-text");
  text.append(el("strong", "", video.title || video.name), el("small", "", [video.artist, videoLabel(video)].filter(Boolean).join(" · ")));
  row.appendChild(text);
  row.onclick = () => playVideo(video);
  return row;
}
function renderVideos() {
  const list = $("videoList");
  if (!list) return;
  list.replaceChildren();
  const result = filteredVideos();
  const count = $("videoCount");
  if (count) count.textContent = result.length + (result.length === 1 ? " vídeo" : " vídeos");
  if (!result.length) {
    const empty = el("div", "video-empty");
    empty.append(el("span", "material-symbols-rounded", "movie"), el("strong", "", "Nenhum vídeo encontrado"), el("p", "", "Os vídeos do aparelho e das pastas escolhidas aparecerão aqui."));
    list.appendChild(empty);
    return;
  }
  result.sort((a, b) => String(a.title).localeCompare(String(b.title), "pt-BR"));
  result.forEach(v => list.appendChild(createVideoItem(v)));
}
function ensureVideoDialog() {
  if (videoDialog) return;
  videoDialog = el("div", "nyx-video-dialog");
  videoDialog.setAttribute("role", "dialog");
  videoDialog.setAttribute("aria-modal", "true");
  const top = el("div", "nyx-video-top");
  const close = el("button", "icon-btn", "close");
  close.setAttribute("aria-label", "Fechar vídeo");
  close.onclick = closeVideo;
  videoDialogTitle = el("strong", "", "Vídeo");
  videoDialogMeta = el("span", "", "");
  const heading = el("div", "nyx-video-heading");
  heading.append(videoDialogTitle, videoDialogMeta);
  top.append(close, heading);
  videoPlayer = document.createElement("video");
  videoPlayer.controls = true;
  videoPlayer.playsInline = true;
  videoPlayer.preload = "metadata";
  videoPlayer.className = "nyx-video-element";
  videoPlayer.addEventListener("timeupdate", () => {
    const current = videos.find(v => v.id === videoPlayer.dataset.videoId);
    if (current) { current.position = videoPlayer.currentTime; videoDbPut(current); }
  });
  videoPlayer.addEventListener("ended", () => {
    const current = videos.find(v => v.id === videoPlayer.dataset.videoId);
    if (current) { current.position = 0; videoDbPut(current); }
  });
  videoDialog.append(top, videoPlayer);
  document.body.appendChild(videoDialog);
}
async function playVideo(video) {
  ensureVideoDialog();
  videoDialogTitle.textContent = video.title || video.name;
  videoDialogMeta.textContent = [video.artist, videoLabel(video)].filter(Boolean).join(" · ");
  videoPlayer.dataset.videoId = video.id;
  videoPlayer.src = video.uri;
  videoPlayer.currentTime = Math.max(0, Number(video.position) || 0);
  videoDialog.classList.add("open");
  document.body.classList.add("no-scroll");
  video.lastPlayed = Date.now();
  await videoDbPut(video);
  try { await videoPlayer.play(); } catch (_) { showToast("Toque no vídeo para iniciar a reprodução."); }
}
function closeVideo() {
  if (!videoDialog) return;
  videoPlayer.pause();
  videoPlayer.removeAttribute("src");
  videoPlayer.load();
  videoDialog.classList.remove("open");
  document.body.classList.remove("no-scroll");
}
async function syncVideos() {
  const found = new Map();
  try {
    if (MN && typeof MN.listMediaVideoLibrary === "function") {
      const result = await MN.listMediaVideoLibrary();
      (result && result.items || []).forEach(item => {
        const v = videoRecord(item, "device");
        if (v.uri) found.set(v.id, v);
      });
    }
    if (MN && typeof MN.listFolderVideos === "function") {
      for (const folder of videoFolders()) {
        const result = await MN.listFolderVideos({ uri: folder.uri });
        (result && result.items || []).forEach(item => {
          const v = videoRecord(item, "folder");
          if (v.uri) found.set(v.id, v);
        });
      }
    }
  } catch (e) { logErr("videos:sync", e); }
  const old = new Map(videos.map(v => [v.id, v]));
  videos = Array.from(found.values()).map(v => Object.assign(v, old.get(v.id) || {}));
  const currentIds = new Set(videos.map(v => v.id));
  for (const oldVideo of old.values()) if (!currentIds.has(oldVideo.id)) await videoDbDelete(oldVideo.id);
  for (const v of videos) await videoDbPut(v);
  renderVideos();
  return videos.length;
}
async function loadVideos() {
  const saved = await videoDbAll();
  videos = saved.filter(v => v && v.uri);
  renderVideos();
  if (MN) await syncVideos();
}
async function addVideoFolder() {
  if (!MN || typeof MN.pickFolder !== "function") { showToast("A seleção de pastas só está disponível no Android."); return; }
  const result = await MN.pickFolder();
  if (!result || result.cancelled || !result.uri) return;
  const folders = videoFolders();
  if (!folders.some(f => f.uri === result.uri)) folders.push({ uri: result.uri, name: result.name || "Pasta" });
  saveVideoFolders(folders);
  await syncVideos();
  refreshVideoSettings();
  showToast("Pasta de vídeos adicionada");
}
async function removeVideoFolder(uri) {
  saveVideoFolders(videoFolders().filter(f => f.uri !== uri));
  await syncVideos();
  refreshVideoSettings();
}
function pageVideosSettings() {
  const out = [];
  const sec = el("div", "set-sec");
  const head = el("div", "directory-group-head");
  const text = el("div", "set-row-text");
  text.append(el("strong", "Fontes de vídeos"), el("span", "O Nyx encontra vídeos do aparelho automaticamente e também pode ler pastas escolhidas por você."));
  const actions = el("div", "video-settings-actions");
  if (MN && typeof MN.requestVideoLibraryAccess === "function") {
    const permission = el("button", "perm-btn", "Permitir acesso");
    permission.onclick = async () => {
      await MN.requestVideoLibraryAccess();
      await syncVideos();
      refreshVideoSettings();
    };
    actions.appendChild(permission);
  }
  const add = el("button", "perm-btn", "Adicionar pasta");
  add.onclick = addVideoFolder;
  actions.appendChild(add);
  head.append(text, actions); sec.appendChild(head);
  const auto = el("div", "directory-empty", "Vídeos do armazenamento do aparelho são incluídos automaticamente quando o acesso é permitido.");
  sec.appendChild(auto);
  videoFolders().forEach(folder => {
    const row = el("div", "set-row directory-row");
    const label = el("div", "set-row-text");
    label.append(el("strong", folder.name || "Pasta"), el("span", "Pasta adicional escolhida por você"));
    const remove = el("button", "directory-remove");
    remove.setAttribute("aria-label", "Remover " + (folder.name || "pasta"));
    remove.appendChild(el("span", "material-symbols-rounded", "close"));
    remove.onclick = () => removeVideoFolder(folder.uri);
    row.append(el("span", "material-symbols-rounded directory-icon", "folder"), label, remove);
    sec.appendChild(row);
  });
  out.push(sec);
  const info = el("div", "set-sec");
  info.append(el("strong", "", "Qualidade"), el("p", "", "A reprodução usa a aceleração do aparelho e tenta manter a qualidade original do arquivo. O resultado depende do codec, resolução e capacidade do celular."));
  out.push(info);
  return out;
}
function refreshVideoSettings() { if (typeof refreshSettingsPage === "function") refreshSettingsPage(); }

if (typeof SETTINGS_PAGES !== "undefined") SETTINGS_PAGES.videos = { title: "Vídeos", build: pageVideosSettings };
const videoSearch = $("videoSearch");
if (videoSearch) videoSearch.addEventListener("input", () => { videoSearchQuery = videoSearch.value; renderVideos(); });
const videoRefresh = $("videoRefresh");
if (videoRefresh) videoRefresh.onclick = () => syncVideos().then(() => showToast("Vídeos atualizados"));
window.addEventListener("keydown", e => { if (e.key === "Escape" && videoDialog && videoDialog.classList.contains("open")) closeVideo(); });
loadVideos();
