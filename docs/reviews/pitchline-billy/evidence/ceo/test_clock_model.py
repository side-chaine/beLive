import unittest

from clock_model import (
    ClockSegment,
    PiecewiseTransportMap,
    delayed_rate_change_error,
    legacy_unit_slope,
)


class PiecewiseTransportMapTests(unittest.TestCase):
    def setUp(self):
        self.map = PiecewiseTransportMap()

    def test_rate_segment_projects_using_effective_rate(self):
        for rate in (0.5, 0.8, 1.0, 1.25):
            with self.subTest(rate=rate):
                m = PiecewiseTransportMap()
                m.add_segment(ClockSegment("ctx-A", "s0", 100.0, 20.0, rate))
                p = m.project("ctx-A", 160.0)
                self.assertAlmostEqual(p.raw_transport_s, 20.0 + 60.0 * rate)

    def test_rate_change_closes_old_interval_and_starts_new_one(self):
        self.map.add_segment(ClockSegment("ctx-A", "rate-1x", 0.0, 0.0, 1.0))
        self.map.add_segment(ClockSegment("ctx-A", "rate-0_5x", 10.0, 10.0, 0.5))
        before = self.map.project("ctx-A", 9.999)
        after = self.map.project("ctx-A", 10.001)
        self.assertEqual(before.segment_id, "rate-1x")
        self.assertEqual(after.segment_id, "rate-0_5x")
        self.assertAlmostEqual(before.track_position_s, 9.999)
        self.assertAlmostEqual(after.track_position_s, 10.0005)

    def test_paused_segment_has_zero_slope(self):
        self.map.add_segment(ClockSegment("ctx-A", "playing", 0.0, 12.0, 1.0))
        self.map.add_segment(ClockSegment("ctx-A", "paused", 5.0, 17.0, 0.0))
        a = self.map.project("ctx-A", 6.0)
        b = self.map.project("ctx-A", 500.0)
        self.assertAlmostEqual(a.track_position_s, 17.0)
        self.assertAlmostEqual(b.track_position_s, 17.0)

    def test_loop_wrap_retains_cycle_identity(self):
        self.map.add_segment(ClockSegment(
            "ctx-A", "loop-session", 0.0, 15.0, 1.0,
            loop_start_s=10.0, loop_end_s=20.0,
        ))
        p = self.map.project("ctx-A", 12.0)
        self.assertAlmostEqual(p.raw_transport_s, 27.0)
        self.assertAlmostEqual(p.track_position_s, 17.0)
        self.assertEqual(p.loop_iteration, 1)

    def test_delayed_pre_seek_message_resolves_to_historical_segment(self):
        self.map.add_segment(ClockSegment("ctx-A", "before-seek", 0.0, 0.0, 1.0))
        self.map.add_segment(ClockSegment("ctx-A", "after-seek", 9.0, 40.0, 1.0))
        # Message is received at ctx=10 but was captured at ctx=8.99.
        # Projection uses the capture timestamp, never receipt time/current generation.
        p = self.map.project("ctx-A", 8.99)
        self.assertEqual(p.segment_id, "before-seek")
        self.assertAlmostEqual(p.track_position_s, 8.99)

    def test_audio_context_replacement_is_a_distinct_clock_domain(self):
        self.map.add_segment(ClockSegment("ctx-A", "A0", 0.0, 0.0, 1.0))
        self.map.add_segment(ClockSegment("ctx-B", "B0", 0.0, 50.0, 1.0))
        self.assertAlmostEqual(self.map.project("ctx-A", 1.0).track_position_s, 1.0)
        self.assertAlmostEqual(self.map.project("ctx-B", 1.0).track_position_s, 51.0)
        with self.assertRaises(LookupError):
            self.map.project("ctx-C", 1.0)

    def test_unit_slope_formula_error_at_0_8x_after_120_seconds(self):
        mapped = legacy_unit_slope(0.0, 0.0, 120.0)
        actual = 120.0 * 0.8
        self.assertAlmostEqual(mapped - actual, 24.0)

    def test_unit_slope_formula_error_at_1_25x_after_120_seconds(self):
        mapped = legacy_unit_slope(0.0, 0.0, 120.0)
        actual = 120.0 * 1.25
        self.assertAlmostEqual(mapped - actual, -30.0)

    def test_rate_apply_delay_creates_persistent_phase_offset(self):
        # 1.0x audio continues for 50ms while the master clock already uses 0.8x.
        self.assertAlmostEqual(delayed_rate_change_error(1.0, 0.8, 0.050), 0.010)

    def test_looped_position_alone_is_not_unique(self):
        self.map.add_segment(ClockSegment(
            "ctx-A", "loop-session", 0.0, 15.0, 1.0,
            loop_start_s=10.0, loop_end_s=20.0,
        ))
        first = self.map.project("ctx-A", 2.0)
        later = self.map.project("ctx-A", 12.0)
        self.assertAlmostEqual(first.track_position_s, 17.0)
        self.assertAlmostEqual(later.track_position_s, 17.0)
        self.assertNotEqual(first.loop_iteration, later.loop_iteration)


if __name__ == "__main__":
    unittest.main(verbosity=2)
