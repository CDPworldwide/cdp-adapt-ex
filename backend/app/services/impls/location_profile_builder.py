"""Helpers for assembling location profiles from mapped backend data."""

import json
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.models.location_details import DimCentral
from app.schemas.location import (
    ActionsTab,
    AdaptationAction,
    AdaptationGoal,
    HazardProfile,
    HazardsTab,
    LocationProfile,
    ProjectSeekingFunding,
    RegionalStatistics,
    SolutionCard,
    SolutionCategoryEnum,
    SolutionsTab,
)
from app.services.impls.sector_mapper import SectorMapper
from app.shared.exceptions import CityGeometryMissingException, CityNotFoundException
from app.shared.logging import logger


@dataclass
class GeometryData:
    geometry: dict[str, Any] | None
    lng: float | None
    lat: float | None

    @property
    def is_valid(self) -> bool:
        return (
            self.geometry is not None and self.lng is not None and self.lat is not None
        )


_DATA_DIR = Path(__file__).resolve().parents[2] / "data"
_A_LIST_PATH = _DATA_DIR / "cdp_a_lists.json"


def _load_a_lists() -> dict[int, frozenset[int]]:
    """Read curated CDP A-Lists keyed by disclosing year at import time."""
    try:
        with _A_LIST_PATH.open() as f:
            payload = json.load(f)
        return {
            int(year): frozenset(
                int(org_id) for org_id in year_payload.get("AList", [])
            )
            for year, year_payload in payload.items()
        }
    except (FileNotFoundError, json.JSONDecodeError, ValueError) as e:
        logger.warning("a_list_load_failed", path=str(_A_LIST_PATH), error=str(e))
        return {}


_A_LISTS: dict[int, frozenset[int]] = _load_a_lists()


def get_a_list(disclosing_year: int) -> frozenset[int]:
    """Return the A-List for a disclosure year, or an empty set if it is unavailable."""
    return _A_LISTS.get(disclosing_year, frozenset())


