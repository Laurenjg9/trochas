"""python -m unittest discover tests"""
import copy
import json
import unittest

from guia.datos import VIAJES, errores, todos


class Datos(unittest.TestCase):
    def setUp(self):
        self.viajes = todos()

    def test_viajes_validos(self):
        self.assertTrue(self.viajes)
        for viaje in self.viajes:
            self.assertEqual(errores(viaje), [])

    def test_detecta_parada_inexistente_y_franja_invertida(self):
        malo = copy.deepcopy(self.viajes[0])
        malo["planes"][0]["dias"][1]["paradas"].append("no-existe")
        malo["lugares"][0]["horario"] = {"vie": [["18:00", "09:00"]]}
        self.assertEqual(len(errores(malo)), 2)

    def test_cada_lugar_con_punto_tiene_distancias(self):
        for viaje in self.viajes:
            matriz = json.loads((VIAJES / viaje["slug"] / "distancias.json").read_text(encoding="utf-8"))["matriz"]
            for lugar in viaje["lugares"]:
                if lugar["punto"]:
                    self.assertIn(lugar["id"], matriz)

    def test_direccion_exacta_no_se_publica(self):
        for viaje in self.viajes:
            self.assertNotIn("#", viaje["hospedaje"]["zona"])


if __name__ == "__main__":
    unittest.main()
