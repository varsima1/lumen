/**
 * SAMPLE DATA for development. Brands other than the company's own line are fictional, and no price,
 * specification or approval below describes a real product.
 */
const L = (ka, en, ru) => ({ ka, en, ru });
const NOTE = L(
  'სადემონსტრაციო პროდუქტი. მონაცემები გამოგონილია და მხოლოდ საიტის ფუნქციების საჩვენებლადაა.',
  'Demonstration product. The data is invented and only shows how the website works.',
  'Демонстрационный товар. Данные вымышлены и только показывают работу сайта.',
);

export const BRANDS = [
  {
    name: 'Lumen Pro',
    slug: 'lumen-pro',
    country: 'Georgia',
    featured: true,
    description: L('სადემონსტრაციო ბრენდი.', 'Demonstration brand.', 'Демонстрационный бренд.'),
  },
  ...[
    ['Nordvik', 'Norway'],
    ['Kartex', 'Germany'],
    ['Brevio', 'Italy'],
    ['Voltera', 'Austria'],
    ['Aerlo', 'Sweden'],
  ].map(([name, country], index) => ({
    name,
    slug: name.toLowerCase(),
    country,
    featured: index < 4,
    order: index + 1,
    description: L(
      'გამოგონილი ბრენდი დემონსტრაციისთვის.',
      'Fictional brand for demonstration.',
      'Вымышленный бренд для демонстрации.',
    ),
  })),
];

const claims = (...standards) => standards.map((standard) => ({ standard, level: 'claims' }));
const approved = (standard) => ({
  standard,
  level: 'approved',
  reference: 'SAMPLE: replace with the certificate number',
});
const attrs = (values) => Object.entries(values).map(([key, value]) => ({ key, value }));
const oilName = (brand, grade, size) =>
  L(
    `${brand} ${grade} ძრავის ზეთი ${size}`,
    `${brand} ${grade} engine oil ${size}`,
    `${brand} ${grade} моторное масло ${size}`,
  );
const product = (sku, brand, category, name, price, art, extra = {}) => ({
  sku,
  brand,
  category,
  name,
  priceTetri: Math.round(price * 100),
  art,
  shortDescription: NOTE,
  description: NOTE,
  ...extra,
});

const oil = (
  sku,
  brand,
  line,
  grade,
  size,
  price,
  { color, accent, api = ['SP'], acea = ['C3'], approvals, base = 'full_synthetic', ...extra } = {},
) =>
  product(
    sku,
    brand,
    'engine-oils',
    oilName(line, grade, `${size}L`),
    price,
    ['canister', { color, accent, title: grade, line: line.toUpperCase(), volume: `${size}L` }],
    {
      packageSize: `${size}L`,
      attributes: attrs({ viscosity: grade, api, acea, base_type: base, volume: size }),
      approvals,
      ...extra,
    },
  );

