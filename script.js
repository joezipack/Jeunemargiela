// ---- Dossiers : modifie ici les noms / ajoute-en ----
const DIRS = [
  ["margiela-tv", "MARGIELA TV"],
  ["graph", "GRAPH"],
  ["creation", "CREATION"],
  ["projet", "PROJET"],
];

const $ = id => document.getElementById(id);
let items = [], cur = null, DB = null;

// ---- Stockage local (IndexedDB) : fichiers + liens restent dans TON navigateur ----
function openDB() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open("jeune-margiela", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("items", { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
const tx = (m) => DB.transaction("items", m).objectStore("items");
const getAll = () => new Promise(ok => { const q = tx("readonly").getAll(); q.onsuccess = () => ok(q.result); });
const put = (o) => new Promise(ok => { tx("readwrite").put(o).onsuccess = ok; });
const del = (id) => new Promise(ok => { tx("readwrite").delete(id).onsuccess = ok; });
const srcOf = i => i.blob ? URL.createObjectURL(i.blob) : i.url;
async function reload() { items = await getAll(); renderHome(); renderDir(); }

// ---- Accueil ----
function renderHome() {
  const h = $("home"); h.textContent = "";
  DIRS.forEach(([k, n]) => {
    const c = items.filter(i => i.folder === k).length;
    const b = document.createElement("button"); b.className = "f";
   const im = document.createElement("img"); im.src = "mac_file-removebg-preview.png"; im.alt = n;
    const s = document.createElement("span"); s.textContent = n;
    const m = document.createElement("small"); m.textContent = c ? " (" + c + ")" : ""; s.appendChild(m);
    b.append(im, s); b.onclick = () => openDir(k); h.appendChild(b);
  });
}

// ---- Dossier ouvert ----
function openDir(k) {
  cur = k;
  $("wt").textContent = DIRS.find(d => d[0] === k)[1];
  $("win").classList.add("on");
  renderDir();
}
function renderDir() {
  if (!cur) return;
  const g = $("gr"); g.textContent = "";
  const l = items.filter(i => i.folder === cur).sort((a, b) => b.ts - a.ts);
  if (!l.length) { const e = document.createElement("div"); e.className = "empty"; e.textContent = "Dossier vide"; g.appendChild(e); return; }
  const admin = !!$("adm").offsetParent;
  l.forEach(i => {
    const d = document.createElement("div"); d.className = "it"; let el;
    if (i.type === "photo") {
      el = document.createElement("img"); el.src = srcOf(i); el.alt = i.title || "";
      el.onclick = () => { $("lb").firstChild.src = el.src; $("lb").classList.add("on"); };
    } else if (i.type === "video") {
      el = document.createElement("video"); el.src = srcOf(i); el.controls = true; el.playsInline = true;
    } else {
      el = document.createElement("a"); el.className = "lk"; el.target = "_blank"; el.rel = "noopener noreferrer";
      el.href = /^https?:\/\//.test(i.url) ? i.url : "#";
      const b = document.createElement("b"); b.textContent = i.title || i.url;
      const u = document.createElement("i"); u.textContent = i.url; el.append(b, u);
    }
    d.appendChild(el);
    if (i.type !== "link" && i.title) { const c = document.createElement("div"); c.className = "cap"; c.textContent = i.title; d.appendChild(c); }
    if (admin) {
      const x = document.createElement("button"); x.className = "del"; x.textContent = "supprimer";
      x.onclick = async () => { if (confirm("Supprimer ?")) { await del(i.id); reload(); } };
      d.appendChild(x);
    }
    g.appendChild(d);
  });
}
$("back").onclick = () => { $("win").classList.remove("on"); cur = null; };
$("lb").onclick = () => $("lb").classList.remove("on");
document.addEventListener("keydown", e => { if (e.key === "Escape") $("lb").classList.remove("on"); });

// ---- Admin ----
DIRS.forEach(([k, n]) => { const o = document.createElement("option"); o.value = k; o.textContent = n; $("fo").appendChild(o); });
$("ty").onchange = () => {
  const t = $("ty").value;
  $("fw").style.display = t === "link" ? "none" : "block";
  $("ul").textContent = t === "link" ? "URL du lien" : "Ou URL";
};
$("adm").onclick = () => $("panel").classList.toggle("on");
$("go").onclick = async () => {
  const m = $("msg"), t = $("ty").value, fo = $("fo").value, ti = $("ti").value.trim(), ur = $("ur").value.trim(), fs = [...$("fi").files];
  let n = 0;
  if (t !== "link") for (const f of fs) await put({ id: crypto.randomUUID(), folder: fo, type: t, blob: f, title: fs.length > 1 ? "" : ti, ts: Date.now() + n++ });
  if (ur) {
    if (!/^https?:\/\//.test(ur)) { m.textContent = "L'URL doit commencer par https://"; return; }
    await put({ id: crypto.randomUUID(), folder: fo, type: t, url: ur, title: ti, ts: Date.now() + n++ });
  }
  if (!n) { m.textContent = "Ajoute un fichier ou une URL."; return; }
  m.textContent = "Ajouté ✓"; $("ti").value = ""; $("ur").value = ""; $("fi").value = "";
  reload();
};

// ---- Démarrage ----
if (location.hash === "#admin") $("adm").style.display = "block";
renderHome();
openDB().then(d => { DB = d; reload(); });