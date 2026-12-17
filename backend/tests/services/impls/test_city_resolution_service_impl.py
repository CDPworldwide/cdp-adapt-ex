from unittest.mock import AsyncMock

import pytest
from app.models.location_details import OrganizationSummary
from app.services.clients.database.location_details_repository import (
    LocationDetailsRepository,
)
from app.services.impls.city_resolution_service_impl import CityResolutionServiceImpl
from app.shared.exceptions import MultipleCitiesFoundException


class TestCityResolutionService:
    @pytest.fixture
    def mock_repository(self):
        return AsyncMock(spec=LocationDetailsRepository)

    @pytest.fixture
    def service(self, mock_repository):
        return CityResolutionServiceImpl(mock_repository)

    async def test_resolve_location_found(self, service, mock_repository):
        expected = OrganizationSummary(id=12345, disclosing_year=2025)
        mock_repository.get_orgs_by_name.return_value = [expected]

        result = await service.resolve_location("Test City")
        assert result == expected
        mock_repository.get_orgs_by_name.assert_called_once_with("Test City")

    async def test_resolve_location_not_found(self, service, mock_repository):
        mock_repository.get_orgs_by_name.return_value = []
        result = await service.resolve_location("Unknown City")
        assert result is None
        mock_repository.get_orgs_by_name.assert_called_once_with("Unknown City")

    @pytest.mark.parametrize(
        "legacy_name",
        [
            "CDMX",
            "Distrito Federal",
            "Federal District",
            "Federal District, Mexico",
        ],
    )
    async def test_resolve_location_redirects_mexico_city_legacy_names(
        self, service, mock_repository, legacy_name
    ):
        expected = OrganizationSummary(
            id=31172, name="Mexico City", disclosing_year=2025
        )
        mock_repository.get_latest_org_by_id.return_value = expected

        result = await service.resolve_location(legacy_name)

        assert result == expected
        mock_repository.get_latest_org_by_id.assert_awaited_once_with(31172)
        mock_repository.get_orgs_by_name.assert_not_called()

    async def test_resolve_location_multiple_found(self, service, mock_repository):
        mock_repository.get_orgs_by_name.return_value = [
            OrganizationSummary(
                id=1,
                name="City",
                country="Country A",
                population=1000,
                disclosing_year=2025,
            ),
            OrganizationSummary(
                id=2,
                name="City",
                country="Country B",
                population=500,
                disclosing_year=2025,
            ),
        ]

        with pytest.raises(MultipleCitiesFoundException) as exc:
            await service.resolve_location("City")

        assert len(exc.value.candidates) == 2
        assert exc.value.candidates[0]["id"] == 1
        assert exc.value.candidates[1]["id"] == 2
