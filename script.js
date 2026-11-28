// =============== À REMPLIR (voir les étapes Supabase) ===============
const SUPABASE_URL = "https://etwdmgujmcmknviimfog.supabase.co";
const SUPABASE_KEY = "sb_publishable_szr_5oJq825V6sdMuIq1gg_CL9JTvS6";
// ====================================================================

const DIRS = [
  ["margiela-tv", "MARGIELA TV"],
  ["graph", "GRAPH"],
  ["creation", "CREATION"],
  ["projet", "PROJET"],
];
const IMG_DOSSIER = "mac_file-removebg-preview.png";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
let items = [], cur = null, admin = false;

function youtubeId(u) {
  const m = (u || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

async function load() {
  const { data, error } = await sb.from("items").select("*").order("created_at", { ascending: false });
  if (!error) items = data || [];
  renderHome(); renderDir();
}

// ---- Accueil ----
function renderHome() {
  const h = $("home"); h.textContent = "";
  DIRS.forEach(([k, n]) => {
    const c = items.filter(i => i.dossier === k).length;
    const b = document.createElement("button"); b.className = "f";
    const im = document.createElement("img"); im.src = IMG_DOSSIER; im.alt = n;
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
  const l = items.filter(i => i.dossier === cur);
  if (!l.length) { const e = document.createElement("div"); e.className = "empty"; e.textContent = "Dossier vide"; g.appendChild(e); return; }
  l.forEach(i => {
    const d = document.createElement("div"); d.className = "it"; let el;
    if (i.type === "photo") {
      el = document.createElement("img"); el.src = i.url; el.alt = i.titre || ""; el.loading = "lazy";
      el.onclick = () => { $("lb").firstChild.src = i.url; $("lb").classList.add("on"); };
    } else if (i.type === "video") {
      const yt = youtubeId(i.url);
      if (yt) {
        el = document.createElement("iframe");
        el.src = "https://www.youtube.com/embed/" + yt;
        el.style.cssText = "width:100%;aspect-ratio:16/9;border:0";
        el.allowFullscreen = true;
      } else {
        el = document.createElement("video"); el.src = i.url; el.controls = true; el.playsInline = true; el.preload = "metadata";
      }
    } else {
      el = document.createElement("a"); el.className = "lk"; el.target = "_blank"; el.rel = "noopener noreferrer";
      el.href = /^https?:\/\//.test(i.url) ? i.url : "#";
      const b = document.createElement("b"); b.textContent = i.titre || i.url;
      const u = document.createElement("i"); u.textContent = i.url; el.append(b, u);
    }
    d.appendChild(el);
    if (i.type !== "link" && i.titre) { const c = document.createElement("div"); c.className = "cap"; c.textContent = i.titre; d.appendChild(c); }
    if (admin) {
      const x = document.createElement("button"); x.className = "del"; x.textContent = "supprimer";
      x.onclick = async () => {
        if (!confirm("Supprimer ?")) return;
        if (i.path) await sb.storage.from("contenu").remove([i.path]);
        await sb.from("items").delete().eq("id", i.id);
        load();
      };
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
  $("ul").textContent = t === "link" ? "URL du lien" : "Ou URL (https://…, YouTube ok)";
};
$("adm").onclick = () => $("panel").classList.toggle("on");

function setAdmin(on) {
  admin = on;
  $("login").classList.toggle("on", !on);
  $("add").style.display = on ? "block" : "none";
  renderDir();
}
$("in").onclick = async () => {
  const { error } = await sb.auth.signInWithPassword({ email: $("em").value.trim(), password: $("pw").value });
  $("msg").textContent = error ? "Connexion refusée : " + error.message : "";
  if (!error) $("pw").value = "";
};
$("out").onclick = () => sb.auth.signOut();
sb.auth.onAuthStateChange((_e, session) => setAdmin(!!session));

$("go").onclick = async () => {
  const m = $("msg"), t = $("ty").value, dossier = $("fo").value, titre = $("ti").value.trim(), ur = $("ur").value.trim(), fs = [...$("fi").files];
  let n = 0;
  try {
    if (t !== "link") {
      for (const f of fs) {
        m.textContent = "Envoi de " + f.name + "…";
        const ext = (f.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = crypto.randomUUID() + "." + ext;
        const up = await sb.storage.from("contenu").upload(path, f, { contentType: f.type });
        if (up.error) throw up.error;
        const url = sb.storage.from("contenu").getPublicUrl(path).data.publicUrl;
        const ins = await sb.from("items").insert({ dossier, type: t, url, titre: fs.length > 1 ? "" : titre, path });
        if (ins.error) throw ins.error;
        n++;
      }
    }
    if (ur) {
      if (!/^https:\/\//.test(ur)) { m.textContent = "L'URL doit commencer par https://"; return; }
      const ins = await sb.from("items").insert({ dossier, type: t, url: ur, titre });
      if (ins.error) throw ins.error;
      n++;
    }
    if (!n) { m.textContent = "Ajoute un fichier ou une URL."; return; }
    m.textContent = "Ajouté ✓"; $("ti").value = ""; $("ur").value = ""; $("fi").value = "";
    load();
  } catch (e) { m.textContent = "Erreur : " + (e.message || e); }
};

// ---- Démarrage ----
if (location.hash === "#admin") $("adm").style.display = "block";
setAdmin(false);
renderHome();
load();
