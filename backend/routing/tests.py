from datetime import datetime, timezone
from django.test import SimpleTestCase
from .risk_engine import evaluate_checkpoint_risk, score_and_rank_routes
from .services import sample_route_checkpoints


class RiskEngineAndRoutingTests(SimpleTestCase):
    def test_base_weather_thresholds(self):
        self.assertEqual(evaluate_checkpoint_risk(20, 0.05, 0.2, 20000)["risk_label"], "Low")
        self.assertEqual(evaluate_checkpoint_risk(28, 0.0, 0.0, 20000)["risk_label"], "Moderate")
        self.assertEqual(evaluate_checkpoint_risk(10, 0.30, 0.0, 20000)["risk_label"], "High")
        self.assertEqual(evaluate_checkpoint_risk(10, 0.0, 2.5, 20000)["risk_label"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(55, 0.0, 0.0, 10000)["risk_label"], "No Travel")

    def test_wind_load_overrides(self):
        res_light = evaluate_checkpoint_risk(46, 0.0, 0.0, 30000)
        self.assertEqual(res_light["risk_label"], "Severe")

        res_heavy = evaluate_checkpoint_risk(46, 0.0, 0.0, 30001)
        self.assertEqual(res_heavy["risk_label"], "No Travel")
        self.assertIsNotNone(res_heavy["override_reason"])

        res_mid = evaluate_checkpoint_risk(38, 0.0, 0.0, 40000)
        self.assertEqual(res_mid["risk_label"], "High")

        res_very_heavy = evaluate_checkpoint_risk(38, 0.0, 0.0, 40001)
        self.assertEqual(res_very_heavy["risk_label"], "Severe")

    def test_route_ranking_hierarchy(self):
        routes = [
            {
                "id": "r-fast-severe",
                "distance_miles": 100,
                "duration_seconds": 4000,
                "checkpoints": [{"segment_miles": 100, "risk_score": 4}],
            },
            {
                "id": "r-high",
                "distance_miles": 120,
                "duration_seconds": 6000,
                "checkpoints": [{"segment_miles": 120, "risk_score": 3}],
            },
            {
                "id": "r-low-slower",
                "distance_miles": 140,
                "duration_seconds": 7500,
                "checkpoints": [{"segment_miles": 140, "risk_score": 1}],
            },
        ]
        ranked = score_and_rank_routes(routes)
        self.assertEqual([r["id"] for r in ranked], ["r-low-slower", "r-high", "r-fast-severe"])
        self.assertTrue(ranked[0]["is_recommended"])

    def test_checkpoint_sampling_preserves_total_miles(self):
        coords = [[-90.0, 40.0], [-90.0, 41.0]]
        dep = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)
        cps = sample_route_checkpoints(coords, 3600, dep, interval_miles=25)
        self.assertGreaterEqual(len(cps), 3)
        summed = sum(cp["segment_miles"] for cp in cps)
        self.assertAlmostEqual(summed, cps[-1]["mile_marker"], places=1)
