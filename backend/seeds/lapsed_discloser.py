"""A discloser that disclosed publicly in 2025 but not in 2026 (City of Leicester on pre).

It has a 2025 row and no 2026 row, which is how "no response in 2026" looks
in the data today (the 2026 load has no non-discloser rows). Opening this org
without a year should show its 2025 data with the "did not disclose in 2026"
banner.
"""

from decimal import Decimal

from app.models.location_details import DimCentral, FactHazards, PeerSolutions
from geoalchemy2 import WKTElement

ORG_ID = 54529
ORG_NAME = "City of Leicester"
YEAR = 2025

# The bounding box of the real boundary.
_GEOMETRY = "POLYGON((-1.22 52.58,-1.05 52.58,-1.05 52.69,-1.22 52.69,-1.22 52.58))"
_CENTROID = "POINT(-1.13 52.64)"

# (rank, hazard, probability, magnitude, summary), from this org's 2025 rows on pre.
_HAZARDS = [
    (
        1,
        "Urban flooding",
        "Medium High",
        "High",
        "Leicester faces a high and increasing risk of urban flash flooding by 2050.",
    ),
    (
        2,
        "River flooding",
        "Medium High",
        "Medium Low",
        "Leicester faces a medium-high risk of river flooding.",
    ),
    (
        3,
        "Extreme heat",
        "Medium Low",
        "Medium Low",
        "Leicester faces a growing risk from extreme heat.",
    ),
]

# (action_index, rank, category, solution, pct_peers, has_local_action, hazards),
# from this org's 2025 "All" rows on pre.
_SOLUTIONS = [
    (
        80,
        1,
        "Ecosystem-based actions",
        "Green infrastructure",
        "0.2368",
        False,
        "Extreme heat|All|Urban flooding|River flooding",
    ),
    (
        237,
        2,
        "Engineered and built environment actions",
        "Flood defence, such as flood levees and culverts",
        "0.2368",
        True,
        "All|Urban flooding|River flooding",
    ),
    (
        152,
        3,
        "Educational/Informational actions",
        "Community engagement/education",
        "0.2143",
        True,
        "Extreme heat|River flooding|All|Urban flooding",
    ),
]

ROWS = [
    DimCentral(
        cdp_disclosing_org_number=ORG_ID,
        disclosing_year=YEAR,
        disclosing_organization=ORG_NAME,
        disclosing_org_type="City",
        discloser_country_or_area="United Kingdom",
        public_status="Public",
        disclosure_status="Submitted",
        current_pop=379780,
        reporting_language="English",
        ranked_hazards="Urban flooding|River flooding|Extreme heat",
        has_geometry=True,
        geometry=WKTElement(_GEOMETRY, srid=4326),
        centroid=WKTElement(_CENTROID, srid=4326),
    ),
    *(
        FactHazards(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=YEAR,
            hazard_rank=rank,
            hazard_english=hazard,
            public_status="Public",
            hazard_probability=probability,
            hazard_magnitude=magnitude,
            intensity_change="Increasing",
            frequency_change="Increasing",
            time_frame="Medium-term (2026-2050)",
            summary_text=summary,
        )
        for rank, hazard, probability, magnitude, summary in _HAZARDS
    ),
    *(
        PeerSolutions(
            disclosing_year=YEAR,
            target_org_id=ORG_ID,
            hazard_filter="All",
            action_index=action_index,
            solution_category=category,
            solution=solution,
            action_rank=rank,
            action_english=f"{category}: {solution}",
            hazard_addressed=hazards,
            peer_org_cnt=266,
            action_count=1,
            pct_peers=Decimal(pct),
            has_local_action=local,
        )
        for action_index, rank, category, solution, pct, local, hazards in _SOLUTIONS
    ),
]
