from python.analysis import *


def test_assignment():
    d = generate(42, 0, 0, 0.5)
    assert d.groupby("uid").arm.nunique().max() == 1


def test_dedup():
    d = generate(42, 0, 0, 0.5)
    assert (aggregate(d) == aggregate(pd.concat([d, d]))).all()
    assert (
        aggregate(d)[:, 1].sum() == d[(d.duration >= 10) & (d.hr <= 168)].uid.nunique()
    )


def test_units():
    r = estimate(np.array([10000, 10000]), np.array([3000, 3150]))
    assert abs(r["lift"] * 100 - 1.5) < 1e-7 and r["lo"] < r["lift"] < r["hi"]


def test_gates():
    m, _ = run()
    assert [v["status"] for v in m["scenarios"].values()] == [
        "hold",
        "ship",
        "risk",
        "invalid",
    ]


def test_power():
    assert size(0.3, 0.01) > size(0.3, 0.015)