export const PRODUCTS = [
  oil('OIL-5W30', 'Lumen Pro', 'Lumen Pro Synth', '5W-30', 5, 155, {
    approvals: [...claims('BMW Longlife-04', 'MB 229.51'), approved('API SP')],
    featured: true,
    oemNumbers: ['SAMPLE-LL04-5W30'],
    salePrice: 139,
    trackStock: true,
    stock: 24,
    variants: [
      {
        name: L('5 ლიტრი', '5 litres', '5 литров'),
        sku: 'OIL-5W30-5L',
        packageSize: '5L',
        priceTetri: 15500,
        salePriceTetri: 13900,
      },
      { name: L('1 ლიტრი', '1 litre', '1 литр'), sku: 'OIL-5W30-1L', packageSize: '1L', priceTetri: 3600 },
    ],
  }),
  oil('OIL-0W20', 'Lumen Pro', 'Lumen Pro Eco', '0W-20', 4, 148, {
    accent: '#1f6f5c',
    acea: ['C5', 'C6'],
    approvals: claims('BMW Longlife-17 FE+', 'ILSAC GF-6A'),
    featured: true,
    trackStock: true,
    stock: 2,
  }),
  oil('NDV-5W40', 'Nordvik', 'Nordvik Fjord', '5W-40', 4, 124, {
    color: '#c9ccd0',
    accent: '#1c4a7a',
    api: ['SN', 'CF'],
    acea: ['A3/B4'],
    approvals: claims('MB 229.5', 'VW 502 00'),
  }),
  oil('NDV-10W40', 'Nordvik', 'Nordvik Tundra', '10W-40', 4, 78, {
    color: '#c9ccd0',
    accent: '#8a5a12',
    api: ['SN'],
    acea: ['A3/B4'],
    base: 'semi_synthetic',
    approvals: claims('MB 229.1'),
  }),
  oil('OIL-0W30', 'Lumen Pro', 'Lumen Pro Synth', '0W-30', 5, 172, {
    accent: '#d7141f',
    acea: ['C2', 'C3'],
    approvals: claims('VW 504 00', 'VW 507 00'),
  }),
  product(
    'FLD-ATF8',
    'Lumen Pro',
    'automatic-transmission-fluids',
    L('ATF Multi-Gear სინთეტიკური 1L', 'ATF Multi-Gear synthetic 1L', 'ATF Multi-Gear синтетическая 1L'),
    48,
    ['bottle', { title: 'ATF 8', line: 'LUMEN PRO', volume: '1L' }],
    {
      featured: true,
      packageSize: '1L',
      attributes: attrs({ transmission_type: ['automatic'], base_type: 'full_synthetic', volume: 1 }),
      approvals: claims('Dexron VI', 'ZF Lifeguard 8'),
    },
  ),
  product(
    'KTX-CVT',
    'Kartex',
    'automatic-transmission-fluids',
    L('Kartex CVT სითხე 1L', 'Kartex CVT fluid 1L', 'Kartex жидкость CVT 1L'),
    56,
    ['bottle', { color: '#d8d9da', accent: '#1f6f5c', title: 'CVT', line: 'KARTEX', volume: '1L' }],
    {
      packageSize: '1L',
      attributes: attrs({ transmission_type: ['cvt'], base_type: 'full_synthetic', volume: 1 }),
    },
  ),
  product(
    'GRO-75W90',
    'Nordvik',
    'gear-oils',
    L(
      'Nordvik 75W-90 რედუქტორის ზეთი 1L',
      'Nordvik 75W-90 gear oil 1L',
      'Nordvik 75W-90 редукторное масло 1L',
    ),
    42,
    ['bottle', { color: '#c9ccd0', accent: '#1c4a7a', title: '75W-90', line: 'NORDVIK', volume: '1L' }],
    { packageSize: '1L', attributes: attrs({ viscosity: '75W-90', api_gl: ['GL-5'], volume: 1 }) },
  ),
  product(
    'CLT-G12',
    'Lumen Pro',
    'antifreeze-coolant',
    L(
      'ანტიფრიზი G12++ კონცენტრატი 1.5L',
      'Antifreeze G12++ concentrate 1.5L',
      'Антифриз G12++ концентрат 1.5L',
    ),
    34,
    ['bottle', { color: '#5c2340', accent: '#d7141f', title: 'G12++', line: 'COOLANT', volume: '1.5L' }],
    {
      featured: true,
      packageSize: '1.5L',
      attributes: attrs({
        coolant_type: 'G12++',
        coolant_form: 'concentrate',
        freeze_protection: -37,
        volume: 1.5,
      }),
      approvals: claims('VW TL 774-G'),
    },
  ),
  product(
    'CLT-EV',
    'Kartex',
    'antifreeze-coolant',
    L(
      'Kartex გამაგრილებელი სითხე 5L',
      'Kartex ready-mix coolant 5L',
      'Kartex готовая охлаждающая жидкость 5L',
    ),
    62,
    ['canister', { color: '#d8d9da', accent: '#1c4a7a', title: 'G13', line: 'COOLANT', volume: '5L' }],
    {
      packageSize: '5L',
      attributes: attrs({ coolant_type: 'G13', coolant_form: 'ready', freeze_protection: -35, volume: 5 }),
    },
  ),
  product(
    'BRF-DOT4',
    'Brevio',
    'brake-fluids',
    L(
      'Brevio სამუხრუჭე სითხე DOT 4 LV 0.5L',
      'Brevio brake fluid DOT 4 LV 0.5L',
      'Brevio тормозная жидкость DOT 4 LV 0.5L',
    ),
    26,
    ['bottle', { color: '#d8b23a', accent: '#1d1f22', title: 'DOT 4', line: 'BREVIO', volume: '0.5L' }],
    { packageSize: '0.5L', attributes: attrs({ dot: 'DOT 4 LV', dry_boiling_point: 265, volume: 0.5 }) },
  ),
  product(
    'LUB-CHAIN',
    'Kartex',
    'lubricants-greases',
    L(
      'Kartex უნივერსალური სპრეი 400ml',
      'Kartex multi-purpose spray 400ml',
      'Kartex универсальная смазка 400ml',
    ),
    18,
    ['sprayCan', { title: 'MULTI', line: 'SPRAY', volume: '400 ml' }],
    { packageSize: '400ml' },
  ),
  product(
    'ADD-FUEL',
    'Kartex',
    'fuel-additives',
    L(
      'Kartex ინჟექტორის გამწმენდი 300ml',
      'Kartex injector cleaner 300ml',
      'Kartex очиститель форсунок 300ml',
    ),
    22,
    ['bottle', { color: '#1c4a7a', accent: '#d8b23a', title: 'CLEAN', line: 'INJECTOR', volume: '300ml' }],
    { packageSize: '300ml' },
  ),
  product(
    'FLT-409',
    'Lumen Pro',
    'oil-filters',
    L('ზეთის ფილტრი FLT-409', 'Oil filter FLT-409', 'Масляный фильтр FLT-409'),
    32,
    ['oilFilter', {}],
    {
      featured: true,
      attributes: attrs({ height_mm: 96, diameter_mm: 76 }),
      oemNumbers: ['SAMPLE-11427'],
      alternativeNumbers: ['AER-1142'],
      trackStock: true,
      stock: 40,
    },
  ),
  product(
    'AER-210',
    'Aerlo',
    'air-filters',
    L('Aerlo ჰაერის ფილტრი', 'Aerlo air filter', 'Aerlo воздушный фильтр'),
    45,
    ['panelFilter', {}],
    { oemNumbers: ['SAMPLE-13718'] },
  ),
  product(
    'AER-C88',
    'Aerlo',
    'cabin-filters',
    L('Aerlo სალონის ფილტრი ნახშირით', 'Aerlo cabin filter with carbon', 'Aerlo салонный фильтр с углём'),
    38,
    ['panelFilter', { media: '#5a6068', frame: '#e8e8e5' }],
    { featured: true, attributes: attrs({ activated_carbon: true }), salePrice: 32 },
  ),
  product(
    'BRK-882',
    'Brevio',
    'brake-pads',
    L(
      'წინა სამუხრუჭე ხუნდები, კერამიკული',
      'Front brake pads, ceramic',
      'Передние тормозные колодки, керамические',
    ),
    185,
    ['brakePads', {}],
    {
      featured: true,
      attributes: attrs({ position: 'front', compound: 'ceramic' }),
      oemNumbers: ['SAMPLE-34106'],
    },
  ),
  product(
    'BRK-540',
    'Brevio',
    'brake-discs',
    L('წინა სამუხრუჭე დისკი 330 მმ', 'Front brake disc 330 mm', 'Передний тормозной диск 330 мм'),
    236,
    ['brakeDisc', {}],
    {
      featured: true,
      attributes: attrs({ position: 'front', diameter_mm: 330, ventilated: true }),
      salePrice: 210,
    },
  ),
  product(
    'IGN-IR7',
    'Voltera',
    'spark-plugs',
    L('Voltera ირიდიუმის სანთელი', 'Voltera iridium spark plug', 'Voltera иридиевая свеча'),
    29,
    ['sparkPlug', {}],
    { attributes: attrs({ electrode: 'Iridium' }) },
  ),
  product(
    'BAT-80AGM',
    'Voltera',
    'batteries',
    L('Voltera აკუმულატორი AGM 80Ah', 'Voltera AGM battery 80Ah', 'Voltera аккумулятор AGM 80Ah'),
    480,
    ['battery', { title: '80Ah', line: 'AGM 800A' }],
    {
      featured: true,
      attributes: attrs({ capacity_ah: 80, cold_cranking: 800, battery_type: 'AGM' }),
      availability: 'on_order',
    },
  ),
  product(
    'SUS-F20',
    'Kartex',
    'suspension',
    L('Kartex წინა ამორტიზატორი', 'Kartex front shock absorber', 'Kartex передний амортизатор'),
    260,
    ['shockAbsorber', {}],
    { attributes: attrs({ position: 'front' }) },
  ),
];