class LocationProfileBuilder:
    def __init__(self, sector_mapper: SectorMapper):
        self.sector_mapper = sector_mapper

    def build_profile(
        self,
        org_id: int,
        fallback_name: str,
        metadata: DimCentral | None,
        mapped_hazards: list[HazardProfile],
        mapped_goals: list[AdaptationGoal],
        mapped_actions: list[AdaptationAction],
        mapped_projects: list[ProjectSeekingFunding],
        mapped_solution_cards: list[SolutionCard],
    ) -> LocationProfile:
        if metadata is None:
            logger.error(
                "Data inconsistency: Metadata not found for location '%s' (org_id=%s).",
                fallback_name,
                org_id,
            )
            raise CityNotFoundException(fallback_name)

        geo_data = self.extract_geometry_and_coords(
            metadata.geometry, metadata.centroid
        )
        if not geo_data.is_valid:
            logger.error(
                "Data inconsistency: location '%s' (org_id=%s) is missing valid geometry or coordinate data.",
                fallback_name,
                org_id,
            )
            raise CityGeometryMissingException(fallback_name)

        if not metadata.disclosing_organization:
            logger.error(
                "Data inconsistency: missing disclosing_organization for org_id=%s",
                org_id,
            )
            raise CityNotFoundException(fallback_name)

        statistics = RegionalStatistics(
            population_exposed_value=None,
            population_exposed_percentage=None,
            gdp_at_risk_value=None,
            gdp_at_risk_percentage=None,
            gdp_at_risk_currency_code=None,
            # ranked_sectors comes from the org's own disclosure (GEE-Derived
            # orgs have none), so hide it for Non-Public disclosers.
            vulnerable_sectors=[]
            if metadata.public_status == "Non-Public"
            else self.sector_mapper.split_and_map_sectors(
                metadata.ranked_sectors, org_id=org_id
            ),
        )

        assert geo_data.lat is not None
        assert geo_data.lng is not None
        assert geo_data.geometry is not None

        return LocationProfile(
            organization_id=org_id,
            name=metadata.disclosing_organization,
            country_name=metadata.discloser_country_or_area or "",
            lat=geo_data.lat,
            lng=geo_data.lng,
            geometry=geo_data.geometry,
            is_reporting_leader=org_id in get_a_list(metadata.disclosing_year),
            public_status=metadata.public_status,
            has_climate_risk_assessment=(
                None
                if metadata.public_status == "Non-Public"
                else True
                if (metadata.climate_assess_yn or "").startswith("Yes")
                else False
                if (metadata.climate_assess_yn or "").startswith("No")
                else None
            ),
            disclosure_year=metadata.disclosing_year,
            reporting_language=metadata.reporting_language,
            population=metadata.current_pop,
            ecoregion=metadata.ecoregion,
            requesters=(
                [r.strip() for r in metadata.requesting_auth.split("|") if r.strip()]
                if metadata.requesting_auth
                else []
            ),
            hazards=HazardsTab(
                hazards=mapped_hazards,
                statistics=statistics,
            ),
            government_actions=ActionsTab(
                goals=mapped_goals,
                actions=mapped_actions,
                projects=mapped_projects,
            ),
            solutions=SolutionsTab(
                solutions=self._group_solution_cards_by_category(mapped_solution_cards),
            ),
        )

    def _group_solution_cards_by_category(
        self, solution_cards: list[SolutionCard]
    ) -> dict[SolutionCategoryEnum, list[SolutionCard]]:
        grouped: dict[SolutionCategoryEnum, list[SolutionCard]] = defaultdict(list)
        for solution_card in solution_cards:
            category = solution_card.solution_category
            if category is None:
                logger.warning(
                    "Skipping SolutionCard without solution_category: %s",
                    solution_card.solution,
                )
                continue
            grouped[category].append(solution_card)

        return dict(grouped)

    @staticmethod
    def extract_first_coordinate_pair(
        geometry: dict[str, Any],
    ) -> tuple[float, float] | None:
        """Extract the first [lng, lat] coordinate pair from a GeoJSON geometry."""
        if not isinstance(geometry, dict) or not (
            coords := geometry.get("coordinates")
        ):
            return None

        while isinstance(coords, list) and coords and isinstance(coords[0], list):
            coords = coords[0]

        if isinstance(coords, list) and len(coords) >= 2:
            return float(coords[0]), float(coords[1])

        return None

    def extract_geometry_and_coords(
        self,
        geometry_data: str | dict[str, Any] | None,
        centroid_data: str | dict[str, Any] | None = None,
    ) -> GeometryData:
        """Parse geometry data and pick a representative (lng, lat).

        Prefers ``centroid_data`` (a GeoJSON Point) for the lng/lat when
        provided. Falls back to the first vertex of ``geometry_data`` for
        rows where the centroid hasn't been backfilled.
        """
        if not geometry_data and not centroid_data:
            return GeometryData(None, None, None)

        try:
            geometry = (
                json.loads(geometry_data)
                if isinstance(geometry_data, str)
                else geometry_data
            )

            coords = None
            if centroid_data is not None:
                centroid = (
                    json.loads(centroid_data)
                    if isinstance(centroid_data, str)
                    else centroid_data
                )
                if isinstance(centroid, dict):
                    coords = self.extract_first_coordinate_pair(centroid)
            if coords is None and isinstance(geometry, dict):
                coords = self.extract_first_coordinate_pair(geometry)

            if coords:
                return GeometryData(
                    geometry if isinstance(geometry, dict) else None,
                    coords[0],
                    coords[1],
                )

            return GeometryData(
                geometry if isinstance(geometry, dict) else None, None, None
            )
        except (json.JSONDecodeError, ValueError, TypeError) as exc:
            logger.error(f"Failed to parse geometry data: {exc}")
            return GeometryData(None, None, None)
