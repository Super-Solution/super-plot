# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 SUPER SOLUTION LABS INC
"""Super Plot for Python: validate chart specs, describe them in words, and the shared statistics.

This is the language-neutral half of Super Plot. Drawing stays in the TypeScript packages; a Python service
validates what an agent wrote, repairs it from the issue list, and writes the chart's alt text.
Behaviour is pinned to the reference implementation by `conformance/plot.v1.json`.
"""
from __future__ import annotations

from .charts_more import cloud_layout
from .geo import GEO_LIMITS, GEO_PRESETS, Geography, GeographyError, get_geography, list_geographies, match_region, normalize_region, register_geography, unregister_geography
from .isotime import MAX_TIME, MIN_TIME, time_bucket
from .ref import CARD_REF_LIMITS, CARD_REF_SCHEME, format_card_ref, parse_card_ref
from .resolve import REF_PARAMS, date_period, resolve_ref
from .numeric import (
    bin_counts, bin_edges, box_stats, chord_layout, density_peaks, jitter_unit, kde, linear_ticks, loess, log_ticks, network_layout, nice_domain, nice_log_domain, quantile,
    silverman, transform_bin_edges, waffle_cells,
)
from .text import format_duration, format_percent, format_value
from .transform import AGGREGATE_OPS, TIME_UNITS, TRANSFORM_LIMIT, TRANSFORM_OPS, WINDOW_OPS, apply_transform
from .validate import LIMITS, PlotSpecError, Validation, chart_types, describe_plot, fields_of, is_safe_color, require_valid, validate_plot

__all__ = [
    "AGGREGATE_OPS", "CARD_REF_LIMITS", "CARD_REF_SCHEME", "REF_PARAMS", "date_period", "format_card_ref", "parse_card_ref", "resolve_ref", "GEO_LIMITS", "GEO_PRESETS", "Geography", "GeographyError", "LIMITS", "MAX_TIME", "MIN_TIME", "PlotSpecError", "TIME_UNITS",
    "TRANSFORM_LIMIT", "TRANSFORM_OPS", "Validation", "WINDOW_OPS", "apply_transform", "bin_counts", "bin_edges", "box_stats",
    "chart_types", "chord_layout", "cloud_layout", "network_layout", "density_peaks", "describe_plot", "fields_of", "format_duration", "format_percent", "format_value", "get_geography", "is_safe_color",
    "jitter_unit", "kde", "linear_ticks", "list_geographies", "loess", "log_ticks", "match_region", "nice_domain", "nice_log_domain",
    "normalize_region", "quantile", "register_geography", "require_valid", "silverman", "time_bucket", "transform_bin_edges",
    "unregister_geography", "validate_plot", "waffle_cells",
]
__version__ = "0.8.0"
