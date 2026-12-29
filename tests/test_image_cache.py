import unittest
from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from image_cache import build_image_cache_identity, find_legacy_image_entry


class ImageCacheIdentityTests(unittest.TestCase):
    def test_changed_search_query_gets_a_new_image_for_the_same_card_id(self):
        apple = build_image_cache_identity("a1_001", "apple red fruit")
        pear = build_image_cache_identity("a1_001", "pear green fruit")

        self.assertNotEqual(apple[1], pear[1])
        self.assertNotEqual(apple[2], pear[2])

    def test_same_query_is_shared_by_translated_versions(self):
        english = build_image_cache_identity("a1_001", "apple red fruit")
        icelandic = build_image_cache_identity("a1_001", " apple   red fruit ")

        self.assertEqual(english, icelandic)

    def test_query_cache_without_concept_id_remains_deterministic(self):
        first = build_image_cache_identity("", "fresh bread")
        second = build_image_cache_identity("", "FRESH   BREAD")

        self.assertEqual(first, second)
        self.assertTrue(first[1].startswith("query:"))


    def test_legacy_query_from_another_language_can_be_migrated(self):
        import hashlib

        legacy_query = "epli Ég borða epli á hverjum degi."
        legacy_hash = hashlib.sha256(legacy_query.casefold().encode("utf-8")).hexdigest()[:24]
        legacy_entry = {"src": "/images/words/old-image.jpg", "searchQuery": legacy_query}
        manifest = {f"query:{legacy_hash}": legacy_entry}

        entry, is_legacy = find_legacy_image_entry(
            manifest,
            "a1_001",
            "apple fruit",
            [legacy_query],
        )

        self.assertEqual(entry, legacy_entry)
        self.assertTrue(is_legacy)

    def test_stale_id_only_entry_is_not_migrated_after_query_changes(self):
        stale_entry = {"src": "/images/words/old-apple.jpg", "searchQuery": "apple red fruit"}
        manifest = {"concept:a1_001": stale_entry}

        entry, is_legacy = find_legacy_image_entry(
            manifest,
            "a1_001",
            "pear green fruit",
            [],
        )

        self.assertIsNone(entry)
        self.assertFalse(is_legacy)

    def test_changed_pixabay_query_does_not_migrate_the_old_word_sentence_image(self):
        import hashlib

        old_query = "apple I eat an apple every day."
        old_hash = hashlib.sha256(old_query.casefold().encode("utf-8")).hexdigest()[:24]
        old_entry = {"src": "/images/words/old-apple.jpg", "searchQuery": old_query}
        manifest = {f"query:{old_hash}": old_entry}

        entry, is_legacy = find_legacy_image_entry(
            manifest,
            "a1_001",
            "pear green fruit",
            [old_query],
            allow_legacy=False,
        )

        self.assertIsNone(entry)
        self.assertFalse(is_legacy)


if __name__ == "__main__":
    unittest.main()
