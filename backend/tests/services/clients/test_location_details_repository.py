import importlib.util
import sys
import types
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest


class _Chain:
    def __init__(self, name="stmt"):
        self.name = name
        self.calls = []

    def label(self, name):
        self._label = name
        return self

    def subquery(self):
        self._c = SimpleNamespace(org_id=_Chain("org_id"), latest_year=_Chain("latest_year"))
        return self

    @property
    def c(self):
        if not hasattr(self, "_c"):
            self._c = SimpleNamespace(org_id=_Chain("org_id"), latest_year=_Chain("latest_year"))
        return self._c

    @c.setter
    def c(self, value):
        self._c = value

    def __getattr__(self, name):
        if name in ("select", "where", "join", "group_by", "order_by", "distinct"):
            def fn(*args, **kwargs):
                self.calls.append((name, args, kwargs))
                return self
            return fn
        raise AttributeError(name)

    def __and__(self, other):
        return _Chain("and")

    def __rand__(self, other):
        return _Chain("and")

    def __or__(self, other):
        return _Chain("or")


class _FakeResult:
    def __init__(self, rows):
        self._rows = rows

    def all(self):
        return self._rows


class _FakeSession:
    def __init__(self, rows_by_key):
        self._rows_by_key = rows_by_key
        self.statements = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def exec(self, statement):
        self.statements.append(statement)
        rows = self._rows_by_key.get(len(self.statements) - 1, [])
        return _FakeResult(rows)


