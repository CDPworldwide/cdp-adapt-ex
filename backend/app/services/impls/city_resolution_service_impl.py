"""
Service for resolving city and region names to organization IDs.

City and region names must exactly match a current or historical organization
name in the CDP database. A match resolves to that organization's latest
eligible record.

# TODO (#170): Once we implement autocomplete, if we decide to switch to use an
endpoint based on ID, we can remove this service.
"""

from typing import Optional

from app.models.location_details import OrganizationSummary
from app.services.clients.database.location_details_repository import (
    LocationDetailsRepository,
)
from app.services.interfaces.city_resolution_service import CityResolutionService
from app.shared.exceptions import MultipleCitiesFoundException

MEXICO_CITY_ORG_ID = 31172
MEXICO_CITY_LEGACY_NAMES = {
    "cdmx",
    "distrito federal",
    "federal district",
    "federal district, mexico",
}


class CityResolutionServiceImpl(CityResolutionService):
    def __init__(self, repository: LocationDetailsRepository):
        self.repository = repository

    async def resolve_location(self, city_name: str) -> Optional[OrganizationSummary]:
        """Resolve a city name to its latest eligible organization summary.

        Args:
            city_name: The name of the city/organization.

        Returns:
            The latest matching organization summary, or None if no match exists.

        Raises:
            MultipleCitiesFoundException: If multiple cities match the name.
        """

        if city_name.strip().lower() in MEXICO_CITY_LEGACY_NAMES:
            return await self.repository.get_latest_org_by_id(MEXICO_CITY_ORG_ID)

        results = await self.repository.get_orgs_by_name(city_name)

        if not results:
            return None

        if len(results) == 1:
            return results[0]

        # Multiple matches found
        candidates = [r.model_dump(mode="json") for r in results]
        raise MultipleCitiesFoundException(city_name, candidates)
