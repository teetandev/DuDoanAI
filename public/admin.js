(() => {
  const TOKEN_KEY = "teetan_admin_token";

  const state = {
    token: sessionStorage.getItem(TOKEN_KEY) || "",
    submissions: [],
    baseDataText: "",
  };

  const loginView = document.getElementById("login-view");
  const dashboardView = document.getElementById("dashboard-view");
  const logoutBtn = document.getElementById("logout-btn");
  const dbStatusPill = document.getElementById("db-status-pill");
  const dbWarningBanner = document.getElementById("db-warning-banner");

  const loginForm = document.getElementById("login-form");
  const passwordInput = document.getElementById("admin-password");
  const loginBtn = document.getElementById("login-btn");
  const loginErrorEl = document.getElementById("login-error");

  const tsnPasteInput = document.getElementById("tsn-paste");
  const paramAInput = document.getElementById("param-a");
  const paramBInput = document.getElementById("param-b");
  const paramsForm = document.getElementById("params-form");
  const saveParamsBtn = document.getElementById("save-params-btn");
  const paramsUpdatedEl = document.getElementById("params-updated");
  const paramsFeedbackEl = document.getElementById("params-feedback");
  const preview5El = document.getElementById("preview-5");
  const preview10El = document.getElementById("preview-10");
  const preview20El = document.getElementById("preview-20");

  const downloadFullBtn = document.getElementById("download-full-btn");
  const downloadNewBtn = document.getElementById("download-new-btn");
  const copyNewBtn = document.getElementById("copy-new-btn");
  const exportFeedbackEl = document.getElementById("export-feedback");

  const manualForm = document.getElementById("manual-add-form");
  const manualHoursInput = document.getElementById("manual-hours");
  const manualScoreInput = document.getElementById("manual-score");
  const manualNoteInput = document.getElementById("manual-note");
  const manualAddBtn = document.getElementById("manual-add-btn");
  const manualFeedbackEl = document.getElementById("manual-feedback");

  const subCountEl = document.getElementById("sub-count");
  const tbodyEl = document.getElementById("submissions-tbody");
  const refreshBtn = document.getElementById("refresh-btn");

  function showAlert(el, msg, type) {
    el.textContent = msg;
    el.className = `alert ${type}`;
  }

  function hideAlert(el) {
    el.textContent = "";
    el.className = "alert hidden";
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function authHeaders(extra = {}) {
    return {
      Authorization: `Bearer ${state.token}`,
      ...extra,
    };
  }

  function setLoggedIn(isLoggedIn) {
    loginView.classList.toggle("hidden", isLoggedIn);
    dashboardView.classList.toggle("hidden", !isLoggedIn);
    logoutBtn.classList.toggle("hidden", !isLoggedIn);
    if (!isLoggedIn) {
      dbStatusPill.classList.add("hidden");
    }
  }

  function logout() {
    state.token = "";
    sessionStorage.removeItem(TOKEN_KEY);
    setLoggedIn(false);
    passwordInput.value = "";
    passwordInput.focus();
  }

  function updatePreview() {
    const a = Number(String(paramAInput.value).trim().replace(",", "."));
    const b = Number(String(paramBInput.value).trim().replace(",", "."));
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      preview5El.textContent = "--";
      preview10El.textContent = "--";
      preview20El.textContent = "--";
      return;
    }
    const calc = (x) => `${(a * x + b).toFixed(2)} đ`;
    preview5El.textContent = calc(5);
    preview10El.textContent = calc(10);
    preview20El.textContent = calc(20);
  }

  function setDbStatus(connected) {
    dbStatusPill.classList.remove("hidden");
    if (connected) {
      dbStatusPill.className = "status-pill ok";
      dbStatusPill.textContent = "Cloudflare D1: Đã kết nối";
      dbWarningBanner.classList.add("hidden");
    } else {
      dbStatusPill.className = "status-pill warn";
      dbStatusPill.textContent = "Cloudflare D1: Chưa gắn binding DB";
      dbWarningBanner.classList.remove("hidden");
    }
  }

  function renderSubmissions() {
    subCountEl.textContent = String(state.submissions.length);
    if (!state.submissions.length) {
      tbodyEl.innerHTML =
        '<tr><td colspan="6" class="empty-state">Chưa có dữ liệu đóng góp nào từ người dùng.</td></tr>';
      return;
    }

    tbodyEl.innerHTML = state.submissions
      .map(
        (item) => `
        <tr>
          <td style="font-family:var(--font-mono);">#${item.id}</td>
          <td style="font-family:var(--font-mono); font-weight:600;">${Number(item.hours)}</td>
          <td style="font-family:var(--font-mono); font-weight:700; color:var(--primary);">${Number(
            item.actual_score
          ).toFixed(2)}</td>
          <td>${escapeHtml(item.note || "—")}</td>
          <td style="color:var(--text-muted); font-size:13px;">${escapeHtml(
            formatDateTime(item.created_at)
          )}</td>
          <td>
            <button type="button" class="btn btn-danger-ghost" data-delete-id="${item.id}">
              Xóa
            </button>
          </td>
        </tr>`
      )
      .join("");
  }

  async function loadDashboard() {
    const [modelRes, subRes] = await Promise.all([
      fetch("/api/admin/model", { headers: authHeaders(), cache: "no-store" }),
      fetch("/api/admin/submissions", { headers: authHeaders(), cache: "no-store" }),
    ]);

    if (modelRes.status === 401 || subRes.status === 401) {
      logout();
      return;
    }

    const modelData = await modelRes.json();
    const subData = await subRes.json();

    setDbStatus(Boolean(modelData.db_connected));

    paramAInput.value = String(modelData.a);
    paramBInput.value = String(modelData.b);
    paramsUpdatedEl.textContent = `Cập nhật gần nhất: ${formatDateTime(
      modelData.updated_at
    )}`;
    updatePreview();

    state.submissions = Array.isArray(subData.submissions)
      ? subData.submissions
      : [];
    renderSubmissions();
  }

  async function loadBaseData() {
    try {
      const res = await fetch("/base-data.txt");
      if (res.ok) {
        state.baseDataText = (await res.text()).trim();
      }
    } catch {
      state.baseDataText = "";
    }
  }

  function formatNewRowsAsDataTxt() {
    // Chronological order (oldest first) matching data.txt format: "<hours> <score>"
    return [...state.submissions]
      .reverse()
      .map((item) => `${Number(item.hours)} ${Number(item.actual_score).toFixed(2)}`)
      .join("\n");
  }

  function triggerDownload(filename, content) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Events
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(loginErrorEl);
    loginBtn.disabled = true;
    loginBtn.textContent = "Đang xác thực...";

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        showAlert(loginErrorEl, data.error || "Đăng nhập thất bại.", "error");
        return;
      }

      state.token = data.token;
      sessionStorage.setItem(TOKEN_KEY, state.token);
      setLoggedIn(true);
      await loadDashboard();
    } catch {
      showAlert(loginErrorEl, "Không thể kết nối máy chủ.", "error");
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Đăng nhập vào Admin";
    }
  });

  logoutBtn.addEventListener("click", logout);

  tsnPasteInput.addEventListener("input", () => {
    const tokens = tsnPasteInput.value
      .trim()
      .replace(/,/g, ".")
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length >= 2) {
      const a = Number(tokens[0]);
      const b = Number(tokens[1]);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        paramAInput.value = tokens[0];
        paramBInput.value = tokens[1];
        updatePreview();
      }
    }
  });

  paramAInput.addEventListener("input", updatePreview);
  paramBInput.addEventListener("input", updatePreview);

  paramsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(paramsFeedbackEl);

    const a = Number(String(paramAInput.value).trim().replace(",", "."));
    const b = Number(String(paramBInput.value).trim().replace(",", "."));
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      showAlert(paramsFeedbackEl, "Tham số a và b phải là số thực hợp lệ.", "error");
      return;
    }

    saveParamsBtn.disabled = true;
    saveParamsBtn.textContent = "Đang lưu tham số...";

    try {
      const res = await fetch("/api/admin/model", {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ a, b }),
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAlert(paramsFeedbackEl, data.error || "Lỗi khi lưu tham số.", "error");
        return;
      }

      paramsUpdatedEl.textContent = `Cập nhật gần nhất: ${formatDateTime(
        data.updated_at
      )}`;
      showAlert(
        paramsFeedbackEl,
        `Đã lưu tham số mới: a = ${data.a}, b = ${data.b}. Toàn bộ website đã áp dụng ngay!`,
        "success"
      );
    } catch {
      showAlert(paramsFeedbackEl, "Lỗi kết nối mạng khi lưu tham số.", "error");
    } finally {
      saveParamsBtn.disabled = false;
      saveParamsBtn.textContent = "Lưu tham số a, b lên website";
    }
  });

  manualForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(manualFeedbackEl);

    const hours = Number(String(manualHoursInput.value).trim().replace(",", "."));
    const actual_score = Number(
      String(manualScoreInput.value).trim().replace(",", ".")
    );
    const note = manualNoteInput.value.trim();

    manualAddBtn.disabled = true;
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ hours, actual_score, note }),
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAlert(manualFeedbackEl, data.error || "Không thể thêm dữ liệu.", "error");
        return;
      }

      manualHoursInput.value = "";
      manualScoreInput.value = "";
      manualNoteInput.value = "";
      showAlert(manualFeedbackEl, "Đã thêm mẫu dữ liệu mới.", "success");
      await loadDashboard();
    } catch {
      showAlert(manualFeedbackEl, "Lỗi kết nối mạng.", "error");
    } finally {
      manualAddBtn.disabled = false;
    }
  });

  tbodyEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-id]");
    if (!btn) return;
    const id = btn.getAttribute("data-delete-id");
    if (!confirm(`Bạn có chắc muốn xóa mẫu dữ liệu #${id} không?`)) return;

    btn.disabled = true;
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (res.ok) {
        state.submissions = state.submissions.filter(
          (item) => String(item.id) !== String(id)
        );
        renderSubmissions();
      }
    } finally {
      btn.disabled = false;
    }
  });

  refreshBtn.addEventListener("click", () => {
    loadDashboard();
  });

  downloadFullBtn.addEventListener("click", async () => {
    hideAlert(exportFeedbackEl);
    if (!state.baseDataText) {
      await loadBaseData();
    }
    const baseLinesCount = state.baseDataText
      ? state.baseDataText.split(/\r?\n/).filter((line) => line.trim()).length
      : 0;
    const newLines = formatNewRowsAsDataTxt();
    const parts = [state.baseDataText, newLines].filter(Boolean);
    const content = `${parts.join("\n")}\n`;
    triggerDownload("data.txt", content);
    showAlert(
      exportFeedbackEl,
      `Đã tải data.txt đầy đủ (${baseLinesCount + state.submissions.length} dòng) sẵn sàng chạy training.py!`,
      "success"
    );
  });

  downloadNewBtn.addEventListener("click", () => {
    hideAlert(exportFeedbackEl);
    if (!state.submissions.length) {
      showAlert(exportFeedbackEl, "Hiện chưa có dữ liệu mới nào để tải.", "warning");
      return;
    }
    triggerDownload("data_moi.txt", `${formatNewRowsAsDataTxt()}\n`);
    showAlert(
      exportFeedbackEl,
      `Đã tải data_moi.txt gồm ${state.submissions.length} dòng mới.`,
      "success"
    );
  });

  copyNewBtn.addEventListener("click", async () => {
    hideAlert(exportFeedbackEl);
    if (!state.submissions.length) {
      showAlert(exportFeedbackEl, "Hiện chưa có dữ liệu mới nào để sao chép.", "warning");
      return;
    }
    try {
      await navigator.clipboard.writeText(formatNewRowsAsDataTxt());
      showAlert(
        exportFeedbackEl,
        `Đã sao chép ${state.submissions.length} dòng định dạng "giờ điểm" vào bộ nhớ tạm.`,
        "success"
      );
    } catch {
      showAlert(
        exportFeedbackEl,
        "Trình duyệt không cho phép sao chép tự động, hãy dùng nút Tải data_moi.txt.",
        "warning"
      );
    }
  });

  // Boot
  loadBaseData();
  if (state.token) {
    setLoggedIn(true);
    loadDashboard();
  } else {
    setLoggedIn(false);
  }
})();
