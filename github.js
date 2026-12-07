// ====================================================================
//  GitHub Contents API ile veri okuma / yazma katmanı
// ====================================================================
const GH = (() => {
  const cfg = window.APP_CONFIG;
  const apiBase = `https://api.github.com/repos/${cfg.GITHUB_OWNER}/${cfg.GITHUB_REPO}/contents/${cfg.DATA_PATH}`;

  function authHeaders(extra = {}) {
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...extra,
    };
    if (cfg.GITHUB_TOKEN && cfg.GITHUB_TOKEN !== "GITHUB_TOKEN_BURAYA") {
      headers.Authorization = `token ${cfg.GITHUB_TOKEN}`;
    }
    return headers;
  }

  // UTF-8 güvenli base64 encode/decode
  function b64encode(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }
  function b64decode(str) {
    return decodeURIComponent(escape(atob(str)));
  }

  async function fetchData() {
    const res = await fetch(`${apiBase}?ref=${cfg.GITHUB_BRANCH}&t=${Date.now()}`, {
      headers: authHeaders(),
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `Veri okunamadı (HTTP ${res.status}). ${body.slice(0, 300)}`
      );
    }
    const json = await res.json();
    const text = b64decode(json.content.replace(/\n/g, ""));
    return { data: JSON.parse(text), sha: json.sha };
  }

  async function putData(newData, sha, message) {
    const res = await fetch(apiBase, {
      method: "PUT",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        message: message || "Veri güncellendi",
        content: b64encode(JSON.stringify(newData, null, 2)),
        sha,
        branch: cfg.GITHUB_BRANCH,
      }),
    });
    if (res.status === 409) {
      const err = new Error("conflict");
      err.conflict = true;
      throw err;
    }
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Yazma başarısız (HTTP ${res.status}). ${body.slice(0, 200)}`);
    }
    return res.json();
  }

  // mutator(data) -> data'yı yerinde değiştirir (veya yeni data döndürür)
  // Çakışma olursa taze veriyi tekrar çeker ve tekrar dener (en fazla 4 kez).
  async function update(mutator, message) {
    let lastErr;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const { data, sha } = await fetchData();
        const result = mutator(data) || data;
        await putData(result, sha, message);
        return result;
      } catch (e) {
        lastErr = e;
        if (e.conflict) {
          await new Promise((r) => setTimeout(r, 300 + attempt * 300));
          continue;
        }
        throw e;
      }
    }
    throw lastErr || new Error("Bilinmeyen hata");
  }

  return { fetchData, update };
})();
