"""A discloser that disclosed non-publicly in 2025 but not in 2026 (Bodrum Municipality on pre).

Like lapsed_discloser it has a 2025 row and no 2026 row, but its 2025 report is
not public, so there is no public data to fall back on. Opening this org should
show CDP analysis (GEE-derived hazards) with the purple "2026 report not available"
banner, without mentioning the non-public 2025 report.

ORG_ID is a seed-only id, not the org's id on pre.
"""

from app.models.location_details import DimCentral, FactHazards
from geoalchemy2 import WKTElement

ORG_ID = 99000003
ORG_NAME = "Bodrum Municipality"
YEAR = 2025

# An approximate bounding box of the real boundary.
_GEOMETRY = "POLYGON((27.20 36.95,27.55 36.95,27.55 37.15,27.20 37.15,27.20 36.95))"
_CENTROID = "POINT(27.40 37.04)"
_HAZARDS = [
    "Extreme heat",
    "Drought",
    "Fire weather (risk of wildfires)",
    "Urban flooding",
]

ROWS = [
    DimCentral(
        cdp_disclosing_org_number=ORG_ID,
        disclosing_year=YEAR,
        disclosing_organization=ORG_NAME,
        disclosing_org_type="City",
        discloser_country_or_area="Türkiye",
        public_status="Non-Public",
        disclosure_status="Submitted",
        reporting_language="English",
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
            public_status="GEE-Derived",
        )
        for rank, hazard in enumerate(_HAZARDS, start=1)
    ),
]
