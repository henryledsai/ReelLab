# ReelLab

**Project owner · [Henry Le](https://github.com/henryledsai)**

Experiment design · SQL · Monte Carlo
[Open the dashboard](https://henryledsai.github.io/ReelLab/) · [Metrics](reports/metrics.json) · [Analysis](python/analysis.py) · [Mobile view](reports/390.png)

When should a team reject a video opening that increases watch time? This is a synthetic experiment.

Phòng thử nghiệm A/B với dữ liệu mô phỏng. So sánh hai cách mở đầu video, theo dõi tỷ lệ ẩn và kiểm tra nguy cơ kết luận sớm.

[![ReelLab dashboard](docs/cover.png)](https://henryledsai.github.io/ReelLab/)

## Research notebook

[Explore the executed notebook](notebooks/study.ipynb) · [SQL](sql/) · [Dashboard source](frontend/)

![Evaluation and error analysis](reports/figures/evaluation.png)

Open the notebook on GitHub to inspect the outputs. To reproduce it locally, use the Python environment below, install `pip install -r notebooks/requirements.txt`, then run `jupyter lab notebooks/study.ipynb` from the repository root.

The Python modules live in `python/`. The pipeline assembles the HTML in `docs/` from the editable frontend and analysis results. Only the generated HTML is excluded from language counts.

## Findings

In the simulated harm scenario, the ten-second view rate improved by 2.22 percentage points while hides increased by 0.87 points. That exceeds the 0.30-point guardrail. Hold this variant even with positive watch lift.

Checking ten times instead of once increased the simulated false-positive rate from 5.7% to 18.3%. The imbalanced scenario blocks a decision. The small positive simulation passes both checks.

## How it works

~~~mermaid
flowchart LR
  Simulation --> Logs --> Deduplication --> Eligibility
  Eligibility --> Balance --> Lift --> Guardrail --> Decision
~~~

[Analysis protocol](protocol.md) defines assignment and thresholds. Randomization is by viewer within language. SQL collapses duplicate events, retains the first eligible impression, and requires a complete 24-hour outcome window. Primary lift is B minus A in percentage points. A two-sided test uses pooled variance, intervals use unpooled variance. A one-sided 95% upper bound protects the hide-rate margin. A sample-ratio mismatch blocks inference.

Sample planning is independent of the observed scenarios. A separate A/A simulation uses ten cumulative looks at 1,600 new observations per arm per look, across 2,000 independent trials. Rates and Monte Carlo standard errors are saved in metrics.json.

## Run locally

Open `docs/index.html` in a browser for the interactive snapshot. The EN/VI switch changes the interface language. The public site runs locally in the browser without a server or analytics.

To reproduce the study, use Python 3.12 in a clean environment, from the repository root.

~~~sh
python -m venv .venv
# Linux or macOS
source .venv/bin/activate
# On Windows PowerShell, use .venv\Scripts\Activate.ps1 instead
python pipeline.py setup
python pipeline.py all
python pipeline.py demo
~~~

Open http://127.0.0.1:8044 and stop with Ctrl+C. The all command verifies source checksums, runs the analysis, writes reports and the standalone page, then runs pytest. For separate steps, use `python pipeline.py data`, `python pipeline.py build` or `python pipeline.py test`. Timing varies with hardware. The checked-in snapshot was built on a Linux CPU.

Seeds 42–45 generate the four scenarios. The dashboard lets you inspect fixed outcomes and separately vary the minimum detectable effect. No account or API is required.

For optional browser tests, install Node.js 20+, run `npm install --no-save playwright`, `npx playwright install chromium` and `node tests/ui.cjs`. The test serves docs on a loopback port and refreshes the screenshots. GitHub Pages serves the docs folder on main. The lightweight CI template is in [ci/check.yml](ci/check.yml).

## Sources and scope

All events are generated locally. No Meta or Facebook records. Real deployment would require reliable assignment IDs, exposure timestamps, eligibility, a hide-event log and a prespecified analysis horizon. No real campaign performance is claimed.

Versions, input hashes and sources are in [requirements.txt](requirements.txt) and [project.json](project.json). Typography uses [Manrope](frontend/manrope.txt).
