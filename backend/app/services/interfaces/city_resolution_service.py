from typing import Optional, Protocol

from app.models.location_details import OrganizationSummary


class CityResolutionService(Protocol):
    async def resolve_location(
        self, city_name: str
    ) -> Optional[OrganizationSummary]: ...
