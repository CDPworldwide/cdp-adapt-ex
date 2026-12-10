"""A discloser with both 2025 and 2026 data (North Yorkshire Council on pre).

2026 uses a new set of Action Idea categories ("Nature-based solutions",
"Infrastructural adaptation", "Planning", ...) instead of the 2025 ones
("Ecosystem-based actions", ...). Opening this org without a year shows 2026,
so the preview shows whether 2026 Action Ideas render.
"""

from decimal import Decimal

from app.models.location_details import DimCentral, FactHazards, PeerSolutions
from geoalchemy2 import WKTElement

ORG_ID = 917927
ORG_NAME = "North Yorkshire Council"

# A small square standing in for the real boundary.
_GEOMETRY = "POLYGON((-1.92 53.94,-0.92 53.94,-0.92 54.44,-1.92 54.44,-1.92 53.94))"
_CENTROID = "POINT(-1.42 54.19)"
_HAZARDS = "Extreme heat|Heavy precipitation|All|Urban flooding|River flooding"

# (year, action_index, rank, category, solution, pct_peers, has_local_action),
# taken from this org's "All" rows on pre.
_SOLUTIONS = [
    (
        2025,
        237,
        1,
        "Engineered and built environment actions",
        "Flood defence, such as flood levees and culverts",
        "0.2554",
        True,
    ),
    (2025, 80, 2, "Ecosystem-based actions", "Green infrastructure", "0.2446", False),
    (
        2025,
        152,
        3,
        "Educational/Informational actions",
        "Community engagement/education",
        "0.2194",
        True,
    ),
    (
        2026,
        27,
        1,
        "Infrastructural adaptation",
        "Hazard resistant infrastructure design and construction",
        "0.4458",
        False,
    ),
    (
        2026,
        35,
        2,
        "Nature-based solutions",
        "Green spaces, afforestation and reforestation",
        "0.4458",
        True,
    ),
    (
        2026,
        504,
        5,
        "Planning",
        "Disaster and/or hazard planning and preparedness",
        "0.2410",
        True,
    ),
]

ROWS = [
    *(
        DimCentral(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=year,
            disclosing_organization=ORG_NAME,
            disclosing_org_type="City",
            discloser_country_or_area="United Kingdom",
            public_status="Public",
            disclosure_status="Submitted",
            current_pop=population,
            reporting_language="English",
            ranked_hazards="Extreme heat",
            has_geometry=True,
            geometry=WKTElement(_GEOMETRY, srid=4326),
            centroid=WKTElement(_CENTROID, srid=4326),
        )
        for year, population in ((2025, 618586), (2026, 635270))
    ),
    *(
        FactHazards(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=year,
            hazard_rank=1,
            hazard_english="Extreme heat",
            public_status="Public",
            hazard_probability="High",
            hazard_magnitude="High",
            intensity_change="Increasing",
            frequency_change="Increasing",
            time_frame="Medium-term (2026-2050)",
            summary_text="North Yorkshire faces a high risk of extreme heat.",
        )
        for year in (2025, 2026)
    ),
    *(
        PeerSolutions(
            disclosing_year=year,
            target_org_id=ORG_ID,
            hazard_filter="All",
            action_index=action_index,
            solution_category=category,
            solution=solution,
            action_rank=rank,
            action_english=f"{category}: {solution}",
            hazard_addressed=_HAZARDS,
            peer_org_cnt=166 if year == 2026 else 278,
            action_count=1,
            pct_peers=Decimal(pct),
            has_local_action=local,
        )
        for year, action_index, rank, category, solution, pct, local in _SOLUTIONS
    ),
]
