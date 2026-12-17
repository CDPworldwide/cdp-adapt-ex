"""A discloser that disclosed non-publicly in 2025 and 2026 (Khairahani Municipality on pre).

It has no public report in either year, so opening it shows CDP analysis (GEE-derived
hazards) with the gray "2026 report not available for public view" banner.

ORG_ID is a seed-only id, not the org's id on pre.
"""

from app.models.location_details import DimCentral, FactHazards
from geoalchemy2 import WKTElement

ORG_ID = 99000001
ORG_NAME = "Khairahani Municipality"

# An approximate bounding box of the real boundary.
_GEOMETRY = "POLYGON((84.30 27.55,84.45 27.55,84.45 27.65,84.30 27.65,84.30 27.55))"
_CENTROID = "POINT(84.38 27.60)"
_HAZARDS = ["River flooding", "Extreme heat", "Heavy precipitation", "Drought"]

ROWS = [
    *(
        DimCentral(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=year,
            disclosing_organization=ORG_NAME,
            disclosing_org_type="City",
            discloser_country_or_area="Nepal",
            public_status="Non-Public",
            disclosure_status="Submitted",
            reporting_language="English",
            has_geometry=True,
            geometry=WKTElement(_GEOMETRY, srid=4326),
            centroid=WKTElement(_CENTROID, srid=4326),
        )
        for year in (2025, 2026)
    ),
    # The page opens on the latest year, so only 2026 needs CDP analysis hazards.
    *(
        FactHazards(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=2026,
            hazard_rank=rank,
            hazard_english=hazard,
            public_status="GEE-Derived",
        )
        for rank, hazard in enumerate(_HAZARDS, start=1)
    ),
]
