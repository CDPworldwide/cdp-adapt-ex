from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from app.services.clients.database import location_details_repository
from app.services.clients.database.location_details_repository import (
    LocationDetailsRepository,
)


@pytest.mark.asyncio
async def test_get_all_location_summaries_returns_row_disclosing_year(monkeypatch):
    row = SimpleNamespace(
        cdp_disclosing_org_number=1,
        disclosing_organization="Test City",
        discloser_country_or_area="Test Country",
        current_pop=100,
        disclosure_status="Submitted",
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
    assert "disclosing_year" not in str(statement.whereclause)
    assert len(summaries) == 1
    assert summaries[0].disclosing_year == 2024
