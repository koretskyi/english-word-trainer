import unittest
from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from image_cache import build_image_cache_identity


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


if __name__ == "__main__":
    unittest.main()
