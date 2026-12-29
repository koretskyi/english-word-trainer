"""Stable Pixabay cache identity helpers."""

import hashlib
import re


def build_image_cache_identity(image_key: str, search_query: str) -> tuple[str, str, str]:
    """Return a cache identity that is shared across locales but changes with the query."""
    normalized_query = re.sub(r"\s+", " ", search_query.strip()).casefold()
    query_hash = hashlib.sha256(normalized_query.encode("utf-8")).hexdigest()[:24]

    if image_key:
        concept_hash = hashlib.sha256(
            f"concept:{image_key}:{query_hash}".encode("utf-8")
        ).hexdigest()[:24]
        return (
            concept_hash,
            f"concept:{image_key}:{query_hash}",
            f"concept-{concept_hash}.jpg",
        )

    return query_hash, f"query:{query_hash}", f"query-{query_hash}.jpg"


def find_legacy_image_entry(
    manifest: dict,
    image_key: str,
    search_query: str,
    legacy_queries: list[str],
    allow_legacy: bool = True,
) -> tuple[dict | None, bool]:
    """Find a matching ID-only or old query-keyed image for migration."""
    if not allow_legacy:
        return None, False

    legacy_concept = manifest.get(f"concept:{image_key}") if image_key else None
    if legacy_concept and legacy_concept.get("searchQuery") == search_query:
        return legacy_concept, False

    candidates = [search_query, *legacy_queries]
    for candidate in candidates:
        normalized = re.sub(r"\s+", " ", str(candidate or "").strip())[:100]
        if not normalized:
            continue
        query_hash = hashlib.sha256(normalized.casefold().encode("utf-8")).hexdigest()[:24]
        entry = manifest.get(f"query:{query_hash}")
        if entry:
            return entry, normalized.casefold() != search_query.casefold()

    return None, False
