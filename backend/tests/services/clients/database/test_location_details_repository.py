import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from app.models.location_details import DimCentral
from app.services.clients.database import location_details_repository
from app.services.clients.database.location_details_repository import (
    LocationDetailsRepository,
)
from sqlalchemy import create_engine, event
from sqlmodel import Session


@pytest.mark.asyncio
async def test_get_all_location_summaries_returns_row_disclosing_year(monkeypatch):
    row = SimpleNamespace(
        cdp_disclosing_org_number=1,
        disclosing_organization="Test City",
        discloser_country_or_area="Test Country",
        current_pop=100,
        disclosure_status="Submitted",
        public_status="Public",
        disclosing_year=2024,
    )
    session = MagicMock()
    session.exec = AsyncMock(return_value=MagicMock(all=MagicMock(return_value=[row])))
    session_context = MagicMock()
    session_context.__aenter__ = AsyncMock(return_value=session)
    session_context.__aexit__ = AsyncMock(return_value=None)
    monkeypatch.setattr(
        location_details_repository, "AsyncSession", lambda engine: session_context
    )

    summaries = await LocationDetailsRepository(
        MagicMock()
    ).get_all_location_summaries()

    statement = session.exec.await_args.args[0]
    assert "disclosing_year" in statement.selected_columns.keys()
    assert "public_status" in statement.selected_columns.keys()
    assert "disclosing_year" not in str(statement.whereclause)
    assert len(summaries) == 1
    assert summaries[0].disclosing_year == 2024
    assert summaries[0].public_status == "Public"


@pytest.mark.asyncio
async def test_get_latest_disclosing_year_uses_all_dim_central_rows(monkeypatch):
    session = MagicMock()
    session.exec = AsyncMock(return_value=MagicMock(first=MagicMock(return_value=2026)))
    session_context = MagicMock()
    session_context.__aenter__ = AsyncMock(return_value=session)
    session_context.__aexit__ = AsyncMock(return_value=None)
    monkeypatch.setattr(
        location_details_repository, "AsyncSession", lambda engine: session_context
    )

    latest_year = await LocationDetailsRepository(
        MagicMock()
    ).get_latest_disclosing_year()

    statement = session.exec.await_args.args[0]
    assert statement.whereclause is None
    assert latest_year == 2026


@pytest.mark.asyncio
async def test_get_orgs_by_name_matches_historical_names_and_returns_latest_rows(
    monkeypatch,
):
    engine = create_engine("sqlite://")
    DimCentral.__table__.create(engine)
    with Session(engine) as session:
        session.add_all(
            [
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2022,
                    disclosing_organization="Old Name",
                    discloser_country_or_area="Country A",
                    has_geometry=True,
                ),
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2025,
                    disclosing_organization="Current Name",
                    discloser_country_or_area="Country A",
                    has_geometry=True,
                ),
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2026,
                    disclosing_organization="Geometry-less Newer Name",
                    discloser_country_or_area="Country A",
                    has_geometry=False,
                ),
                DimCentral(
                    cdp_disclosing_org_number=2,
                    disclosing_year=2023,
                    disclosing_organization="Old Name",
                    discloser_country_or_area="Country B",
                    has_geometry=True,
                ),
                DimCentral(
                    cdp_disclosing_org_number=2,
                    disclosing_year=2024,
                    disclosing_organization="Current Name B",
                    discloser_country_or_area="Country B",
                    has_geometry=True,
                ),
            ]
        )
        session.commit()

    repository = LocationDetailsRepository(engine)

    class SqliteAsyncSession:
        def __init__(self, _):
            self.session = Session(engine)

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            self.session.close()

        async def exec(self, statement):
            return self.session.exec(statement)

    monkeypatch.setattr(location_details_repository, "AsyncSession", SqliteAsyncSession)
    summaries = await repository.get_orgs_by_name("old name")
    latest_by_id = await repository.get_latest_org_by_id(1)
    engine.dispose()

    assert [
        (summary.id, summary.name, summary.disclosing_year)
        for summary in sorted(summaries, key=lambda summary: summary.id)
    ] == [(1, "Current Name", 2025), (2, "Current Name B", 2024)]
    assert latest_by_id is not None
    assert (latest_by_id.name, latest_by_id.disclosing_year) == ("Current Name", 2025)


@pytest.mark.asyncio
async def test_get_all_location_geometries_selects_latest_eligible_year(monkeypatch):
    engine = create_engine("sqlite://")

    @event.listens_for(engine, "connect")
    def register_spatial_functions(connection, _):
        connection.create_function("ST_AsGeoJSON", 1, lambda geometry: geometry)
        connection.create_function("AsGeoJSON", 1, lambda geometry: geometry)

        def coordinate(point, index):
            return json.loads(point)["coordinates"][index] if point else None

        connection.create_function("ST_X", 1, lambda point: coordinate(point, 0))
        connection.create_function("ST_Y", 1, lambda point: coordinate(point, 1))

    DimCentral.__table__.create(engine)
    with Session(engine) as session:
        session.add_all(
            [
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2020,
                    disclosing_organization="Older Test City",
                    disclosing_org_type="City",
                    public_status="Public",
                    has_geometry=True,
                    geometry='{"type":"Point","coordinates":[1,2]}',
                    centroid='{"type":"Point","coordinates":[1,2]}',
                ),
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2024,
                    disclosing_organization="Latest Eligible Test City",
                    disclosing_org_type="City",
                    public_status="Non-Public",
                    has_geometry=True,
                    geometry='{"type":"Point","coordinates":[3,4]}',
                    centroid='{"type":"Point","coordinates":[3,4]}',
                ),
                DimCentral(
                    cdp_disclosing_org_number=1,
                    disclosing_year=2026,
                    disclosing_organization="Ineligible Newer Test City",
                    disclosing_org_type="City",
                    public_status="Public",
                    has_geometry=False,
                ),
            ]
        )
        session.commit()

    class SqliteAsyncSession:
        def __init__(self, _):
            self.session = Session(engine)

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            self.session.close()

        async def exec(self, statement):
            return self.session.exec(statement)

    monkeypatch.setattr(location_details_repository, "AsyncSession", SqliteAsyncSession)

    geometries = await LocationDetailsRepository(engine).get_all_location_geometries()

    assert len(geometries) == 1
    assert geometries[0].organization_id == 1
    assert geometries[0].disclosing_year == 2024
    assert geometries[0].name == "Latest Eligible Test City"
    assert geometries[0].centroid_lng == 3
    assert geometries[0].centroid_lat == 4
    engine.dispose()
