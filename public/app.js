(() => {
  const predictForm = document.getElementById("predict-form");
  const predictHoursInput = document.getElementById("predict-hours");
  const predictBtn = document.getElementById("predict-btn");
  const predictErrorEl = document.getElementById("predict-error");
  const predictResultEl = document.getElementById("predict-result");
  const resultHoursTag = document.getElementById("result-hours-tag");
  const resultScoreVal = document.getElementById("result-score-value");
  const scoreBarFill = document.getElementById("score-bar-fill");
  const empathyMessageEl = document.getElementById("empathy-message");

  const EMPATHY_TIERS = {
    low: [
      "Đừng nản lòng nhé! Thời gian tự học hiện còn hơi ít, chỉ cần thêm mỗi ngày một chút là điểm số sẽ cải thiện rất nhanh.",
      "Ai cũng có lúc bận rộn hoặc chưa kịp tập trung. Thử tăng thêm vài giờ tự học mỗi tuần, kết quả chắc chắn sẽ khác hẳn!",
      "Điểm dự kiến đang hơi khiêm tốn — bạn hãy dành thêm thời gian ôn tập kỹ hơn để tự tin bước vào phòng thi nhé.",
      "Chậm một nhịp không sao cả, quan trọng là bắt đầu từ hôm nay. Tăng thêm giờ tự học sẽ giúp bạn bứt phá rõ rệt!",
      "Học hơi ít khiến điểm chưa như ý, nhưng bạn hoàn toàn có thể lật ngược tình thế nếu phân bổ lại lịch ôn sớm hơn.",
      "Cố lên nhé! Chỉ cần đều đặn thêm 1–2 giờ tập trung mỗi ngày, nền kiến thức vững lên là điểm số cũng sẽ lên theo.",
      "Đừng quá áp lực với con số này — coi đây là lời nhắc nhẹ để mình dành thêm chút thời gian cho việc học nhé!",
    ],
    mid: [
      "Bạn đã có nền tảng khá ổn rồi! Chỉ cần dành thêm chút thời gian luyện tập nữa là dễ dàng chạm mức khá.",
      "Mức điểm khá an toàn rồi nè, nhưng bạn hoàn toàn có thể làm tốt hơn thế nếu tăng thêm vài giờ tự học tập trung.",
      "Một khởi đầu đáng khích lệ! Cố gắng thêm một chút mỗi ngày để biến điểm trung bình thành điểm khá nhé.",
      "Bạn đang đi đúng hướng rồi đó. Dành thêm chút thời gian hệ thống lại kiến thức trọng tâm là điểm sẽ bật lên ngay!",
      "Nỗ lực của bạn đã bắt đầu có kết quả. Thêm một chút bền bỉ nữa thôi là vượt mốc khá rất nhẹ nhàng.",
      "Ổn định rồi, nhưng đừng dừng lại ở đây nhé — thêm vài giờ ôn tập chất lượng sẽ mang lại bất ngờ lớn!",
      "Bạn đã nắm được phần cơ bản. Cố thêm chút thời gian tự học để tự tin hướng tới mục tiêu cao hơn nào!",
    ],
    good: [
      "Rất đáng khen! Sự chăm chỉ của bạn đang mang lại mức điểm khá tích cực — chỉ cách mốc giỏi một bước nữa thôi.",
      "Bạn học khá đều tay đó! Duy trì nhịp độ này và đào sâu thêm chút nữa là điểm giỏi nằm gọn trong tầm tay.",
      "Thành quả xứng đáng với thời gian bạn bỏ ra! Cố gắng thêm một xíu nữa để bứt phá lên nhóm điểm cao nhé.",
      "Tuyệt vời, mức điểm rất sáng! Bạn đang có thói quen tự học tốt, tiếp tục phát huy nha.",
      "Sự kiên trì của bạn thật đáng nể — chỉ cần tinh chỉnh thêm những phần hay mất điểm là đạt mức giỏi ngay!",
      "Bạn đang làm rất tốt rồi! Giữ vững tinh thần học tập này để tự tin chinh phục kỳ thi nhé.",
      "Một kết quả rất tích cực từ tinh thần tự học nghiêm túc. Chúc bạn giữ vững phong độ và còn tiến xa hơn nữa!",
    ],
    high: [
      "Bạn thật sự rất chăm chỉ! Nỗ lực tự học nghiêm túc của bạn hoàn toàn xứng đáng với mức điểm ấn tượng này.",
      "Quá xuất sắc luôn! Tinh thần kỷ luật và thời gian bạn đầu tư cho việc học thật đáng ngưỡng mộ.",
      "Đỉnh cao! Với độ chăm chỉ này, bạn hoàn toàn có thể tự tin bước vào phòng thi với tâm thế thoải mái nhất.",
      "Thật tuyệt vời! Mọi giờ tự học miệt mài của bạn đều đang được đền đáp xứng đáng — nhớ nghỉ ngơi hợp lý nữa nhé!",
      "Bạn đúng chuẩn chăm học luôn rồi! Giữ vững phong độ tuyệt vời này và nhớ ngủ đủ giấc trước ngày thi nha.",
      "Ngưỡng mộ sự bền bỉ của bạn thật sự! Cố gắng không biết mệt mỏi chắc chắn sẽ mang về kết quả rực rỡ.",
      "Xuất sắc lắm! Bạn đã chứng minh rằng sự chăm chỉ luôn tạo nên khác biệt — chúc bạn đạt điểm thật cao trong kỳ thi!",
    ],
  };

  const lastMessageIndex = {};

  function pickEmpathyMessage(score) {
    let tier = "low";
    if (score >= 8.0) tier = "high";
    else if (score >= 6.5) tier = "good";
    else if (score >= 5.0) tier = "mid";

    const list = EMPATHY_TIERS[tier];
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === lastMessageIndex[tier]) {
      idx = (idx + 1) % list.length;
    }
    lastMessageIndex[tier] = idx;
    return { tier, text: list[idx] };
  }

  const actualSection = document.getElementById("actual-section");
  const actualForm = document.getElementById("actual-form");
  const actualHoursInput = document.getElementById("actual-hours");
  const actualScoreInput = document.getElementById("actual-score");
  const actualSubmitBtn = document.getElementById("actual-submit-btn");
  const actualFeedbackEl = document.getElementById("actual-feedback");
  const canvas = document.getElementById("regression-chart");

  const chartState = {
    line: { x0: 0, y0: 3.7007, x1: 30, y1: 9.6379 },
    basePoints: [],
    predictedPoint: null,
    submittedPoint: null,
  };

  function showAlert(el, message, type) {
    el.textContent = message;
    el.className = `alert ${type}`;
  }

  function hideAlert(el) {
    el.textContent = "";
    el.className = "alert hidden";
  }

  async function loadChartLine() {
    try {
      const res = await fetch("/api/model", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.line && typeof data.line.y0 === "number" && typeof data.line.y1 === "number") {
        chartState.line = data.line;
        drawChart();
      }
    } catch {
      // Keep default line
    }
  }

  async function loadBaseDataset() {
    try {
      const res = await fetch("/base-data.txt");
      if (!res.ok) return;
      const text = await res.text();
      const pts = [];
      for (const line of text.split(/\r?\n/)) {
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
      chartState.basePoints = pts;
      drawChart();
    } catch {
      // Chart still renders regression line
    }
  }

  function drawChart() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(250, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = { top: 22, right: 24, bottom: 44, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    let maxX = 30;
    for (const p of chartState.basePoints) {
      if (p.x > maxX) maxX = Math.ceil(p.x / 5) * 5;
    }
    if (chartState.predictedPoint && chartState.predictedPoint.x > maxX) {
      maxX = Math.ceil((chartState.predictedPoint.x + 2) / 5) * 5;
    }
    if (chartState.submittedPoint && chartState.submittedPoint.x > maxX) {
      maxX = Math.ceil((chartState.submittedPoint.x + 2) / 5) * 5;
    }
    const maxY = 10.5;

    const toPxX = (x) => pad.left + (Math.max(0, x) / maxX) * plotW;
    const toPxY = (y) => pad.top + plotH - (Math.max(0, Math.min(maxY, y)) / maxY) * plotH;

    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, width, height);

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

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, height - pad.bottom);
    ctx.lineTo(width - pad.right, height - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Số giờ tự học (x)", pad.left + plotW / 2, height - 12);

    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Điểm số (y)", 0, 0);
    ctx.restore();

    ctx.fillStyle = "rgba(37, 99, 235, 0.28)";
    for (const pt of chartState.basePoints) {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const { x0, y0, x1, y1 } = chartState.line;
    const slope = (y1 - y0) / (x1 - x0 || 1);
    const yAtMaxX = y0 + slope * maxX;

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(toPxX(0), toPxY(y0));
    ctx.lineTo(toPxX(maxX), toPxY(yAtMaxX));
    ctx.stroke();
    ctx.restore();

    if (chartState.submittedPoint) {
      const px = toPxX(chartState.submittedPoint.x);
      const py = toPxY(chartState.submittedPoint.y);
      ctx.fillStyle = "#0d9488";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (chartState.predictedPoint) {
      const px = toPxX(chartState.predictedPoint.x);
      const py = toPxY(chartState.predictedPoint.y);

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

      const label = `(${chartState.predictedPoint.x}h, ${chartState.predictedPoint.y.toFixed(2)}đ)`;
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

  async function runPrediction(hoursRaw) {
    hideAlert(predictErrorEl);
    const x = Number(String(hoursRaw).trim().replace(",", "."));
    if (!Number.isFinite(x) || x < 0 || x > 168) {
      predictResultEl.classList.add("hidden");
      showAlert(
        predictErrorEl,
        "Vui lòng nhập số giờ tự học hợp lệ từ 0 đến 168.",
        "error"
      );
      return;
    }

    predictBtn.disabled = true;
    predictBtn.textContent = "Đang dự đoán...";

    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours: x }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.predicted_score !== "number") {
        showAlert(
          predictErrorEl,
          data.error || "Không thể dự đoán lúc này. Vui lòng thử lại.",
          "error"
        );
        return;
      }

      const score = data.predicted_score;
      resultHoursTag.textContent = `Điểm AI dự đoán với ${data.hours} giờ tự học`;
      resultScoreVal.textContent = score.toFixed(2);
      scoreBarFill.style.width = `${Math.max(0, Math.min(100, (score / 10) * 100))}%`;

      const empathy = pickEmpathyMessage(score);
      empathyMessageEl.textContent = empathy.text;
      empathyMessageEl.className = `empathy-message tier-${empathy.tier}`;

      chartState.predictedPoint = { x: data.hours, y: score };
      drawChart();

      predictResultEl.classList.remove("hidden");

      // Reveal actual score contribution section ONLY after prediction
      actualHoursInput.value = String(data.hours);
      actualSection.classList.remove("hidden");
      hideAlert(actualFeedbackEl);
    } catch {
      showAlert(
        predictErrorEl,
        "Lỗi kết nối mạng. Vui lòng thử lại.",
        "error"
      );
    } finally {
      predictBtn.disabled = false;
      predictBtn.innerHTML = `
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
        Dự đoán điểm số
      `;
    }
  }

  predictForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runPrediction(predictHoursInput.value);
  });

  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-hours");
      predictHoursInput.value = val;
      runPrediction(val);
    });
  });

  actualForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(actualFeedbackEl);

    const hours = Number(String(actualHoursInput.value).trim().replace(",", "."));
    const actualScore = Number(
      String(actualScoreInput.value).trim().replace(",", ".")
    );

    if (!Number.isFinite(hours) || hours < 0 || hours > 168) {
      showAlert(
        actualFeedbackEl,
        "Số giờ tự học phải từ 0 đến 168.",
        "error"
      );
      return;
    }

    if (!Number.isFinite(actualScore) || actualScore < 0 || actualScore > 10) {
      showAlert(
        actualFeedbackEl,
        "Điểm thực tế phải từ 0 đến 10.",
        "error"
      );
      return;
    }

    actualSubmitBtn.disabled = true;
    actualSubmitBtn.textContent = "Đang gửi...";

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours, actual_score: actualScore }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAlert(
          actualFeedbackEl,
          data.error || "Không thể gửi dữ liệu lúc này.",
          "error"
        );
        return;
      }

      chartState.submittedPoint = { x: hours, y: actualScore };
      drawChart();

      showAlert(
        actualFeedbackEl,
        `Cảm ơn bạn đã đóng góp (${hours} giờ — ${actualScore.toFixed(2)} điểm)!`,
        "success"
      );
      actualScoreInput.value = "";
    } catch {
      showAlert(
        actualFeedbackEl,
        "Lỗi kết nối mạng. Vui lòng thử lại.",
        "error"
      );
    } finally {
      actualSubmitBtn.disabled = false;
      actualSubmitBtn.textContent = "Gửi điểm thực tế";
    }
  });

  // Floating Contact Widget
  const contactFab = document.getElementById("contact-fab");
  const contactPopover = document.getElementById("contact-popover");
  const contactClose = document.getElementById("contact-close");
  const contactWidget = document.getElementById("contact-widget");

  function setContactOpen(open) {
    contactPopover.classList.toggle("hidden", !open);
    contactFab.setAttribute("aria-expanded", String(open));
  }

  contactFab.addEventListener("click", () => {
    setContactOpen(contactPopover.classList.contains("hidden"));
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

  window.addEventListener("resize", drawChart);

  drawChart();
  loadChartLine();
  loadBaseDataset();
})();