const engine = (name, code, fuel, displacementCc, powerKw, transmissions, drivetrains, extra = {}) => ({
  name,
  code,
  fuel,
  displacementCc,
  powerKw,
  transmissions,
  drivetrains,
  ...extra,
});
export const VEHICLES = [
  {
    make: 'BMW',
    aliases: ['ბმვ', 'бмв'],
    models: [
      {
        name: '3 Series',
        aliases: ['3-Series', '3 სერია', '3 серия'],
        generations: [
          {
            name: 'G20',
            code: 'G20',
            yearFrom: 2019,
            yearTo: null,
            engines: [
              engine('320i', 'B48', 'petrol', 1998, 135, ['automatic'], ['rwd', 'awd']),
              engine('330i', 'B48', 'petrol', 1998, 190, ['automatic'], ['rwd', 'awd']),
              engine('320d', 'B47', 'diesel', 1995, 140, ['manual', 'automatic'], ['rwd', 'awd']),
              engine('330e', 'B48', 'plugin_hybrid', 1998, 215, ['automatic'], ['rwd', 'awd']),
            ],
          },
        ],
      },
      {
        name: 'X5',
        aliases: [],
        generations: [
          {
            name: 'G05',
            code: 'G05',
            yearFrom: 2018,
            yearTo: null,
            engines: [
              engine('xDrive40i', 'B58', 'petrol', 2998, 250, ['automatic'], ['awd']),
              engine('xDrive30d', 'B57', 'diesel', 2993, 195, ['automatic'], ['awd']),
            ],
          },
        ],
      },
    ],
  },
  {
    make: 'Mercedes-Benz',
    aliases: ['Mercedes', 'მერსედესი', 'мерседес'],
    models: [
      {
        name: 'C-Class',
        aliases: ['C Class', 'C კლასი', 'C класс'],
        generations: [
          {
            name: 'W205',
            code: 'W205',
            yearFrom: 2014,
            yearTo: 2021,
            engines: [
              engine('C 200', 'M274', 'petrol', 1991, 135, ['manual', 'automatic'], ['rwd', 'awd']),
              engine('C 220 d', 'OM654', 'diesel', 1950, 143, ['manual', 'automatic'], ['rwd', 'awd']),
            ],
          },
        ],
      },
    ],
  },
  {
    make: 'Toyota',
    aliases: ['ტოიოტა', 'тойота'],
    models: [
      {
        name: 'Camry',
        aliases: ['კამრი', 'камри'],
        generations: [
          {
            name: 'XV70',
            code: 'XV70',
            yearFrom: 2017,
            yearTo: null,
            engines: [
              engine('2.5', 'A25A-FKS', 'petrol', 2487, 151, ['automatic'], ['fwd']),
              engine('2.5 Hybrid', 'A25A-FXS', 'hybrid', 2487, 160, ['cvt'], ['fwd']),
            ],
          },
        ],
      },
    ],
  },
  {
    make: 'Volkswagen',
    aliases: ['VW', 'ფოლცვაგენი', 'фольксваген'],
    models: [
      {
        name: 'Golf',
        aliases: ['გოლფი', 'гольф'],
        generations: [
          {
            name: 'Mk7',
            code: '5G',
            yearFrom: 2012,
            yearTo: 2020,
            engines: [
              engine('1.4 TSI', 'EA211', 'petrol', 1395, 92, ['manual', 'dct'], ['fwd']),
              engine('2.0 TDI', 'EA288', 'diesel', 1968, 110, ['manual', 'dct'], ['fwd', 'awd']),
            ],
          },
        ],
      },
    ],
  },
  {
    make: 'Tesla',
    aliases: ['ტესლა', 'тесла'],
    models: [
      {
        name: 'Model 3',
        aliases: [],
        generations: [
          {
            name: 'Model 3',
            code: '',
            yearFrom: 2017,
            yearTo: null,
            engines: [engine('Long Range AWD', '', 'electric', null, 324, ['single_speed'], ['awd'])],
          },
        ],
      },
    ],
  },
];

