// ====================================================================
//  Sınıf Akvaryumu — Ana uygulama mantığı
// ====================================================================
const App = (() => {
  const root = () => document.getElementById("app");
  const cfg = window.APP_CONFIG;

  let state = {
    view: "loading",
    data: null,
    currentStudent: null, // code
    isTeacher: false,
    draftAvatar: null,
    error: null,
  };

  // ---------------------------------------------------------------
  // Yardımcılar
  // ---------------------------------------------------------------
  function toast(msg) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function genCode() {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const digits = "23456789";
    let s = "";
    for (let i = 0; i < 4; i++) s += letters[Math.floor(Math.random() * letters.length)];
    for (let i = 0; i < 2; i++) s += digits[Math.floor(Math.random() * digits.length)];
    return s;
  }

  function findStudent(data, code) {
    return (data.students || []).find((s) => s.code.toUpperCase() === code.toUpperCase());
  }

  function configLooksUnset() {
    return (
      !cfg ||
      cfg.GITHUB_OWNER === "KULLANICI_ADINIZ" ||
      cfg.GITHUB_TOKEN === "GITHUB_TOKEN_BURAYA"
    );
  }

  async function refresh() {
    const { data } = await GH.fetchData();
    state.data = data;
  }

  // ---------------------------------------------------------------
  // Başlangıç
  // ---------------------------------------------------------------
  async function init() {
    render();
    if (configLooksUnset()) {
      state.view = "config-missing";
      render();
      return;
    }
    try {
      await refresh();
      const savedCode = localStorage.getItem("sa_student_code");
      if (savedCode && findStudent(state.data, savedCode)) {
        state.currentStudent = savedCode;
        state.view = "student";
      } else {
        state.view = "login";
      }
    } catch (e) {
      state.error = e.message;
      state.view = "error";
    }
    render();
  }

  // ---------------------------------------------------------------
  // Eylemler
  // ---------------------------------------------------------------
  async function handleLogin(rawCode) {
    const code = (rawCode || "").trim();
    if (!code) return;
    if (code.toUpperCase() === (cfg.TEACHER_CODE || "").toUpperCase()) {
      state.isTeacher = true;
      state.view = "teacher";
      render();
      return;
    }
    try {
      await refresh();
    } catch (e) {
      toast("Bağlantı hatası: " + e.message);
      return;
    }
    const student = findStudent(state.data, code);
    if (!student) {
      toast("Kod bulunamadı. Öğretmeninize danışın.");
      return;
    }
    state.currentStudent = student.code;
    localStorage.setItem("sa_student_code", student.code);
    state.view = "student";
    render();
  }

  function logout() {
    localStorage.removeItem("sa_student_code");
    state.currentStudent = null;
    state.isTeacher = false;
    state.view = "login";
    render();
  }

  async function markHomeworkDone(subject) {
    const code = state.currentStudent;
    toast("Gönderiliyor...");
    try {
      await GH.update((data) => {
        const s = findStudent(data, code);
        if (!s) return;
        s.pending = s.pending || [];
        s.pending.push({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          date: new Date().toISOString().slice(0, 10),
          subject: subject || "Genel",
        });
      }, `Ödev işaretlendi: ${code}`);
      await refresh();
      toast("Öğretmen onayı bekleniyor \u{1F440}");
      render();
    } catch (e) {
      toast("Gönderilemedi: " + e.message);
    }
  }

  async function approvePending(studentCode, pendingId, approve) {
    toast(approve ? "Onaylanıyor..." : "Reddediliyor...");
    try {
      await GH.update((data) => {
        const s = findStudent(data, studentCode);
        if (!s) return;
        const idx = (s.pending || []).findIndex((p) => p.id === pendingId);
        if (idx === -1) return;
        const item = s.pending[idx];
        s.pending.splice(idx, 1);
        s.history = s.history || [];
        s.history.unshift({ ...item, status: approve ? "approved" : "rejected" });
        if (approve) {
          s.fish = s.fish || { color: "#f59e0b", feedCount: 0 };
          s.fish.feedCount = (s.fish.feedCount || 0) + 1;
        }
      }, `${approve ? "Onay" : "Red"}: ${studentCode}`);
      await refresh();
      toast(approve ? "Onaylandı, balık beslendi! \u{1F41F}" : "Reddedildi.");
      render();
    } catch (e) {
      toast("İşlem başarısız: " + e.message);
    }
  }

  async function addStudent(name) {
    if (!name || !name.trim()) return;
    let code = genCode();
    toast("Öğrenci ekleniyor...");
    try {
      await GH.update((data) => {
        data.students = data.students || [];
        while (findStudent(data, code)) code = genCode();
        data.students.push({
          code,
          name: name.trim(),
          avatar: { skin: 0, hair: 0, hairColor: "#4b3621", outfit: 0, outfitColor: "#3b82f6", accessory: "none" },
          fish: { color: "#f59e0b", feedCount: 0 },
          history: [],
          pending: [],
        });
      }, `Yeni öğrenci: ${name}`);
      await refresh();
      toast(`Eklendi! Kod: ${code}`);
      render();
    } catch (e) {
      toast("Eklenemedi: " + e.message);
    }
  }

  async function removeStudent(code) {
    if (!confirm("Bu öğrenciyi silmek istediğinize emin misiniz?")) return;
    try {
      await GH.update((data) => {
        data.students = (data.students || []).filter((s) => s.code !== code);
      }, `Öğrenci silindi: ${code}`);
      await refresh();
      render();
    } catch (e) {
      toast("Silinemedi: " + e.message);
    }
  }

  function startAvatarEdit() {
    const s = findStudent(state.data, state.currentStudent);
    state.draftAvatar = JSON.parse(JSON.stringify(s.avatar));
    state.view = "avatar-edit";
    render();
  }

  function updateDraft(patch) {
    state.draftAvatar = { ...state.draftAvatar, ...patch };
    render();
  }

  async function saveAvatar() {
    const code = state.currentStudent;
    const avatar = state.draftAvatar;
    toast("Kaydediliyor...");
    try {
      await GH.update((data) => {
        const s = findStudent(data, code);
        if (s) s.avatar = avatar;
      }, `Avatar güncellendi: ${code}`);
      await refresh();
      state.view = "student";
      toast("Avatar kaydedildi!");
      render();
    } catch (e) {
      toast("Kaydedilemedi: " + e.message);
    }
  }

  // ---------------------------------------------------------------
  // Görünümler (render fonksiyonları)
  // ---------------------------------------------------------------
  function viewLoading() {
    return `<div class="container"><div class="card row center"><span class="spinner"></span>&nbsp; Yükleniyor...</div></div>`;
  }

  function viewConfigMissing() {
    return `<div class="container"><div class="card">
      <h3>⚙️ Kurulum tamamlanmadı</h3>
      <p><code>config.js</code> dosyasındaki <b>GITHUB_OWNER</b>, <b>GITHUB_REPO</b> ve <b>GITHUB_TOKEN</b>
      alanlarını doldurup GitHub'a yüklemeniz gerekiyor.</p>
      <p>Adım adım kurulum için <code>README.md</code> dosyasına bakın.</p>
    </div></div>`;
  }

  function viewError() {
    return `<div class="container"><div class="card">
      <h3>⚠️ Bir sorun oluştu</h3>
      <p>${state.error || "Bilinmeyen hata"}</p>
      <button class="btn-primary" onclick="App.init()">Tekrar dene</button>
    </div></div>`;
  }

  function viewLogin() {
    return `<div class="container">
      <div class="card">
        <h2 style="margin-top:0">Giriş Yap</h2>
        <p>Öğretmeninizin verdiği kodu girin.</p>
        <input id="loginInput" type="text" placeholder="Örn: KAPLAN34" autocomplete="off" />
        <button class="btn-primary" onclick="App.submitLogin()">Giriş</button>
      </div>
    </div>`;
  }

  function viewStudent() {
    const s = findStudent(state.data, state.currentStudent);
    if (!s) return viewLogin();
    const stage = FISH.stageFromFeedCount(s.fish.feedCount);
    const next = FISH.nextThreshold(s.fish.feedCount);
    const stageName = FISH.STAGE_NAMES[stage];
    const prevThresh = FISH.STAGE_THRESHOLDS[stage];
    const span = next ? next - prevThresh : 1;
    const progressed = next ? s.fish.feedCount - prevThresh : span;
    const pct = Math.min(100, Math.round((progressed / span) * 100));
    const hasPending = (s.pending || []).length > 0;

    return `<div class="container">
      <div class="card row between">
        <div class="row">
          ${AVATAR.renderSVG(s.avatar, 54)}
          <div><b>${s.name}</b><div class="pill">Kod: ${s.code}</div></div>
        </div>
        <button class="btn-secondary" onclick="App.startAvatarEdit()">Avatarımı Düzenle</button>
      </div>

      <div class="card">
        <div class="row between">
          <b>🐠 Akvaryumum</b>
          <span class="pill">${stageName}</span>
        </div>
        <div class="aquarium">
          ${FISH.bubbles(6)}
          <div class="seaweed" style="left:8%;height:60px;"></div>
          <div class="seaweed" style="left:85%;height:40px;background:#166534;"></div>
          <div class="fish-swim">${FISH.renderFishSVG(s.fish.color, s.fish.feedCount, 90)}</div>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <p style="font-size:0.85rem;color:#64748b;margin:6px 0 0">
          ${next ? `Bir sonraki evreye ${next - s.fish.feedCount} ödev kaldı` : "En üst evredesin! 🎉"}
        </p>
      </div>

      <div class="card">
        <b>📚 Bugünkü ödevini yaptın mı?</b>
        ${hasPending
          ? `<p class="pill pending" style="margin-top:10px">Onay bekleniyor ⏳</p>`
          : `<button class="btn-ok" style="width:100%;margin-top:10px" onclick="App.markDone()">✅ Ödevimi Yaptım</button>`}
      </div>

      <div class="card">
        <b>🗂️ Geçmişim</b>
        ${(s.history || []).length === 0 ? `<p style="color:#94a3b8">Henüz kayıt yok.</p>` :
          (s.history || []).slice(0, 8).map(h => `
            <div class="student-list-item">
              <span>${h.date} — ${h.subject}</span>
              <span class="pill ${h.status}">${h.status === "approved" ? "Onaylandı" : "Reddedildi"}</span>
            </div>`).join("")}
      </div>

      <div class="footer-link">
        <button class="btn-link" onclick="App.logout()">Çıkış yap</button>
      </div>
    </div>`;
  }

  function viewAvatarEdit() {
    const a = state.draftAvatar;
    const skinSwatches = AVATAR.SKIN_TONES.map((c, i) => `
      <div class="swatch ${a.skin === i ? "selected" : ""}" style="background:${c}" onclick="App.updateDraft({skin:${i}})"></div>`).join("");
    const hairColorSwatches = AVATAR.HAIR_COLORS.map((c) => `
      <div class="swatch ${a.hairColor === c ? "selected" : ""}" style="background:${c}" onclick="App.updateDraft({hairColor:'${c}'})"></div>`).join("");
    const outfitColorSwatches = AVATAR.OUTFIT_COLORS.map((c) => `
      <div class="swatch ${a.outfitColor === c ? "selected" : ""}" style="background:${c}" onclick="App.updateDraft({outfitColor:'${c}'})"></div>`).join("");
    const accessoryButtons = AVATAR.ACCESSORIES.map((acc) => {
      const labels = { none: "Yok", glasses: "Gözlük", bow: "Papyon", cap: "Şapka" };
      return `<button class="btn-secondary" style="${a.accessory === acc ? "outline:2px solid #2563eb" : ""}" onclick="App.updateDraft({accessory:'${acc}'})">${labels[acc]}</button>`;
    }).join("");

    return `<div class="container">
      <div class="card" style="text-align:center">
        ${AVATAR.renderSVG(a, 140)}
      </div>
      <div class="card">
        <b>Saç Modeli</b>
        <div class="row center" style="margin-top:8px">
          <button class="picker-arrow" onclick="App.updateDraft({hair:(${a.hair}+${AVATAR.HAIR_STYLES}-1)%${AVATAR.HAIR_STYLES}})">◀</button>
          <span style="width:40px;text-align:center">${a.hair + 1}/${AVATAR.HAIR_STYLES}</span>
          <button class="picker-arrow" onclick="App.updateDraft({hair:(${a.hair}+1)%${AVATAR.HAIR_STYLES}})">▶</button>
        </div>
        <b style="display:block;margin-top:14px">Saç Rengi</b>
        <div class="row wrap" style="margin-top:8px">${hairColorSwatches}</div>
      </div>
      <div class="card">
        <b>Ten Rengi</b>
        <div class="row wrap" style="margin-top:8px">${skinSwatches}</div>
      </div>
      <div class="card">
        <b>Kıyafet Rengi</b>
        <div class="row wrap" style="margin-top:8px">${outfitColorSwatches}</div>
      </div>
      <div class="card">
        <b>Aksesuar</b>
        <div class="row wrap" style="margin-top:8px">${accessoryButtons}</div>
      </div>
      <div class="row" style="gap:10px">
        <button class="btn-secondary" style="flex:1" onclick="App.cancelAvatarEdit()">Vazgeç</button>
        <button class="btn-primary" style="flex:1;margin-top:0" onclick="App.saveAvatar()">Kaydet</button>
      </div>
    </div>`;
  }

  function cancelAvatarEdit() {
    state.view = "student";
    render();
  }

  function viewTeacher() {
    const students = state.data.students || [];
    const allPending = [];
    students.forEach((s) => (s.pending || []).forEach((p) => allPending.push({ ...p, studentCode: s.code, studentName: s.name })));
    allPending.sort((x, y) => (x.date < y.date ? -1 : 1));

    return `<div class="container">
      <div class="card">
        <h2 style="margin-top:0">👩‍🏫 Öğretmen Paneli</h2>
        <b>Bekleyen Onaylar (${allPending.length})</b>
        ${allPending.length === 0 ? `<p style="color:#94a3b8">Bekleyen ödev yok.</p>` :
          allPending.map(p => `
            <div class="student-list-item">
              <span>${p.studentName} — ${p.date} (${p.subject})</span>
              <span class="row">
                <button class="btn-ok" onclick="App.approvePending('${p.studentCode}','${p.id}',true)">✅</button>
                <button class="btn-bad" onclick="App.approvePending('${p.studentCode}','${p.id}',false)">❌</button>
              </span>
            </div>`).join("")}
      </div>

      <div class="card">
        <b>Yeni Öğrenci Ekle</b>
        <input id="newStudentName" type="text" placeholder="Öğrenci adı soyadı" style="margin-top:8px" />
        <button class="btn-primary" onclick="App.submitAddStudent()">Ekle ve Kod Üret</button>
      </div>

      <div class="card">
        <b>Öğrenciler (${students.length})</b>
        ${students.map(s => `
          <div class="student-list-item">
            <span class="row">${AVATAR.renderSVG(s.avatar, 32)} ${s.name} <span class="pill">${s.code}</span></span>
            <span class="row">
              <span class="pill">🐟 ${s.fish.feedCount}</span>
              <button class="btn-bad" onclick="App.removeStudent('${s.code}')">Sil</button>
            </span>
          </div>`).join("")}
      </div>

      <div class="footer-link">
        <button class="btn-link" onclick="App.logout()">Çıkış yap</button>
      </div>
    </div>`;
  }

  function render() {
    const map = {
      loading: viewLoading,
      "config-missing": viewConfigMissing,
      error: viewError,
      login: viewLogin,
      student: viewStudent,
      "avatar-edit": viewAvatarEdit,
      teacher: viewTeacher,
    };
    root().innerHTML = (map[state.view] || viewLoading)();
  }

  // Enter tuşu ile giriş
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const loginInput = document.getElementById("loginInput");
      if (loginInput) App.submitLogin();
      const newStudentName = document.getElementById("newStudentName");
      if (newStudentName) App.submitAddStudent();
    }
  });

  return {
    init,
    submitLogin: () => handleLogin(document.getElementById("loginInput").value),
    logout,
    markDone: () => markHomeworkDone("Genel"),
    approvePending,
    submitAddStudent: () => {
      const el = document.getElementById("newStudentName");
      addStudent(el.value);
      el.value = "";
    },
    removeStudent,
    startAvatarEdit,
    cancelAvatarEdit,
    updateDraft,
    saveAvatar,
  };
})();

window.addEventListener("DOMContentLoaded", () => App.init());