def _load_repo_module():
    # Build minimal fakes only for missing deps; keep them isolated.
    added = {}
    def ensure(name, module):
        if name not in sys.modules:
            sys.modules[name] = module
            added[name] = module

    # packages
    for pkg in ["app", "app.models", "app.schemas", "app.services", "app.services.clients", "app.services.clients.database"]:
        if pkg not in sys.modules:
            m = types.ModuleType(pkg)
            m.__path__ = []
            ensure(pkg, m)

    if "sqlalchemy" not in sys.modules:
        sa = types.ModuleType("sqlalchemy")
        class _Func:
            def max(self, *a, **k): return _Chain("max")
            def count(self, *a, **k): return _Chain("count")
        sa.func = _Func()
        sa.or_ = lambda *args: ("or", args)
        ensure("sqlalchemy", sa)
        sa_ext = types.ModuleType("sqlalchemy.ext"); sa_ext.__path__ = []
        sa_ext_asyncio = types.ModuleType("sqlalchemy.ext.asyncio")
        class AsyncEngine: pass
        sa_ext_asyncio.AsyncEngine = AsyncEngine
        ensure("sqlalchemy.ext", sa_ext)
        ensure("sqlalchemy.ext.asyncio", sa_ext_asyncio)

    if "sqlmodel" not in sys.modules:
        sqlmodel = types.ModuleType("sqlmodel")
        sqlmodel.select = lambda *a, **k: _Chain("select")
        ensure("sqlmodel", sqlmodel)
        ext = types.ModuleType("sqlmodel.ext"); ext.__path__ = []
        ext_asyncio = types.ModuleType("sqlmodel.ext.asyncio"); ext_asyncio.__path__ = []
        ext_asyncio_session = types.ModuleType("sqlmodel.ext.asyncio.session")
        class AsyncSession:
            def __init__(self, engine): self.engine = engine
        ext_asyncio_session.AsyncSession = AsyncSession
        ensure("sqlmodel.ext", ext)
        ensure("sqlmodel.ext.asyncio", ext_asyncio)
        ensure("sqlmodel.ext.asyncio.session", ext_asyncio_session)

    if "app.models.location_details" not in sys.modules:
        m = types.ModuleType("app.models.location_details")
        class _Col:
            def __init__(self, name): self.name = name
            def label(self, name): return self
            def __eq__(self, other): return _Chain("eq")
            def __ne__(self, other): return _Chain("ne")
            def is_(self, other): return _Chain("is")
            def is_not(self, other): return _Chain("is_not")
            def in_(self, other): return _Chain("in")
            def __le__(self, other): return _Chain("le")
        def _make_model(*cols):
            obj = types.SimpleNamespace()
            for c in cols: setattr(obj, c, _Col(c))
            obj.__table__ = types.SimpleNamespace(columns=[types.SimpleNamespace(name=c) for c in cols])
            return obj
        m.DimCentral = _make_model("cdp_disclosing_org_number","disclosing_organization","discloser_country_or_area","disclosing_org_type","current_pop","disclosure_status","public_status","disclosing_year","has_geometry","geometry","centroid")
        m.FactHazards = _make_model("cdp_disclosing_org_number","hazard_rank","hazard_english","public_status","disclosing_year")
        m.FactActions = _make_model("cdp_disclosing_org_number","public_status","disclosing_year")
        m.FactAdaptationGoals = _make_model("cdp_disclosing_org_number","public_status","disclosing_year")
        m.FactProjects = _make_model("cdp_disclosing_org_number","public_status","disclosing_year")
        m.LocationGeometry = type("LocationGeometry", (), {})
        m.OrganizationSummary = type("OrganizationSummary", (), {})
        m.PeerLocation = type("PeerLocation", (), {})
        m.PeerSolutions = _make_model("target_org_id","hazard_filter","disclosing_year")
        m.SolutionsExamples = type("SolutionsExamples", (), {})
        ensure("app.models.location_details", m)

    if "app.schemas.location" not in sys.modules:
        m = types.ModuleType("app.schemas.location")
        class LocationSeoSummary:
            def __init__(self, **kwargs): self.__dict__.update(kwargs)
        m.LocationSeoSummary = LocationSeoSummary
        ensure("app.schemas.location", m)

    repo_path = Path(__file__).resolve().parents[3] / "app/services/clients/database/location_details_repository.py"
    spec = importlib.util.spec_from_file_location("_repo_under_test", repo_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    # cleanup added modules so we don't leak
    for name in added:
        sys.modules.pop(name, None)
    return mod


@pytest.mark.asyncio
async def test_get_location_seo_summaries_uses_latest_year_per_org(monkeypatch):
    mod = _load_repo_module()
    base_rows = [
        SimpleNamespace(cdp_disclosing_org_number=1, disclosing_organization="Org A", discloser_country_or_area="Country A", disclosing_org_type="City", current_pop=100, disclosure_status="Submitted", public_status="Public", disclosing_year=2025),
        SimpleNamespace(cdp_disclosing_org_number=2, disclosing_organization="Org B", discloser_country_or_area="Country B", disclosing_org_type="City", current_pop=200, disclosure_status="Submitted", public_status="Public", disclosing_year=2024),
    ]
    hazard_rows = [
        SimpleNamespace(cdp_disclosing_org_number=1, hazard_rank=1, hazard_english="Heat"),
        SimpleNamespace(cdp_disclosing_org_number=1, hazard_rank=2, hazard_english="Flood"),
        SimpleNamespace(cdp_disclosing_org_number=2, hazard_rank=1, hazard_english="Drought"),
    ]
    session = _FakeSession({0: base_rows, 1: hazard_rows, 2: [(1, 3), (2, 1)], 3: [(1, 4)], 4: [(1, 2)], 5: [(1, 5), (2, 7)]})
    monkeypatch.setattr(mod, "AsyncSession", lambda engine: session)

    repo = mod.LocationDetailsRepository(MagicMock())
    result = await repo.get_location_seo_summaries()

    assert [r.id for r in result] == [1, 2]
    by_id = {r.id: r for r in result}
    assert by_id[1].disclosure_year == 2025
    assert by_id[1].top_hazards == ["Heat", "Flood"]
    assert by_id[1].goal_count == 3
    assert by_id[1].action_count == 4
    assert by_id[1].project_count == 2
    assert by_id[1].solution_count == 5
    assert by_id[2].top_hazards == ["Drought"]
    assert by_id[2].action_count == 0
    assert by_id[2].project_count == 0
    assert by_id[2].solution_count == 7

    base_stmt = session.statements[0]
    hazard_stmt = session.statements[1]
    assert any(call[0] == "join" for call in base_stmt.calls)
    assert any(call[0] == "join" for call in hazard_stmt.calls)
    for stmt in session.statements[2:]:
        assert any(call[0] == "join" for call in stmt.calls)


@pytest.mark.asyncio
async def test_get_location_seo_summaries_latest_year_with_no_hazards(monkeypatch):
    mod = _load_repo_module()
    base_rows = [
        SimpleNamespace(cdp_disclosing_org_number=10, disclosing_organization="Org Latest No Hazards", discloser_country_or_area="Country", disclosing_org_type="City", current_pop=100, disclosure_status="Submitted", public_status="Public", disclosing_year=2025),
    ]
    session = _FakeSession({0: base_rows, 1: [], 2: [], 3: [], 4: [], 5: []})
    monkeypatch.setattr(mod, "AsyncSession", lambda engine: session)

    repo = mod.LocationDetailsRepository(MagicMock())
    result = await repo.get_location_seo_summaries()

    assert len(result) == 1
    assert result[0].id == 10
    assert result[0].disclosure_year == 2025
    assert result[0].top_hazards == []