/** [sku, generation, engine or null for every engine, status, extra] */
export const COMPATIBILITY = [
  ['OIL-0W20', 'G20', '330i', 'verified'],
  ['OIL-0W20', 'G20', '320i', 'verified'],
  ['OIL-5W30', 'G20', '320d', 'verified'],
  ['OIL-5W30', 'G20', '330i', 'needs_info'],
  ['NDV-10W40', 'G20', '330i', 'incompatible'],
  ['FLT-409', 'G20', '330i', 'verified'],
  ['FLT-409', 'G20', '320i', 'verified'],
  ['AER-210', 'G20', '330i', 'verified'],
  ['AER-C88', 'G20', null, 'verified'],
  ['BRK-882', 'G20', '330i', 'verified', { drivetrains: ['rwd'] }],
  ['BRK-540', 'G20', '330i', 'verified', { drivetrains: ['rwd'] }],
  ['CLT-G12', 'G20', null, 'verified'],
  ['BRF-DOT4', 'G20', null, 'verified'],
  ['FLD-ATF8', 'G20', null, 'verified', { transmissions: ['automatic'] }],
  ['OIL-0W30', 'G05', 'xDrive40i', 'verified'],
  ['OIL-5W30', 'G05', 'xDrive30d', 'verified'],
  ['AER-C88', 'G05', null, 'verified'],
  ['CLT-G12', 'G05', null, 'verified'],
  ['NDV-5W40', 'W205', 'C 200', 'verified'],
  ['OIL-5W30', 'W205', 'C 220 d', 'verified'],
  ['CLT-G12', 'W205', null, 'verified'],
  ['FLT-409', 'W205', 'C 200', 'verified'],
  ['BRF-DOT4', 'W205', null, 'verified'],
  ['OIL-0W20', 'XV70', '2.5', 'verified'],
  ['OIL-0W20', 'XV70', '2.5 Hybrid', 'verified'],
  ['FLT-409', 'XV70', '2.5', 'verified'],
  ['AER-210', 'XV70', '2.5', 'verified'],
  ['KTX-CVT', 'XV70', '2.5 Hybrid', 'verified'],
  ['OIL-0W30', 'Mk7', '2.0 TDI', 'verified'],
  ['NDV-5W40', 'Mk7', '1.4 TSI', 'verified'],
  ['CLT-G12', 'Mk7', null, 'verified'],
  ['CLT-EV', 'Model 3', 'Long Range AWD', 'verified'],
  ['BRF-DOT4', 'Model 3', 'Long Range AWD', 'verified'],
  ['AER-C88', 'Model 3', 'Long Range AWD', 'verified'],
  ['BRK-882', 'Model 3', 'Long Range AWD', 'verified'],
];

