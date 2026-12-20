"""Regression tests for the JavaScript optimization engine used by Kelly Lab.

Pytest invokes Node directly so these assertions exercise the same engine.js
module loaded by the browser, rather than a separate Python reimplementation.
"""

import json
import subprocess
from pathlib import Path

import pytest


ENGINE = Path(__file__).resolve().parents[1] / "kelly-lab" / "engine.js"
NODE_CALL = r"""
const engine = require(process.argv[1]);
const request = JSON.parse(process.argv[2]);
const result = engine[request.method](...request.args);
process.stdout.write(JSON.stringify(result));
"""


def call_engine(method, *args):
    """Call one exported engine function and decode its JSON result."""
    completed = subprocess.run(
        ["node", "-e", NODE_CALL, str(ENGINE), json.dumps({"method": method, "args": args})],
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(completed.stdout)


def optimize(events, fixed=None):
    return call_engine("optimizePortfolio", events, fixed or [])


def test_single_binary_kelly_fraction_matches_closed_form():
    # p=.55 and decimal odds 2 imply net odds b=1 and f*=(2p-1)/1=.10.
    assert call_engine("singleKelly", 0.55, 2.0) == pytest.approx(0.10)


def test_single_event_with_no_positive_edge_recommends_zero():
    assert call_engine("singleKelly", 0.49, 2.0) == 0
    result = optimize([{"p": 0.49, "d": 2.0}])
    assert result["fractions"] == pytest.approx([0.0])
    assert result["value"] == pytest.approx(0.0)


def test_two_parallel_independent_events_return_one_symmetric_vector():
    result = optimize([{"p": 0.70, "d": 2.0}, {"p": 0.70, "d": 2.0}])
    f1, f2 = result["fractions"]

    assert f1 == pytest.approx(f2, abs=1e-6)
    assert f1 == pytest.approx(0.3448, abs=2e-4)
    assert f1 + f2 <= 1.0
    assert result["value"] > 0


def test_unprofitable_event_is_left_unstaked_in_joint_portfolio():
    result = optimize([{"p": 0.60, "d": 2.0}, {"p": 0.40, "d": 2.0}])

    assert result["fractions"][0] > 0
    assert result["fractions"][1] == pytest.approx(0.0, abs=1e-5)
    assert sum(result["fractions"]) <= 1.0


def test_staggered_stake_respects_existing_exposure_and_sizes_down():
    events = [{"p": 0.70, "d": 2.0}, {"p": 0.70, "d": 2.0}]
    result = optimize(events, [0.40, None])

    assert result["fractions"][0] == pytest.approx(0.40)
    assert 0 < result["fractions"][1] < 0.40
    assert sum(result["fractions"]) <= 1.0


def test_three_parallel_events_optimize_eight_states_symmetrically():
    events = [{"p": 0.60, "d": 2.0}] * 3
    result = optimize(events)
    fractions = result["fractions"]

    assert len(fractions) == 3
    assert max(fractions) - min(fractions) < 1e-5
    assert fractions[0] == pytest.approx(0.1842, abs=3e-4)
    assert sum(fractions) <= 1.0


def test_fixed_stakes_cannot_exceed_available_bankroll():
    with pytest.raises(subprocess.CalledProcessError):
        optimize([{"p": 0.7, "d": 2.0}, {"p": 0.7, "d": 2.0}], [0.6, 0.5])


def test_engine_rejects_probability_outside_unit_interval():
    with pytest.raises(subprocess.CalledProcessError):
        optimize([{"p": 1.01, "d": 2.0}])
