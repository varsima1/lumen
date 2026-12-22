/** Neutral starting content for the built-in pages. Everything here is editable in the admin panel. */
const L = (ka, en, ru) => ({ ka, en, ru });
const block = (type, data = {}) => ({
  id: `${type}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  visible: true,
  data,
});

export const SERVICES = [
  [
    'oil-change',
    'droplet',
    45,
    L('ზეთის შეცვლა', 'Oil change', 'Замена масла'),
    L(
      'ძრავის ზეთისა და ზეთის ფილტრის შეცვლა მწარმოებლის სპეციფიკაციით.',
      'Engine oil and oil filter replacement to the manufacturer specification.',
      'Замена моторного масла и фильтра по спецификации производителя.',
    ),
  ],
  [
    'filter-replacement',
    'filter',
    30,
    L('ფილტრების შეცვლა', 'Filter replacement', 'Замена фильтров'),
    L(
      'ჰაერის, სალონისა და საწვავის ფილტრების შემოწმება და შეცვლა.',
      'Inspection and replacement of air, cabin and fuel filters.',
      'Проверка и замена воздушного, салонного и топливного фильтров.',
    ),
  ],
  [
    'vehicle-diagnostics',
    'scan-line',
    60,
    L('კომპიუტერული დიაგნოსტიკა', 'Vehicle diagnostics', 'Компьютерная диагностика'),
    L(
      'ელექტრონული სისტემების სკანირება, შეცდომების ანალიზი და გასაგები რეკომენდაციები.',
      'Electronic system scan, fault analysis and clear recommendations.',
      'Сканирование электронных систем, анализ ошибок и понятные рекомендации.',
    ),
  ],
  [
    'scheduled-maintenance',
    'clipboard-check',
    120,
    L('გეგმური ტექმომსახურება', 'Scheduled maintenance', 'Плановое ТО'),
    L(
      'მწარმოებლის რეგლამენტით განსაზღვრული სამუშაოები ერთ ვიზიტში.',
      'The work your service schedule calls for, in a single visit.',
      'Работы по регламенту производителя за один визит.',
    ),
  ],
  [
    'brake-service',
    'disc-3',
    90,
    L('მუხრუჭების სერვისი', 'Brake service', 'Обслуживание тормозов'),
    L(
      'ხუნდების, დისკებისა და სუპორტების შემოწმება, მონტაჟი და სითხის შეცვლა.',
      'Pad, disc and caliper inspection, fitting and brake fluid replacement.',
      'Проверка и установка колодок, дисков, суппортов, замена жидкости.',
    ),
  ],
  [
    'suspension-inspection',
    'move-vertical',
    60,
    L('სავალი ნაწილის შემოწმება', 'Suspension inspection', 'Проверка подвески'),
    L(
      'ამორტიზატორების, სახსრებისა და საყრდენების დეტალური შემოწმება.',
      'Detailed check of shock absorbers, joints and bushings.',
      'Детальная проверка амортизаторов, шарниров и сайлентблоков.',
    ),
  ],
  [
    'transmission-fluid-service',
    'cog',
    120,
    L('კოლოფის სითხის შეცვლა', 'Transmission fluid service', 'Замена масла в коробке'),
    L(
      'ავტომატური, რობოტიზებული და მექანიკური კოლოფების სითხის მომსახურება.',
      'Fluid service for automatic, dual-clutch and manual gearboxes.',
      'Обслуживание автоматических, роботизированных и механических коробок.',
    ),
  ],
  [
    'cooling-system-service',
    'thermometer-snowflake',
    60,
    L('გაგრილების სისტემის სერვისი', 'Cooling system service', 'Обслуживание системы охлаждения'),
    L(
      'სისტემის ჰერმეტულობის შემოწმება და გამაგრილებელი სითხის შეცვლა.',
      'Leak test and coolant replacement.',
      'Проверка герметичности и замена охлаждающей жидкости.',
    ),
  ],
].map(([slug, icon, durationMinutes, name, summary], index) => ({
  slug: L(slug, slug, slug),
  icon,
  durationMinutes,
  name,
  summary,
  order: index,
  featured: index < 6,
  status: 'published',
}));

const homeSections = [
  block('hero', {
    title: L(
      'სწორი ზეთი და ნაწილი თქვენი ავტომობილისთვის',
      'The right oil and parts for your exact car',
      'Масло и запчасти точно для вашего автомобиля',
    ),
    subtitle: L(
      'აირჩიეთ ავტომობილი და ნახეთ პროდუქტები, რომელთა თავსებადობაც დოკუმენტურად არის დადასტურებული.',
      'Choose your vehicle and see products whose fit is backed by documented evidence.',
      'Выберите автомобиль и посмотрите товары, совместимость которых подтверждена документально.',
    ),
    buttonLabel: L('კატალოგის ნახვა', 'Browse the catalog', 'Открыть каталог'),
    buttonLink: '/products',
    secondaryLabel: L('სერვისზე ჩაწერა', 'Book a service', 'Записаться на сервис'),
    secondaryLink: '/booking',
    showFinder: true,
  }),
  block('categories', { title: L('რას ეძებთ?', 'What do you need?', 'Что вы ищете?'), limit: 8 }),
  block('featuredProducts', {
    title: L('რჩეული პროდუქტები', 'Featured products', 'Рекомендуемые товары'),
    buttonLabel: L('ყველა პროდუქტი', 'All products', 'Все товары'),
    buttonLink: '/products',
    limit: 8,
  }),
  block('features', {
    title: L(
      'როგორ ვადასტურებთ თავსებადობას',
      'How we confirm that a part fits',
      'Как мы подтверждаем совместимость',
    ),
    subtitle: L(
      'მარკისა და მოდელის დამთხვევა საკმარისი არ არის. თითოეულ დადასტურებას აქვს წყარო და თარიღი.',
      'A matching make and model is not enough. Every confirmation has a source and a date.',
      'Совпадения марки и модели недостаточно. У каждого подтверждения есть источник и дата.',
    ),
    items: [
      {
        icon: 'file-check-2',
        title: L('წყარო', 'Source', 'Источник'),
        text: L(
          'ჩანაწერი ეყრდნობა OEM სპეციფიკაციას ან მწარმოებლის კატალოგს.',
          'Each record refers to an OEM specification or a manufacturer catalog.',
          'Запись опирается на OEM-спецификацию или каталог производителя.',
        ),
      },
      {
        icon: 'badge-check',
        title: L('დაშვება თუ შესაბამისობა', 'Approved or claimed', 'Допуск или соответствие'),
        text: L(
          'ვაჩვენებთ, აქვს თუ არა ზეთს ოფიციალური დაშვება, თუ მხოლოდ მწარმოებელი აცხადებს შესაბამისობას.',
          'We show whether an oil holds a formal approval or its producer only claims to meet the standard.',
          'Мы показываем, есть ли у масла официальный допуск или соответствие лишь заявлено производителем.',
        ),
      },
      {
        icon: 'message-circle-question',
        title: L('კონსულტაცია', 'Consultation', 'Консультация'),
        text: L(
          'თუ დადასტურება არ გვაქვს, ამას პირდაპირ გეტყვით და სპეციალისტი დაგეხმარებათ.',
          'When we have no confirmation we say so, and a specialist helps you.',
          'Если подтверждения нет, мы прямо об этом скажем, а специалист поможет.',
        ),
      },
    ],
  }),
  block('services', {
    title: L('ავტოსერვისი', 'Workshop services', 'Автосервис'),
    buttonLabel: L('ყველა სერვისი', 'All services', 'Все услуги'),
    buttonLink: '/services',
    limit: 6,
  }),
  block('offers', {
    title: L('სპეციალური შეთავაზებები', 'Special offers', 'Специальные предложения'),
    limit: 3,
  }),
  block('brands', { title: L('ბრენდები', 'Brands', 'Бренды'), limit: 12 }),
  block('posts', {
    title: L('რჩევები და სტატიები', 'Guides and articles', 'Советы и статьи'),
    buttonLabel: L('ყველა სტატია', 'All articles', 'Все статьи'),
    buttonLink: '/blog',
    limit: 3,
  }),
];

const about = [
  block('richText', {
    body: L(
      'Lumen Automotive აერთიანებს ავტოსერვისს, ავტონაწილებსა და საპოხ მასალებს ერთ სივრცეში.\n\n## რას გთავაზობთ\n\n- ძრავის, ტრანსმისიისა და სხვა ტექნიკურ სითხეებს\n- ფილტრებს, მუხრუჭებსა და სავალი ნაწილის კომპონენტებს\n- დიაგნოსტიკასა და გეგმურ ტექმომსახურებას',
      'Lumen Automotive brings a workshop, spare parts and lubricants together in one place.\n\n## What we offer\n\n- Engine, transmission and other technical fluids\n- Filters, brakes and suspension components\n- Diagnostics and scheduled maintenance',
      'Lumen Automotive объединяет автосервис, запчасти и смазочные материалы в одном месте.\n\n## Что мы предлагаем\n\n- Моторные, трансмиссионные и другие технические жидкости\n- Фильтры, тормоза и детали подвески\n- Диагностику и плановое обслуживание',
    ),
  }),
  block('callToAction', {
    title: L('გჭირდებათ დახმარება შერჩევაში?', 'Need help choosing?', 'Нужна помощь с выбором?'),
    subtitle: L(
      'მოგვწერეთ და სპეციალისტი დაგიკავშირდებათ.',
      'Write to us and a specialist will get back to you.',
      'Напишите нам, и специалист свяжется с вами.',
    ),
    buttonLabel: L('კონტაქტი', 'Contact us', 'Связаться'),
    buttonLink: '/contact',
  }),
];

const privacy = [
  block('richText', {
    body: L(
      '## რა მონაცემებს ვიღებთ\n\nმოთხოვნის ან ჩაწერის გაგზავნისას ვინახავთ თქვენს სახელს, ტელეფონს, ელფოსტას (თუ მიუთითებთ), შეტყობინებასა და არჩეულ ავტომობილს.\n\n## რისთვის ვიყენებთ\n\nმხოლოდ თქვენს მოთხოვნაზე პასუხისა და ვიზიტის დაგეგმვისთვის.\n\n## რა ინახება ბრაუზერში\n\nრჩეულები, შედარება, მოთხოვნის სია, გარაჟი, ენა და თემა ინახება თქვენს მოწყობილობაზე. ანგარიშში შესვლისას გამოიყენება აუცილებელი სესიის ქუქი.\n\n## სტატისტიკა\n\nვითვლით მხოლოდ ჯამურ მაჩვენებლებს (მაგალითად, გვერდის ნახვებს) პირადი იდენტიფიკატორების გარეშე.\n\n## VIN კოდი\n\nVIN-ის გაშიფვრისას კოდი ეგზავნება გარე მონაცემთა წყაროს, რომელიც მითითებულია ძიების ფორმასთან.\n\n## თქვენი უფლებები\n\nშეგიძლიათ მოითხოვოთ თქვენი მონაცემების ნახვა, გასწორება ან წაშლა კონტაქტის გვერდიდან.',
      '## What we collect\n\nWhen you send an inquiry or booking we store your name, phone, e-mail (if given), message and selected vehicle.\n\n## Why\n\nOnly to answer your request and schedule your visit.\n\n## What stays in your browser\n\nFavorites, comparison, inquiry list, garage, language and theme are kept on your device. Signing in uses one essential session cookie.\n\n## Statistics\n\nWe count totals only, such as page views, without personal identifiers.\n\n## VIN\n\nDecoding a VIN sends it to the external data source named next to the search form.\n\n## Your rights\n\nUse the contact page to ask to see, correct or delete your data.',
      '## Какие данные мы собираем\n\nПри отправке запроса или записи мы сохраняем имя, телефон, эл. почту (если указана), сообщение и выбранный автомобиль.\n\n## Зачем\n\nТолько чтобы ответить на запрос и запланировать визит.\n\n## Что хранится в браузере\n\nИзбранное, сравнение, список запроса, гараж, язык и тема хранятся на вашем устройстве. Для входа используется один необходимый сессионный cookie.\n\n## Статистика\n\nМы считаем только суммарные показатели, например просмотры страниц, без личных идентификаторов.\n\n## VIN\n\nПри расшифровке VIN отправляется внешнему источнику данных, указанному рядом с формой.\n\n## Ваши права\n\nЧерез страницу контактов можно запросить просмотр, исправление или удаление данных.',
    ),
  }),
];

const terms = [
  block('richText', {
    body: L(
      '## მოთხოვნა არ არის შეკვეთა\n\nვებსაიტზე გადახდა არ ხდება. მოთხოვნის გაგზავნა არ არის დადასტურებული შესყიდვა და არ წარმოშობს გადახდის ვალდებულებას.\n\n## ფასები და მარაგი\n\nმითითებული ფასები საორიენტაციოა. საბოლოო ფასსა და ხელმისაწვდომობას ადასტურებს მენეჯერი.\n\n## თავსებადობა\n\nთავსებადობა დადასტურებულია მხოლოდ შესაბამისი სტატუსის შემთხვევაში. VIN კოდის გაშიფვრა თავსებადობის დადასტურება არ არის.\n\n## სერვისზე ჩაწერა\n\nვიზიტი დადასტურებულია მხოლოდ ჩვენი თანამშრომლის მიერ დადასტურების შემდეგ.',
      '## An inquiry is not an order\n\nNo payment is taken on this website. Sending an inquiry is not a confirmed purchase and creates no obligation to pay.\n\n## Prices and stock\n\nPrices are indicative. A manager confirms the final price and availability.\n\n## Compatibility\n\nFit is confirmed only where the matching status is shown. Decoding a VIN does not confirm compatibility.\n\n## Service bookings\n\nA visit is confirmed only after our staff confirm it.',
      '## Запрос не является заказом\n\nНа сайте нет оплаты. Отправка запроса не является подтверждённой покупкой и не создаёт обязательства оплаты.\n\n## Цены и наличие\n\nЦены ориентировочные. Окончательную цену и наличие подтверждает менеджер.\n\n## Совместимость\n\nСовместимость подтверждена только при соответствующем статусе. Расшифровка VIN не подтверждает совместимость.\n\n## Запись на сервис\n\nВизит подтверждён только после подтверждения нашим сотрудником.',
    ),
  }),
];

export const PAGES = [
  {
    key: 'home',
    title: L('მთავარი', 'Home', 'Главная'),
    sections: homeSections,
    seo: {
      title: L(
        'ავტონაწილები, ზეთები და ავტოსერვისი',
        'Car parts, oils and workshop services',
        'Автозапчасти, масла и автосервис',
      ),
      description: L(
        'იპოვეთ თქვენი ავტომობილისთვის შესაფერისი ზეთი, ფილტრი და ნაწილი, ან ჩაეწერეთ სერვისზე.',
        'Find the oil, filters and parts that fit your car, or book a workshop visit.',
        'Подберите масло, фильтры и запчасти для вашего автомобиля или запишитесь на сервис.',
      ),
    },
  },
  { key: 'about', title: L('ჩვენ შესახებ', 'About us', 'О нас'), sections: about },
  { key: 'contact', title: L('კონტაქტი', 'Contact', 'Контакты'), sections: [] },
  {
    key: 'privacy',
    title: L('კონფიდენციალურობის პოლიტიკა', 'Privacy policy', 'Политика конфиденциальности'),
    sections: privacy,
  },
  {
    key: 'terms',
    title: L('წესები და პირობები', 'Terms and conditions', 'Правила и условия'),
    sections: terms,
  },
];

const link = (label, href, children = []) => ({ label, link: href, visible: true, children });
const catalog = L('კატალოგი', 'Catalog', 'Каталог');
export const MENUS = [
  {
    key: 'header',
    title: L('მთავარი მენიუ', 'Main menu', 'Главное меню'),
    items: [
      link(catalog, '/products'),
      link(L('შერჩევა ავტომობილით', 'Find by vehicle', 'Подбор по авто'), '/finder'),
      link(L('სერვისები', 'Services', 'Услуги'), '/services'),
      link(L('აქციები', 'Offers', 'Акции'), '/offers'),
      link(L('ბლოგი', 'Guides', 'Блог'), '/blog'),
      link(L('კონტაქტი', 'Contact', 'Контакты'), '/contact'),
    ],
  },
  {
    key: 'footer',
    title: L('ქვედა მენიუ', 'Footer', 'Нижнее меню'),
    items: [
      link(L('მაღაზია', 'Shop', 'Магазин'), '/products', [
        link(catalog, '/products'),
        link(L('ბრენდები', 'Brands', 'Бренды'), '/brands'),
        link(L('აქციები', 'Offers', 'Акции'), '/offers'),
        link(L('შერჩევა ავტომობილით', 'Find by vehicle', 'Подбор по авто'), '/finder'),
      ]),
      link(L('სერვისი', 'Workshop', 'Сервис'), '/services', [
        link(L('ყველა სერვისი', 'All services', 'Все услуги'), '/services'),
        link(L('ონლაინ ჩაწერა', 'Book online', 'Онлайн-запись'), '/booking'),
      ]),
      link(L('კომპანია', 'Company', 'Компания'), '/about', [
        link(L('ჩვენ შესახებ', 'About us', 'О нас'), '/about'),
        link(L('კითხვები', 'FAQ', 'Вопросы'), '/faq'),
        link(L('ბლოგი', 'Guides', 'Блог'), '/blog'),
        link(L('კონტაქტი', 'Contact', 'Контакты'), '/contact'),
      ]),
    ],
  },
  {
    key: 'legal',
    title: L('იურიდიული', 'Legal', 'Правовая информация'),
    items: [
      link(L('კონფიდენციალურობა', 'Privacy', 'Конфиденциальность'), '/privacy'),
      link(L('წესები და პირობები', 'Terms', 'Условия'), '/terms'),
    ],
  },
];

export const FAQS = [
  [
    L(
      'არის თუ არა მოთხოვნის გაგზავნა შეკვეთა?',
      'Is sending an inquiry an order?',
      'Является ли запрос заказом?',
    ),
    L(
      'არა. საიტზე გადახდა არ ხდება. მოთხოვნის მიღების შემდეგ მენეჯერი დაგიკავშირდებათ და დაადასტურებს ფასსა და მარაგს.',
      'No. Nothing is paid on the website. A manager contacts you to confirm price and availability.',
      'Нет. На сайте нет оплаты. Менеджер свяжется с вами и подтвердит цену и наличие.',
    ),
  ],
  [
    L(
      'რას ნიშნავს „თავსებადობა არ არის დადასტურებული“?',
      'What does “compatibility not verified” mean?',
      'Что значит «совместимость не подтверждена»?',
    ),
    L(
      'ჩვენს ბაზაში არ არის დოკუმენტური წყარო, რომელიც ამ პროდუქტს თქვენს ავტომობილს უკავშირებს. შეიძლება მოერგოს, მაგრამ ჯერ სპეციალისტს ჰკითხეთ.',
      'Our database has no documented source linking this product to your car. It may fit, but ask a specialist first.',
      'В нашей базе нет документального источника, связывающего товар с вашим авто. Он может подойти, но сначала спросите специалиста.',
    ),
  ],
  [
    L(
      'რა განსხვავებაა „დაშვებულსა“ და „აკმაყოფილებს მოთხოვნებს“ შორის?',
      'What is the difference between “approved” and “meets requirements”?',
      'Чем «допуск» отличается от «соответствует требованиям»?',
    ),
    L(
      'დაშვება ნიშნავს, რომ ავტომწარმოებელმა პროდუქტი ოფიციალურად დაამტკიცა. „აკმაყოფილებს მოთხოვნებს“ ზეთის მწარმოებლის საკუთარი განცხადებაა.',
      'Approved means the car maker formally approved the product. “Meets requirements” is the oil producer’s own statement.',
      'Допуск означает официальное одобрение автопроизводителя. «Соответствует требованиям» это заявление самого производителя масла.',
    ),
  ],
  [
    L('საჭიროა რეგისტრაცია?', 'Do I need an account?', 'Нужна ли регистрация?'),
    L(
      'არა. გარაჟი, რჩეულები და მოთხოვნები ანგარიშის გარეშეც მუშაობს. ანგარიში გარაჟს მოწყობილობებს შორის ასინქრონებს.',
      'No. The garage, favorites and inquiries work without one. An account syncs your garage between devices.',
      'Нет. Гараж, избранное и запросы работают и без неё. Аккаунт синхронизирует гараж между устройствами.',
    ),
  ],
].map(([question, answer], order) => ({ question, answer, order, status: 'published' }));

export const SYNONYMS = [
  ['engine oil', 'motor oil', 'oil', 'ძრავის ზეთი', 'ზეთი', 'моторное масло', 'масло'],
  ['antifreeze', 'coolant', 'ანტიფრიზი', 'антифриз', 'тосол', 'ტოსოლი'],
  ['brake pads', 'pads', 'ხუნდები', 'კალოდკა', 'колодки'],
  ['brake disc', 'rotor', 'დისკი', 'тормозной диск'],
  ['filter', 'ფილტრი', 'фильтр'],
  ['battery', 'აკუმულატორი', 'аккумулятор', 'акб'],
  ['spark plug', 'სანთელი', 'свеча'],
  ['atf', 'automatic transmission fluid', 'აკპპ', 'акпп'],
  ['shock absorber', 'ამორტიზატორი', 'амортизатор'],
];
