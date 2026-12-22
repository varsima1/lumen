/** Initial category tree with category-specific attribute schemas. Administrators can change all of it. */
const L = (ka, en, ru) => ({ ka, en, ru });
const COMBUSTION = ['petrol', 'diesel', 'lpg', 'hybrid', 'plugin_hybrid'];
const SPARK = ['petrol', 'lpg', 'hybrid', 'plugin_hybrid'];

const options = (...values) =>
  values.map((value) => (typeof value === 'string' ? { value, label: L('', '', '') } : value));
const select = (key, label, values, extra) => ({
  key,
  label,
  type: 'select',
  options: options(...values),
  ...extra,
});
const multi = (key, label, values) => ({ key, label, type: 'multiselect', options: options(...values) });
const number = (key, label, unit) => ({ key, label, type: 'number', unit });

const baseType = select('base_type', L('ზეთის ტიპი', 'Oil type', 'Тип масла'), [
  { value: 'full_synthetic', label: L('სინთეტიკური', 'Fully synthetic', 'Синтетическое') },
  { value: 'semi_synthetic', label: L('ნახევრად სინთეტიკური', 'Semi-synthetic', 'Полусинтетическое') },
  { value: 'mineral', label: L('მინერალური', 'Mineral', 'Минеральное') },
]);
const volume = number('volume', L('მოცულობა', 'Volume', 'Объём'), 'L');
const position = select('position', L('პოზიცია', 'Position', 'Расположение'), [
  { value: 'front', label: L('წინა', 'Front', 'Передние') },
  { value: 'rear', label: L('უკანა', 'Rear', 'Задние') },
]);
const pourPoint = number(
  'pour_point',
  L('გამყარების ტემპერატურა', 'Pour point', 'Температура застывания'),
  '°C',
);
const dimensions = [
  number('height_mm', L('სიმაღლე', 'Height', 'Высота'), 'mm'),
  number('diameter_mm', L('დიამეტრი', 'Diameter', 'Диаметр'), 'mm'),
];

const category = (slug, icon, name, extra = {}) => ({ slug, icon, name, ...extra });

