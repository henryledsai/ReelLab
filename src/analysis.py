import numpy as np, duckdb, pandas as pd
from scipy.stats import norm, chisquare
import math


def size(p, mde, two=True):
    q = p + mde if two else p
    mid = (p + q) / 2
    return math.ceil(
        (
            (
                norm.ppf(0.975 if two else 0.95) * np.sqrt(2 * mid * (1 - mid))
                + norm.ppf(0.8) * np.sqrt(p * (1 - p) + q * (1 - q))
            )
            / mde
        )
        ** 2
    )


def generate(seed, lift, harm, share):
    r = np.random.default_rng(seed)
    n = 42000
    lang = r.choice(["vi", "en", "th", "es"], n, p=[0.4, 0.3, 0.2, 0.1])
    b = np.zeros(n, int)
    for l in np.unique(lang):
        ix = np.where(lang == l)[0]
        b[r.permutation(ix)[: round(len(ix) * share)]] = 1
    start = r.uniform(0, 176, n)
    df = pd.DataFrame(
        dict(
            uid=np.arange(n),
            page=r.integers(1, 33, n),
            lang=lang,
            arm=b,
            hr=start,
            duration=r.integers(9, 41, n),
            watched=(r.random(n) < 0.30 + lift * b).astype(int),
            hide_at=np.where(
                r.random(n) < 0.01 + harm * b, start + r.uniform(0, 24, n), np.nan
            ),
        )
    )
    rep = df.iloc[:9000].copy()
    rep.hr += 4
    rep.watched = 1
    return pd.concat([df, rep, df.iloc[:300]])


SQL = """with exposures as (select distinct * from logs where duration>=10),
firsts as (select * from exposures qualify row_number() over(partition by uid order by hr)=1)
select arm,count(*) n,sum(watched) AS view_count,count(*) filter(where hide_at>=hr and hide_at<hr+24) hides
from firsts where hr+24<=192 group by arm order by arm"""


def aggregate(logs):
    return np.array(duckdb.sql(SQL).fetchall(), int)


def estimate(n, s):
    p = s / n
    d = p[1] - p[0]
    se = np.sqrt(sum(p * (1 - p) / n))
    pool = s.sum() / n.sum()
    z = d / np.sqrt(max(pool * (1 - pool) * sum(1 / n), 1e-20))
    return dict(
        a=p[0],
        b=p[1],
        lift=d,
        relative=d / p[0] if p[0] else None,
        lo=d - 1.96 * se,
        hi=d + 1.96 * se,
        upper=d + 1.645 * se,
        p=2 * norm.sf(abs(z)),
    )


def analyze(t):
    n = t[:, 1]
    srm = chisquare(n).pvalue
    v, h = [estimate(n, t[:, i]) for i in [2, 3]]
    status = (
        "invalid"
        if srm < 0.01
        else (
            "risk"
            if h["lift"] >= 0.003
            else "ship" if v["lo"] > 0 and h["upper"] < 0.003 else "hold"
        )
    )
    return dict(n=n.tolist(), views=v, hide=h, srm=srm, status=status)


def run():
    required = max(size(0.30, 0.015), size(0.01, 0.003, False))
    scenarios = {}
    for i, (name, params) in enumerate(
        dict(
            AA=(0, 0, 0.5),
            lift=(0.018, 0, 0.5),
            harm=(0.027, 0.008, 0.5),
            srm=(0.02, 0, 0.6),
        ).items()
    ):
        t = aggregate(generate(42 + i, *params))
        scenarios[name] = analyze(t)
        if name == "AA":
            assert t[:, 1].min() >= required
    r = np.random.default_rng(42)
    s = r.binomial(1600, 0.3, (2000, 10, 2)).cumsum(1)
    n = np.arange(1, 11) * 1600
    p = s.mean(2) / n
    sig = abs(s[:, :, 1] - s[:, :, 0]) > norm.ppf(0.975) * np.sqrt(2 * n * p * (1 - p))
    rates = np.maximum.accumulate(sig, axis=1).mean(0)
    return dict(
        primary_n=size(0.30, 0.015),
        guard_n=size(0.01, 0.003, False),
        runs=2000,
        fixed=sig[:, -1].mean(),
        peeking=rates.tolist(),
        mc_se=np.sqrt(rates * (1 - rates) / 2000).tolist(),
        scenarios=scenarios,
    ), dict(power=[[v / 10, size(0.30, v / 1000)] for v in range(5, 31)])
