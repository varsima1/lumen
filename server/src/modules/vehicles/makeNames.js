/**
 * Common spellings of manufacturers that follow neither the alphabet nor the sound of the name. They
 * only help to find a manufacturer that is in the catalog; administrators add more as aliases.
 */
import { slugify } from '@lumen/server-core/common/text';

const SPELLINGS = {
  bmw: ['ბემვე', 'ბეემვე', 'бэмвэ'],
  'mercedes-benz': ['mb', 'merc', 'мерс', 'მერსი'],
  mercedes: ['mb', 'merc', 'мерс', 'მერსი'],
  volkswagen: ['vw', 'фольксваген', 'ფოლკსვაგენი', 'ფოლცვაგენი'],
  hyundai: ['хендай', 'хёндэ', 'ჰიუნდაი', 'ჰუნდაი'],
  renault: ['рено', 'რენო'],
  peugeot: ['пежо', 'პეჟო'],
  citroen: ['ситроен', 'სიტროენი'],
  chevrolet: ['chevy', 'шевроле', 'შევროლე'],
  porsche: ['порше', 'პორშე'],
  jaguar: ['ягуар', 'იაგუარი'],
  'land-rover': ['лендровер', 'ლენდროვერი'],
  subaru: ['субару', 'სუბარუ'],
  ssangyong: ['санйонг', 'სანგიონგი'],
  daewoo: ['дэу', 'დეუ'],
  lada: ['ваз', 'жигули', 'ვაზი'],
};

export const knownSpellings = (name) => SPELLINGS[slugify(name)] ?? [];