const sampleValue = (value) => L(`ნიმუში: ${value}`, `Sample: ${value}`, `Образец: ${value}`);
export const SPECIFICATIONS = [
  ['G20', '330i', 'oil_viscosity', '0W-20'],
  ['G20', '330i', 'oil_capacity', '5.0 L'],
  ['G20', '330i', 'coolant', 'G12++'],
  ['G20', '330i', 'service_interval', '15 000 km / 12'],
  ['XV70', '2.5', 'oil_viscosity', '0W-20'],
  ['XV70', '2.5', 'oil_capacity', '4.5 L'],
  ['Model 3', 'Long Range AWD', 'coolant', 'G13'],
].map(([generation, engineName, type, value]) => ({
  generation,
  engine: engineName,
  type,
  value: sampleValue(value),
}));

export const POSTS = [
  {
    kind: 'guide',
    slug: 'engine-oil-viscosity',
    title: L(
      'როგორ წავიკითხოთ ზეთის სიბლანტე',
      'How to read engine oil viscosity',
      'Как читать вязкость моторного масла',
    ),
    excerpt: L(
      'რას ნიშნავს 5W-30 და რატომ არ უნდა შევარჩიოთ ზეთი მხოლოდ ციფრებით.',
      'What 5W-30 means, and why the numbers alone are not enough to choose an oil.',
      'Что означает 5W-30 и почему одних цифр для выбора масла недостаточно.',
    ),
    body: L(
      '## ორი ციფრი, ორი პირობა\n\nპირველი ციფრი და ასო **W** აღწერს ზეთის ქცევას სიცივეში. რაც უფრო დაბალია ციფრი, მით უფრო ადვილად მოძრაობს ზეთი ცივი გაშვებისას.\n\nმეორე ციფრი აღწერს სიბლანტეს ძრავის სამუშაო ტემპერატურაზე.\n\n## რა არის კიდევ მნიშვნელოვანი\n\n- მწარმოებლის დაშვება (მაგალითად, BMW Longlife ან MB 229)\n- ACEA და API კლასი\n- DPF ფილტრის არსებობა\n\nყოველთვის შეამოწმეთ ავტომობილის ინსტრუქცია.',
      '## Two numbers, two conditions\n\nThe first number with the letter **W** describes cold behaviour. The lower it is, the more easily the oil flows during a cold start.\n\nThe second number describes viscosity at operating temperature.\n\n## What else matters\n\n- The manufacturer approval, such as BMW Longlife or MB 229\n- The ACEA and API class\n- Whether the car has a particulate filter\n\nAlways check the owner’s manual.',
      '## Два числа, два условия\n\nПервое число с буквой **W** описывает поведение масла на холоде. Чем оно ниже, тем легче масло течёт при холодном пуске.\n\nВторое число описывает вязкость при рабочей температуре.\n\n## Что ещё важно\n\n- Допуск производителя, например BMW Longlife или MB 229\n- Класс ACEA и API\n- Наличие сажевого фильтра\n\nВсегда проверяйте руководство по эксплуатации.',
    ),
  },
  {
    kind: 'guide',
    slug: 'brake-wear-signs',
    title: L('ხუნდების ცვეთის ნიშნები', 'Signs of worn brake pads', 'Признаки износа колодок'),
    excerpt: L(
      'ხმა, ვიბრაცია და პედლის სვლა: რას მივაქციოთ ყურადღება.',
      'Noise, vibration and pedal travel: what to watch for.',
      'Звук, вибрация и ход педали: на что обратить внимание.',
    ),
    body: L(
      '## როდის უნდა შემოწმდეს მუხრუჭები\n\n- დამუხრუჭებისას ისმის ჭრიალი ან ხახუნი\n- საჭე ან პედალი ვიბრირებს\n- პედლის სვლა გაიზარდა\n- აინთო გამაფრთხილებელი ნათურა\n\nთუ ერთ-ერთი ნიშანი შეამჩნიეთ, შემოწმება არ გადადოთ.',
      '## When to have the brakes checked\n\n- Squealing or grinding when braking\n- Vibration in the steering wheel or pedal\n- Longer pedal travel\n- A warning light\n\nIf you notice any of these, do not put off an inspection.',
      '## Когда проверить тормоза\n\n- Скрип или скрежет при торможении\n- Вибрация руля или педали\n- Увеличенный ход педали\n- Загорелась контрольная лампа\n\nЕсли заметили один из признаков, не откладывайте проверку.',
    ),
  },
  {
    kind: 'article',
    slug: 'winter-checklist',
    title: L(
      'მოამზადეთ ავტომობილი ზამთრისთვის',
      'Get your car ready for winter',
      'Подготовьте автомобиль к зиме',
    ),
    excerpt: L(
      'აკუმულატორი, ანტიფრიზი და საბურავები: მოკლე სია ყინვებამდე.',
      'Battery, antifreeze and tyres: a short list before the frost.',
      'Аккумулятор, антифриз и шины: короткий список до морозов.',
    ),
    body: L(
      '## რა შევამოწმოთ\n\n1. აკუმულატორის მუხტი და გაშვების დენი\n2. ანტიფრიზის დონე და გაყინვის ტემპერატურა\n3. საბურავების მდგომარეობა და წნევა\n4. მინის საწმენდი სითხე',
      '## What to check\n\n1. Battery charge and cranking current\n2. Antifreeze level and freezing point\n3. Tyre condition and pressure\n4. Screenwash',
      '## Что проверить\n\n1. Заряд аккумулятора и пусковой ток\n2. Уровень антифриза и температуру замерзания\n3. Состояние шин и давление\n4. Жидкость омывателя',
    ),
  },
];

