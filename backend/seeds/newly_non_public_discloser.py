"""A discloser that disclosed publicly in 2025 and non-publicly in 2026 (City of Chula Vista on pre).

Opening this org without a year should show its 2025 data with the gray
"2026 report not available for public view" banner.

ORG_ID is a seed-only id, not the org's id on pre.
"""

from app.models.location_details import DimCentral, FactHazards
from geoalchemy2 import WKTElement

ORG_ID = 99000002
ORG_NAME = "City of Chula Vista"

# An approximate bounding box of the real boundary.
_GEOMETRY = (
    "POLYGON((-117.10 32.58,-116.95 32.58,-116.95 32.68,-117.10 32.68,-117.10 32.58))"
)
_CENTROID = "POINT(-117.03 32.63)"

ROWS = [
    *(
        DimCentral(
            cdp_disclosing_org_number=ORG_ID,
            disclosing_year=year,
            disclosing_organization=ORG_NAME,
            disclosing_org_type="City",
            discloser_country_or_area="United States of America",
            public_status=public_status,
            disclosure_status="Submitted",
            reporting_language="English",
            ranked_hazards="Extreme heat",
            has_geometry=True,
            geometry=WKTElement(_GEOMETRY, srid=4326),
            centroid=WKTElement(_CENTROID, srid=4326),
        )
        for year, public_status in ((2025, "Public"), (2026, "Non-Public"))
    ),
    FactHazards(
        cdp_disclosing_org_number=ORG_ID,
        disclosing_year=2025,
        hazard_rank=1,
        hazard_english="Extreme heat",
        public_status="Public",
        hazard_probability="High",
        hazard_magnitude="Medium High",
        intensity_change="Increasing",
        frequency_change="Increasing",
        time_frame="Medium-term (2026-2050)",
        summary_text="Chula Vista faces a growing risk from extreme heat.",
    ),
]
