let scenario = "lift",
  mde = 15;
function tabs() {
  return [t("Quyết định", "Decision"), t("Cỡ mẫu", "Sample size")];
}
function view() {
  const s = M.scenarios[scenario],
    v = s.views,
    h = s.hide;
  const scenarios = [
    ["AA", "A/A"],
    ["lift", t("Tăng nhẹ", "Small lift")],
    ["harm", t("Tăng kèm tác hại", "Adverse effect")],
    ["srm", t("Lệch phân nhóm", "Imbalance")],
  ];
  let head = headingBlock(
    t("Thí nghiệm mô phỏng · 32 trang", "Simulation · 32 pages"),
    page
      ? t("Lập kế hoạch thử nghiệm", "Plan an experiment")
      : t("Thử nghiệm mở đầu video", "Video opening experiment"),
    t(
      "Dữ liệu giả lập. Không sử dụng dữ liệu Facebook.",
      "Synthetic data. No Facebook records.",
    ),
    page
      ? ""
      : select("Scenario", scenarios, scenario, "scenario=this.value;draw()"),
  );
  if (page)
    return (
      head +
      pair(
        box(
          t(
            "Xác suất dương tính giả tích lũy (%)",
            "Cumulative false positive rate (%)",
          ),
          plot(
            M.peeking.map((_, i) => i + 1),
            [
              [
                t("Xem nhiều lần", "Repeated looks"),
                c,
                M.peeking.map((x) => 100 * x),
              ],
              [
                t("Một lần cuối", "Fixed horizon"),
                o,
                M.peeking.map(() => 100 * M.fixed),
              ],
            ],
            { area: M.peeking.map((x) => x * 100) },
          ) +
            note(
              "2,000 A/A · " +
                pct(M.fixed) +
                " → " +
                pct(M.peeking[9]) +
                " · MC SE ±" +
                pct(M.mc_se[9], 2),
            ),
        ),
        box(
          t("Thiết kế · mỗi nhóm", "Design · per arm"),
          "<p>Baseline 30% · α 5% · Power 80%</p><br><b>MDE · " +
            fmt(mde / 10, 1) +
            ' pp</b><input aria-label="MDE" type="range" min="5" max="30" value="' +
            mde +
            '" onchange="mde=+this.value;draw()">' +
            bar(
              t("Xem 10 giây", "10s views"),
              fmt(D.power[mde - 5][1]),
              D.power[mde - 5][1] / D.power[0][1],
            ) +
            bar(
              t("Ẩn video", "Hide rate"),
              fmt(M.guard_n),
              M.guard_n / D.power[0][1],
              o,
            ) +
            note(
              t("Tối thiểu mỗi nhóm", "Minimum per arm") +
                " · " +
                fmt(Math.max(M.guard_n, D.power[mde - 5][1])),
            ),
        ),
        "pair",
      )
    );
  let decision = {
    ship: t("Có thể thử B", "Proceed with B"),
    hold: t("Chờ thêm", "Hold"),
    risk: t("Cảnh báo", "Harm risk"),
    invalid: t("Dừng phân tích", "Stop analysis"),
  }[s.status];
  const X = (z) => 270 + z * 5200;
  let body = line(270, 14, 270, 142, "#686969", "4 4");
  for (let i = -2; i <= 4; i++) body += txt(X(i / 100), 165, i + " pp");
  [v, h].forEach((a, i) => {
    const y = 40 + i * 72,
      col = i ? o : c;
    body +=
      txt(
        2,
        y + 3,
        i ? t("Ẩn video", "Hide") : t("Xem 10s", "10s view"),
        "start",
      ) +
      `<path d="M${X(a.lo)} ${y}H${X(a.hi)}" stroke="${col}" stroke-linecap="round" stroke-width="6"/><circle cx="${X(a.lift)}" cy="${y}" r="7" fill="${col}" stroke="white" stroke-width="2"/>`;
  });
  return (
    head +
    tiles(
      [t("Kết luận", "Decision"), decision, "A/B · " + scenario],
      [
        t("Người xem", "Viewers"),
        fmt(s.n[0] + s.n[1]),
        "A " + fmt(s.n[0]) + " / B " + fmt(s.n[1]),
      ],
      [
        t("Chênh lệch", "Difference"),
        fmt(v.lift * 100, 2) + " pp",
        "p = " + v.p.toPrecision(3),
      ],
      ["SRM", s.srm < 0.01 ? "p < 0.01" : fmt(s.srm, 3), "χ² · 50/50"],
    ) +
    pair(
      box(
        t("Chênh lệch B − A", "Difference B − A"),
        "<p>" +
          t(
            "Khoảng tin cậy 95% · điểm phần trăm",
            "95% confidence intervals · percentage points",
          ) +
          "</p>" +
          svg(530, 180, body) +
          table(
            ["Metric", "A", "B", "B − A"],
            [v, h].map((m, i) => [
              i ? "Hide" : "10s",
              pct(m.a, 2),
              pct(m.b, 2),
              fmt(m.lift * 100, 2) + " pp",
            ]),
          ),
      ),
      box(
        t("Điều kiện chọn B", "Release criteria"),
        bar(
          t("Xem đủ 10 giây · A", "10s view · A"),
          pct(v.a, 2),
          v.a,
          "#acb5ba",
        ) +
          bar(t("Xem đủ 10 giây · B", "10s view · B"), pct(v.b, 2), v.b) +
          note(
            s.status === "invalid"
              ? t(
                  "Sai tỷ lệ phân nhóm. Không diễn giải lift.",
                  "Split imbalance. Do not interpret lift.",
                )
              : t(
                  "Cận dưới cho lượt xem phải dương. Cận trên một phía của tỷ lệ ẩn phải dưới 0,30 pp.",
                  "View lower bound must be positive. One-sided hide upper bound must stay below 0.30 pp.",
                ) +
                  "<br><b>" +
                  fmt(100 * v.lo, 2) +
                  " pp / " +
                  fmt(100 * h.upper, 2) +
                  " pp</b>",
          ),
      ),
    )
  );
}
