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
