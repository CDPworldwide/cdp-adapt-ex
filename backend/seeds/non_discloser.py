"""A jurisdiction that disclosed in neither 2025 nor 2026.

It has a 2025 non-discloser row and no 2026 row (the 2026 load has no
non-discloser rows). Opening it should show CDP analysis (GEE-derived hazards)
with the purple "2026 report not available" banner, saying it did not disclose
in 2025 or 2026.

ORG_ID is made up for the seed, so it doesn't match the organization's real ID.
"""

from app.models.location_details import DimCentral, FactHazards
from geoalchemy2 import WKTElement

ORG_ID = 99000004
ORG_NAME = "State of Texas"
YEAR = 2025

# An approximate bounding box of the real boundary.
_GEOMETRY = (
    "POLYGON((-106.65 25.84,-93.51 25.84,-93.51 36.50,-106.65 36.50,-106.65 25.84))"
)
_CENTROID = "POINT(-99.90 31.47)"
_HAZARDS = [
    "Extreme heat",
    "Drought",
    "Urban flooding",
    "Fire weather (risk of wildfires)",
]

ROWS = [
    DimCentral(
        cdp_disclosing_org_number=ORG_ID,
        disclosing_year=YEAR,
        disclosing_organization=ORG_NAME,
        disclosing_org_type="States & Regions",
        discloser_country_or_area="United States of America",
        public_status="GEE-Derived",
        disclosure_status="Non-Disclosed",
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
