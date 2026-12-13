(() => {
  const DEFAULT_MODEL = {
    a: 0.19790643606970335,
    b: 3.700729823966581,
    base_count: 497,
    submission_count: 0,
    total_count: 497,
  };

  const state = {
    model: { ...DEFAULT_MODEL },
    basePoints: [],
    predictedPoint: null,
    submittedPoint: null,
  };

  // DOM elements
  const navFormulaEl = document.getElementById("nav-formula");
  const statTotalEl = document.getElementById("stat-total");
  const statSubEl = document.getElementById("stat-sub");
  const statAEl = document.getElementById("stat-a");
  const statBEl = document.getElementById("stat-b");

  const predictForm = document.getElementById("predict-form");
  const predictHoursInput = document.getElementById("predict-hours");
  const predictErrorEl = document.getElementById("predict-error");
  const predictResultEl = document.getElementById("predict-result");
  const resultHoursTag = document.getElementById("result-hours-tag");
  const resultScoreVal = document.getElementById("result-score-value");
  const scoreBarFill = document.getElementById("score-bar-fill");
  const resultMathEl = document.getElementById("result-math");
  const resultNoteEl = document.getElementById("result-note");
  const jumpActualBtn = document.getElementById("jump-actual-btn");

  const actualForm = document.getElementById("actual-form");
  const actualHoursInput = document.getElementById("actual-hours");
  const actualScoreInput = document.getElementById("actual-score");
  const actualNoteInput = document.getElementById("actual-note");
  const actualSubmitBtn = document.getElementById("actual-submit-btn");
  const actualFeedbackEl = document.getElementById("actual-feedback");

  const canvas = document.getElementById("regression-chart");

  function fmt(num, digits = 4) {
    return Number(num).toFixed(digits);
  }

  function renderModelStats() {
    const { a, b, base_count, submission_count, total_count } = state.model;
    const sign = b >= 0 ? "+" : "-";
    navFormulaEl.textContent = `y = ${fmt(a, 4)}x ${sign} ${fmt(Math.abs(b), 4)}`;
    statTotalEl.textContent = `${total_count}+`;
    statSubEl.textContent = `${base_count} mẫu gốc + ${submission_count} đóng góp mới`;
    statAEl.textContent = fmt(a, 6);
    statBEl.textContent = fmt(b, 6);
  }

  async function loadModel() {
    try {
      const res = await fetch("/api/model", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load model");
      const data = await res.json();
      if (typeof data.a === "number" && typeof data.b === "number") {
        state.model = { ...DEFAULT_MODEL, ...data };
      }
    } catch {
      state.model = { ...DEFAULT_MODEL };
    }
    renderModelStats();
    drawChart();
  }

  async function loadBaseDataset() {
    try {
      const res = await fetch("/base-data.txt");
      if (!res.ok) return;
      const text = await res.text();
      const lines = text.split(/\r?\n/);
      const pts = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const parts = trimmed.split(/\s+/);
        if (parts.length >= 2) {
          const x = Number(parts[0]);
          const y = Number(parts[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            pts.push({ x, y });
          }
        }
      }
      state.basePoints = pts;
      drawChart();
    } catch {
      // Chart still renders regression line even if base-data fails
    }
  }

  function showAlert(el, message, type) {
    el.textContent = message;
    el.className = `alert ${type}`;
  }

  function hideAlert(el) {
    el.textContent = "";
    el.className = "alert hidden";
  }

  function handlePredict(hoursValue) {
    hideAlert(predictErrorEl);
    const x = Number(String(hoursValue).trim().replace(",", "."));
    if (!Number.isFinite(x) || x < 0 || x > 168) {
      predictResultEl.classList.add("hidden");
      showAlert(
        predictErrorEl,
        "Vui lòng nhập số giờ tự học hợp lệ từ 0 đến 168.",
        "error"
      );
      return;
    }

    // Exact linear regression formula from training.py / a.py: ydd = a * x + b
    const { a, b } = state.model;
    const rawPredicted = a * x + b;
    const clampedScore = Math.max(0, Math.min(10, rawPredicted));

    state.predictedPoint = { x, y: rawPredicted };

    resultHoursTag.textContent = `Với ${x} giờ tự học`;
    resultScoreVal.textContent = clampedScore.toFixed(2);
    scoreBarFill.style.width = `${(clampedScore / 10) * 100}%`;

    const sign = b >= 0 ? "+" : "-";
    resultMathEl.textContent = `y = a × x + b = ${fmt(a, 6)} × ${x} ${sign} ${fmt(
      Math.abs(b),
      6
    )} = ${rawPredicted.toFixed(4)}`;

    if (rawPredicted > 10) {
      resultNoteEl.textContent = `Lưu ý: Kết quả tuyến tính thô là ${rawPredicted.toFixed(
        2
      )}, quy đổi theo thang điểm tối đa là 10.00 / 10.`;
    } else if (rawPredicted < 0) {
      resultNoteEl.textContent = `Lưu ý: Kết quả tuyến tính thô là ${rawPredicted.toFixed(
        2
      )}, quy đổi theo thang điểm tối thiểu là 0.00 / 10.`;
    } else {
      resultNoteEl.textContent =
        "Dự đoán được tính trực tiếp từ mô hình hồi quy tuyến tính y = a·x + b.";
    }

    predictResultEl.classList.remove("hidden");
    actualHoursInput.value = String(x);
    drawChart();
  }

  predictForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handlePredict(predictHoursInput.value);
  });

  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-hours");
      predictHoursInput.value = val;
      handlePredict(val);
    });
  });

  jumpActualBtn.addEventListener("click", () => {
    document.getElementById("actual-section").scrollIntoView({ behavior: "smooth" });
    actualScoreInput.focus();
  });

  actualForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(actualFeedbackEl);

    const hours = Number(String(actualHoursInput.value).trim().replace(",", "."));
    const actualScore = Number(
      String(actualScoreInput.value).trim().replace(",", ".")
    );
    const note = actualNoteInput.value.trim();

    if (!Number.isFinite(hours) || hours < 0 || hours > 168) {
      showAlert(
        actualFeedbackEl,
        "Số giờ tự học phải là số hợp lệ từ 0 đến 168.",
        "error"
      );
      return;
    }

    if (!Number.isFinite(actualScore) || actualScore < 0 || actualScore > 10) {
      showAlert(
        actualFeedbackEl,
        "Điểm thực tế phải là số hợp lệ từ 0 đến 10.",
        "error"
      );
      return;
    }

    actualSubmitBtn.disabled = true;
    actualSubmitBtn.textContent = "Đang lưu dữ liệu...";

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours, actual_score: actualScore, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAlert(
          actualFeedbackEl,
          data.error || "Không thể gửi dữ liệu lúc này. Vui lòng thử lại sau.",
          "error"
        );
        return;
      }

      state.submittedPoint = { x: hours, y: actualScore };
      state.model.submission_count += 1;
      state.model.total_count += 1;
      renderModelStats();
      drawChart();

      showAlert(
        actualFeedbackEl,
        `Cảm ơn bạn! Đã ghi nhận ${hours} giờ học — ${actualScore.toFixed(
          2
        )} điểm vào hệ thống dữ liệu AI.`,
        "success"
      );
      actualScoreInput.value = "";
      actualNoteInput.value = "";
    } catch {
      showAlert(
        actualFeedbackEl,
        "Lỗi kết nối mạng khi gửi dữ liệu. Vui lòng thử lại.",
        "error"
      );
    } finally {
      actualSubmitBtn.disabled = false;
      actualSubmitBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4 20-7z" />
        </svg>
        Gửi điểm thực tế đóng góp
      `;
    }
  });

  // High-DPI Scientific Scatter & Regression Line Chart
  function drawChart() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(260, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = { top: 24, right: 24, bottom: 44, left: 50 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    let maxX = 30;
    for (const p of state.basePoints) {
      if (p.x > maxX) maxX = Math.ceil(p.x / 5) * 5;
    }
    if (state.predictedPoint && state.predictedPoint.x > maxX) {
      maxX = Math.ceil((state.predictedPoint.x + 2) / 5) * 5;
    }
    if (state.submittedPoint && state.submittedPoint.x > maxX) {
      maxX = Math.ceil((state.submittedPoint.x + 2) / 5) * 5;
    }
    const maxY = 10.5;

    const toPxX = (x) => pad.left + (Math.max(0, x) / maxX) * plotW;
    const toPxY = (y) => pad.top + plotH - (Math.max(0, Math.min(maxY, y)) / maxY) * plotH;

    // Clear
    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = "#64748b";

    for (let yTick = 0; yTick <= 10; yTick += 2) {
      const py = toPxY(yTick);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(width - pad.right, py);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(String(yTick), pad.left - 8, py);
    }

    const xStep = maxX <= 30 ? 5 : maxX <= 60 ? 10 : 20;
    for (let xTick = 0; xTick <= maxX; xTick += xStep) {
      const px = toPxX(xTick);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(`${xTick}h`, px, height - pad.bottom + 8);
    }

    // Axes
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, height - pad.bottom);
    ctx.lineTo(width - pad.right, height - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = "#475569";
    ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Số giờ tự học (x)", pad.left + plotW / 2, height - 12);

    ctx.save();
    ctx.translate(15, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Điểm số (y)", 0, 0);
    ctx.restore();

    // Base dataset points
    ctx.fillStyle = "rgba(37, 99, 235, 0.28)";
    for (const pt of state.basePoints) {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Regression line y = a * x + b
    const { a, b } = state.model;
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(toPxX(0), toPxY(b));
    ctx.lineTo(toPxX(maxX), toPxY(a * maxX + b));
    ctx.stroke();
    ctx.restore();

    // Highlight submitted actual point
    if (state.submittedPoint) {
      const px = toPxX(state.submittedPoint.x);
      const py = toPxY(state.submittedPoint.y);
      ctx.fillStyle = "#0d9488";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Highlight predicted point
    if (state.predictedPoint) {
      const clampedY = Math.max(0, Math.min(10, state.predictedPoint.y));
      const px = toPxX(state.predictedPoint.x);
      const py = toPxY(clampedY);

      // Dashed guide lines
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(217, 119, 6, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(px, height - pad.bottom);
      ctx.lineTo(px, py);
      ctx.lineTo(pad.left, py);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Callout label
      const label = `(${state.predictedPoint.x}h, ${clampedY.toFixed(2)}đ)`;
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width + 14;
      const lx = Math.min(width - pad.right - tw, Math.max(pad.left + 4, px - tw / 2));
      const ly = Math.max(pad.top + 4, py - 30);

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw, 22, 6);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, lx + tw / 2, ly + 11);
    }
  }

  // Contact Floating Widget
  const contactFab = document.getElementById("contact-fab");
  const contactPopover = document.getElementById("contact-popover");
  const contactClose = document.getElementById("contact-close");
  const contactWidget = document.getElementById("contact-widget");

  function setContactOpen(open) {
    contactPopover.classList.toggle("hidden", !open);
    contactFab.setAttribute("aria-expanded", String(open));
  }

  contactFab.addEventListener("click", () => {
    const isHidden = contactPopover.classList.contains("hidden");
    setContactOpen(isHidden);
  });

  contactClose.addEventListener("click", () => setContactOpen(false));

  document.addEventListener("click", (e) => {
    if (!contactWidget.contains(e.target)) {
      setContactOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setContactOpen(false);
  });

  window.addEventListener("resize", () => {
    drawChart();
  });

  renderModelStats();
  loadModel();
  loadBaseDataset();
})();
