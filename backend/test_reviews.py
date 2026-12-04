import asyncio
import os

os.environ.setdefault("MONGO_URL", "mongodb://localhost:1")
os.environ.setdefault("DB_NAME", "test")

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