export const OFFERS = [
  {
    title: L('მუხრუჭების კომპლექტი', 'Brake set', 'Тормозной комплект'),
    description: L(
      'სადემონსტრაციო აქცია: ხუნდები და დისკები ერთად.',
      'Demonstration offer: pads and discs together.',
      'Демонстрационная акция: колодки и диски вместе.',
    ),
    skus: ['BRK-882', 'BRK-540'],
  },
  {
    title: L('ზეთი და ფილტრი', 'Oil and filter', 'Масло и фильтр'),
    description: L(
      'სადემონსტრაციო აქცია ძრავის ზეთსა და ფილტრზე.',
      'Demonstration offer on engine oil and a filter.',
      'Демонстрационная акция на масло и фильтр.',
    ),
    skus: ['OIL-5W30', 'FLT-409'],
  },
];

export const LOCATION = {
  title: L('Lumen Automotive (ნიმუში)', 'Lumen Automotive (sample)', 'Lumen Automotive (образец)'),
  address: L(
    'კოტე აფხაზის ქ. 24, თბილისი (ნიმუში)',
    '24 Kote Afkhazi St, Tbilisi (sample)',
    'ул. Котэ Афхази 24, Тбилиси (образец)',
  ),
  phone: '+995 32 200 00 00',
  email: 'service@example.com',
  primary: true,
};
