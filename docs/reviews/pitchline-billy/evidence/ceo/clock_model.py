"""Independent executable model for MP-002 piecewise transport-time mapping.

This is a reference model only. It does not import or modify beLive source code.
"""
from __future__ import annotations

from dataclasses import dataclass
from math import floor
from typing import Optional


@dataclass
class ClockSegment:
    context_id: str
    segment_id: str
    ctx_start_s: float
    transport_start_s: float
    effective_rate: float
    ctx_end_s: Optional[float] = None
    loop_start_s: Optional[float] = None
    loop_end_s: Optional[float] = None

    def contains(self, context_id: str, ctx_time_s: float) -> bool:
        if context_id != self.context_id or ctx_time_s < self.ctx_start_s:
            return False
        return self.ctx_end_s is None or ctx_time_s < self.ctx_end_s


@dataclass(frozen=True)
class Projection:
    context_id: str
    segment_id: str
    source_ctx_s: float
    raw_transport_s: float
    track_position_s: float
    loop_iteration: int


class PiecewiseTransportMap:
    """Maps capture-time AudioContext timestamps through retained effective segments."""

    def __init__(self) -> None:
        self._segments: list[ClockSegment] = []

    @property
    def segments(self) -> tuple[ClockSegment, ...]:
        return tuple(self._segments)

    def add_segment(self, segment: ClockSegment) -> None:
        if segment.effective_rate < 0:
            raise ValueError("effective_rate must be >= 0")
        if segment.loop_start_s is not None or segment.loop_end_s is not None:
            if segment.loop_start_s is None or segment.loop_end_s is None:
                raise ValueError("loop start and end must be supplied together")
            if segment.loop_end_s <= segment.loop_start_s:
                raise ValueError("loop_end_s must be greater than loop_start_s")

        if self._segments:
            previous = self._segments[-1]
            if segment.context_id == previous.context_id:
                if segment.ctx_start_s <= previous.ctx_start_s:
                    raise ValueError("segment starts must be strictly increasing")
                if previous.ctx_end_s is not None:
                    raise ValueError("previous segment is already closed")
                previous.ctx_end_s = segment.ctx_start_s
        self._segments.append(segment)

    def project(self, context_id: str, source_ctx_s: float) -> Projection:
        # Search newest-to-oldest so a timestamp exactly on a boundary selects
        # the new half-open interval [start, end).
        for segment in reversed(self._segments):
            if segment.contains(context_id, source_ctx_s):
                raw = segment.transport_start_s + (
                    source_ctx_s - segment.ctx_start_s
                ) * segment.effective_rate
                position = raw
                iteration = 0
                if segment.loop_start_s is not None and segment.loop_end_s is not None:
                    lo, hi = segment.loop_start_s, segment.loop_end_s
                    span = hi - lo
                    if raw >= hi:
                        iteration = max(0, floor((raw - lo) / span))
                        position = lo + ((raw - lo) % span)
                return Projection(
                    context_id=context_id,
                    segment_id=segment.segment_id,
                    source_ctx_s=source_ctx_s,
                    raw_transport_s=raw,
                    track_position_s=position,
                    loop_iteration=iteration,
                )
        raise LookupError(
            f"No retained mapping segment for context={context_id!r}, t={source_ctx_s:.6f}"
        )


def legacy_unit_slope(anchor_transport_s: float, anchor_ctx_s: float,
                      source_ctx_s: float, latency_transport_s: float = 0.0) -> float:
    """The slope-1 ClockMap formula described in the MP-002 source audit."""
    return anchor_transport_s + (source_ctx_s - anchor_ctx_s) - latency_transport_s


def delayed_rate_change_error(old_rate: float, new_rate: float, delay_s: float) -> float:
    """Audio position minus immediately-updated clock position during delayed apply."""
    return (old_rate - new_rate) * delay_s
