import unittest
from generate import normalize, read, ROOT


class Catalog(unittest.TestCase):
    def test_pronunciation(self):
        dictionary = read(ROOT / "ru.json")
        self.assertEqual(normalize("Шах, мат, рокировка! 2 угрозы.", "ru", dictionary),
                         "ша́х, ма́т, рокиро́вка! две угрозы.")
        self.assertEqual(normalize("0-0-0, 21 ход", "ru", dictionary),
                         "длинная рокиро́вка, двадцать один ход")
        self.assertEqual(normalize("Check!", "en", dictionary), "Check!")

    def test_variants(self):
        for event, translations in read(ROOT / "lines.json").items():
            self.assertEqual(set(translations), {"en", "ru"})
            for variants in translations.values():
                self.assertTrue(4 <= len(set(variants)) <= 6, event)
                self.assertTrue(all(len(line) < 90 for line in variants))


if __name__ == "__main__":
    unittest.main()
