import asyncio
import os

os.environ.setdefault("MONGO_URL", "mongodb://localhost:1")
os.environ.setdefault("DB_NAME", "test")

from fastapi import Response
from mongomock_motor import AsyncMongoMockClient

import server


def run(coro):
    return asyncio.run(coro)


def test_renamed_review_keeps_its_old_links(monkeypatch):
    monkeypatch.setattr(server, "db", AsyncMongoMockClient()["test"])

    async def scenario():
        await server.db.reviews.insert_one({"slug": "old-title", "title": "Old Title", "date": "2026-01-01", "awards": []})

        renamed = await server.update_review("old-title", server.ReviewUpdate(title="New Title"), admin={})
        assert renamed["slug"] == "new-title"

        custom = await server.update_review("new-title", server.ReviewUpdate(customSlug="https://patepic.com/reviews/My Link/"), admin={})
        assert custom["slug"] == "my-link"
        assert set(custom["old_slugs"]) == {"old-title", "new-title"}

        # every address it ever had still finds it
        for slug in ("old-title", "new-title", "my-link"):
            assert (await server.find_review(slug))["title"] == "New Title"

        # a new review can't take an address an old link still points to
        assert await server.unique_slug("old-title") == "old-title-2"

        # going back to an old address works, and it stops being listed as an old one
        back = await server.update_review("my-link", server.ReviewUpdate(customSlug="old-title"), admin={})
        assert back["slug"] == "old-title"
        assert "old-title" not in back["old_slugs"]

    run(scenario())


def test_year_in_gaming_writing_waits_for_the_awards(monkeypatch):
    monkeypatch.setattr(server, "db", AsyncMongoMockClient()["test"])
    # the 2026 awards: Saturday December 12, 10am EST
    assert server.awards_release(2026) == server.datetime(2026, 12, 12, 15, tzinfo=server.timezone.utc)

    class Clock(server.datetime):
        moment = None

        @classmethod
        def now(cls, tz=None):
            return cls.moment

    monkeypatch.setattr(server, "datetime", Clock)

    async def scenario():
        await server.db.year_in_gaming.insert_one({"_id": 2026, "highlights": {"moments": "A great year"}, "goals": [{"id": "g", "text": "Play more"}]})
        await server.db.year_in_gaming.insert_one({"_id": 2027, "highlights": {"moments": "Too soon"}, "goals": []})
        Clock.moment = Clock(2026, 12, 12, 14, 59, tzinfo=server.timezone.utc)
        before = await server.get_year_in_gaming(2026, server.Response())
        assert before["highlights"]["moments"] == "" and before["goals"] == []
        # a year later, before the 2027 awards: 2027's writing waits, but the 2027 goals (from 2026) still show
        Clock.moment = Clock(2027, 6, 1, tzinfo=server.timezone.utc)
        mid = await server.get_year_in_gaming(2027, server.Response())
        assert mid["highlights"]["moments"] == "" and mid["previousGoals"][0]["text"] == "Play more"
        Clock.moment = Clock(2026, 12, 12, 15, 0, tzinfo=server.timezone.utc)
        after = await server.get_year_in_gaming(2026, server.Response())
        assert after["highlights"]["moments"] == "A great year" and after["goals"][0]["text"] == "Play more"

    run(scenario())


def test_ticking_favorite_on_an_edit_moves_it(monkeypatch):
    monkeypatch.setattr(server, "db", AsyncMongoMockClient()["test"])

    async def scenario():
        await server.db.reviews.insert_one({"slug": "old-fave", "title": "Old Fave", "isFeatured": True, "awards": []})
        await server.db.reviews.insert_one({"slug": "new-fave", "title": "New Fave", "isFeatured": False, "awards": []})
        await server.update_review("new-fave", server.ReviewUpdate(isFeatured=True), admin={})
        faves = [r["slug"] async for r in server.db.reviews.find({"isFeatured": True})]
        assert faves == ["new-fave"]

    run(scenario())


def test_each_award_goes_to_one_game_a_year(monkeypatch):
    monkeypatch.setattr(server, "db", AsyncMongoMockClient()["test"])
    goty = [{"name": "Game of the Year", "explanation": ""}]

    async def scenario():
        await server.db.reviews.insert_one({"slug": "winner", "title": "Winner", "date": "2026-05-01", "awards": goty})
        for awards, date in ((goty, "2026-09-01"), ([{"name": "Best Vibes"}], "2026-09-01"), (goty + goty, "2027-01-01")):
            try:
                await server.check_award_clashes(date, awards)
            except server.HTTPException as e:
                assert e.status_code == 400
            else:
                raise AssertionError(f"{awards} on {date} should have been refused")
        # another year is fine, and so is the winner keeping its own award when edited
        await server.check_award_clashes("2027-01-01", goty)
        await server.check_award_clashes("2026-05-01", goty, exclude_slug="winner")

    run(scenario())


def test_awards_stay_hidden_until_they_go_out(monkeypatch):
    monkeypatch.setattr(server, "db", AsyncMongoMockClient()["test"])
    award = [{"name": "Game of the Year", "explanation": ""}]

    async def scenario():
        await server.db.reviews.insert_one({"slug": "out", "title": "Out", "date": "2025-05-01", "awards": award, "created_at": "1"})
        await server.db.reviews.insert_one({"slug": "soon", "title": "Soon", "date": "2099-05-01", "awards": award, "created_at": "2"})

        visitor = {r["slug"]: r["awards"] for r in await server.list_reviews(Response(), admin=False)}
        assert visitor == {"out": award, "soon": []}
        assert (await server.get_review("soon", Response(), admin=False))["awards"] == []

        # the admin edits every review, so it always gets the awards; saving can't wipe them
        admin = {r["slug"]: r["awards"] for r in await server.list_reviews(Response(), admin=True)}
        assert admin == {"out": award, "soon": award}

    run(scenario())