export const TAXONOMY = [
  category('oils-fluids', 'droplets', L('ზეთები და სითხეები', 'Oils & fluids', 'Масла и жидкости'), {
    featured: true,
    children: [
      category('engine-oils', 'droplet', L('ძრავის ზეთები', 'Engine oils', 'Моторные масла'), {
        featured: true,
        powertrains: COMBUSTION,
        attributes: [
          select(
            'viscosity',
            L('სიბლანტე SAE', 'SAE viscosity', 'Вязкость SAE'),
            ['0W-16', '0W-20', '0W-30', '0W-40', '5W-20', '5W-30', '5W-40', '10W-40', '10W-60', '15W-40'],
            { required: true },
          ),
          multi('api', L('API კლასი', 'API class', 'Класс API'), [
            'SN',
            'SN Plus',
            'SP',
            'CF',
            'CI-4',
            'CK-4',
          ]),
          multi('acea', L('ACEA კლასი', 'ACEA class', 'Класс ACEA'), [
            'A3/B4',
            'A5/B5',
            'C2',
            'C3',
            'C5',
            'C6',
            'E7',
          ]),
          baseType,
          volume,
          number('flash_point', L('აალების ტემპერატურა', 'Flash point', 'Температура вспышки'), '°C'),
          pourPoint,
        ],
      }),
      category(
        'transmission-oils',
        'cog',
        L('ტრანსმისიის ზეთები', 'Transmission oils', 'Трансмиссионные масла'),
        {
          powertrains: COMBUSTION,
          attributes: [
            select('viscosity', L('სიბლანტე SAE', 'SAE viscosity', 'Вязкость SAE'), [
              '70W-75',
              '75W',
              '75W-80',
              '75W-90',
              '80W-90',
            ]),
            multi('api_gl', L('API GL კლასი', 'API GL class', 'Класс API GL'), ['GL-4', 'GL-5']),
            baseType,
            volume,
          ],
        },
      ),
      category(
        'automatic-transmission-fluids',
        'settings-2',
        L('ავტომატური კოლოფის სითხეები (ATF)', 'Automatic transmission fluids', 'Жидкости для АКПП (ATF)'),
        {
          featured: true,
          powertrains: COMBUSTION,
          attributes: [
            multi('transmission_type', L('კოლოფის ტიპი', 'Transmission type', 'Тип коробки'), [
              { value: 'automatic', label: L('ავტომატური', 'Automatic', 'Автоматическая') },
              { value: 'dct', label: L('რობოტიზებული (DCT)', 'Dual-clutch (DCT)', 'Роботизированная (DCT)') },
              { value: 'cvt', label: L('ვარიატორი (CVT)', 'CVT', 'Вариатор (CVT)') },
            ]),
            baseType,
            volume,
            pourPoint,
          ],
        },
      ),
      category('gear-oils', 'cog', L('რედუქტორის ზეთები', 'Gear oils', 'Редукторные масла'), {
        attributes: [
          select('viscosity', L('სიბლანტე SAE', 'SAE viscosity', 'Вязкость SAE'), [
            '75W-85',
            '75W-90',
            '75W-140',
            '80W-90',
            '85W-140',
          ]),
          multi('api_gl', L('API GL კლასი', 'API GL class', 'Класс API GL'), ['GL-4', 'GL-5']),
          volume,
        ],
      }),
      category(
        'antifreeze-coolant',
        'thermometer-snowflake',
        L('ანტიფრიზი და გამაგრილებელი სითხე', 'Antifreeze & coolant', 'Антифриз и охлаждающая жидкость'),
        {
          featured: true,
          attributes: [
            select('coolant_type', L('ტიპი', 'Type', 'Тип'), [
              'G11',
              'G12+',
              'G12++',
              'G13',
              'P-HOAT',
              'Si-OAT',
            ]),
            select('coolant_form', L('ფორმა', 'Form', 'Форма'), [
              { value: 'concentrate', label: L('კონცენტრატი', 'Concentrate', 'Концентрат') },
              { value: 'ready', label: L('მზა სითხე', 'Ready to use', 'Готовая жидкость') },
            ]),
            number(
              'freeze_protection',
              L('დაცვა გაყინვისგან', 'Freeze protection', 'Защита от замерзания'),
              '°C',
            ),
            volume,
          ],
        },
      ),
      category('brake-fluids', 'disc-3', L('სამუხრუჭე სითხეები', 'Brake fluids', 'Тормозные жидкости'), {
        attributes: [
          select('dot', L('DOT კლასი', 'DOT class', 'Класс DOT'), ['DOT 3', 'DOT 4', 'DOT 4 LV', 'DOT 5.1']),
          number(
            'dry_boiling_point',
            L('მშრალი დუღილის ტემპ.', 'Dry boiling point', 'Сухая температура кипения'),
            '°C',
          ),
          volume,
        ],
      }),
      category(
        'power-steering-fluids',
        'circle-gauge',
        L('ჰიდროგამაძლიერებლის სითხეები', 'Power steering fluids', 'Жидкости для ГУР'),
        { powertrains: COMBUSTION, attributes: [baseType, volume] },
      ),
      category('lubricants-greases', 'spray-can', L('საპოხი მასალები', 'Lubricants & greases', 'Смазки'), {
        requiresCompatibility: false,
      }),
      category('fuel-additives', 'fuel', L('საწვავის დანამატები', 'Fuel additives', 'Присадки в топливо'), {
        powertrains: COMBUSTION,
        requiresCompatibility: false,
      }),
      category('oil-additives', 'flask-conical', L('ზეთის დანამატები', 'Oil additives', 'Присадки в масло'), {
        powertrains: COMBUSTION,
        requiresCompatibility: false,
      }),
    ],
  }),
  category('filters', 'filter', L('ფილტრები', 'Filters', 'Фильтры'), {
    featured: true,
    children: [
      category('oil-filters', 'filter', L('ზეთის ფილტრები', 'Oil filters', 'Масляные фильтры'), {
        featured: true,
        powertrains: COMBUSTION,
        attributes: dimensions,
      }),
      category('air-filters', 'wind', L('ჰაერის ფილტრები', 'Air filters', 'Воздушные фильтры'), {
        powertrains: COMBUSTION,
      }),
      category('cabin-filters', 'fan', L('სალონის ფილტრები', 'Cabin filters', 'Салонные фильтры'), {
        attributes: [
          {
            key: 'activated_carbon',
            label: L('აქტივირებული ნახშირი', 'Activated carbon', 'Активированный уголь'),
            type: 'boolean',
          },
        ],
      }),
      category('fuel-filters', 'fuel', L('საწვავის ფილტრები', 'Fuel filters', 'Топливные фильтры'), {
        powertrains: COMBUSTION,
      }),
    ],
  }),
  category('brakes', 'disc-3', L('სამუხრუჭე სისტემა', 'Brakes', 'Тормозная система'), {
    featured: true,
    children: [
      category(
        'brake-pads',
        'rectangle-horizontal',
        L('სამუხრუჭე ხუნდები', 'Brake pads', 'Тормозные колодки'),
        {
          featured: true,
          attributes: [
            position,
            select('compound', L('მასალა', 'Compound', 'Материал'), [
              { value: 'ceramic', label: L('კერამიკული', 'Ceramic', 'Керамические') },
              { value: 'low_metallic', label: L('ნახევრად მეტალური', 'Low-metallic', 'Полуметаллические') },
            ]),
          ],
        },
      ),
      category('brake-discs', 'disc-3', L('სამუხრუჭე დისკები', 'Brake discs', 'Тормозные диски'), {
        featured: true,
        attributes: [
          position,
          number('diameter_mm', L('დიამეტრი', 'Diameter', 'Диаметр'), 'mm'),
          { key: 'ventilated', label: L('ვენტილირებადი', 'Ventilated', 'Вентилируемые'), type: 'boolean' },
        ],
      }),
    ],
  }),
  category(
    'ignition-electrical',
    'zap',
    L('ანთება და ელექტრობა', 'Ignition & electrical', 'Зажигание и электрика'),
    {
      children: [
        category('spark-plugs', 'zap', L('სანთლები', 'Spark plugs', 'Свечи зажигания'), {
          powertrains: SPARK,
          attributes: [
            select('electrode', L('ელექტროდი', 'Electrode', 'Электрод'), ['Iridium', 'Platinum', 'Nickel']),
          ],
        }),
        category('batteries', 'battery-charging', L('აკუმულატორები', 'Batteries', 'Аккумуляторы'), {
          attributes: [
            number('capacity_ah', L('ტევადობა', 'Capacity', 'Ёмкость'), 'Ah'),
            number('cold_cranking', L('გაშვების დენი', 'Cold cranking current', 'Пусковой ток'), 'A'),
            select('battery_type', L('ტიპი', 'Type', 'Тип'), ['AGM', 'EFB', 'SLI']),
          ],
        }),
      ],
    },
  ),
  category('suspension', 'move-vertical', L('სავალი ნაწილი', 'Suspension components', 'Подвеска'), {
    featured: true,
    attributes: [position],
  }),
  category('accessories', 'sparkles', L('აქსესუარები', 'Automotive accessories', 'Автоаксессуары'), {
    requiresCompatibility: false,
  }),
  category('other-parts', 'package', L('სხვა ნაწილები', 'Other spare parts', 'Другие запчасти')),
];
