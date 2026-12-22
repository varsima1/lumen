# Lumen Automotive — მხოლოდ frontend Vercel-ზე

ეს ვერსია არის დამოუკიდებელი React/Vite საიტი მეგობრისთვის გასაზიარებლად. Vercel-ზე ქვეყნდება მხოლოდ `dist/client`: HTML, CSS, JavaScript, ფონტები და სურათები. Express, MongoDB, admin dashboard და SSR ამ deployment-ში არ გაეშვება.

გარეგნობა და არსებული გვერდების კომპონენტები შენარჩუნებულია. API-ის ნაცვლად სანახავი ვერსია კითხულობს `src/preview/public-content.json`-ს: არსებული სადემონსტრაციო კონტენტის ასლს (5 გვერდი, 21 პროდუქტი). სურათები მოთავსებულია `public/preview-media/`-ში. კონტენტის ნახვა, ენის შეცვლა, კატალოგი, პროდუქტის გვერდები, ძიება, რჩეულები და შედარება backend-ის გარეშე მუშაობს. ეს არ არის რეალური მაღაზიის მიმდინარე მონაცემები.

ავტორიზაცია, ანგარიშის შექმნა, ჯავშნის/შეკვეთის გაგზავნა, VIN სერვისი და ავტომობილთან თავსებადობის სერვერული შემოწმება backend-ს საჭიროებს. ეს preview არ აგზავნის მონაცემებს და არ აჩვენებს ყალბ წარმატებას: ფორმა განმარტავს, რომ ვერსია მხოლოდ სანახავია. სრული სისტემის კოდი მშობელ პროექტში რჩება; ამ frontend-ის deployment მასზე დამოკიდებული აღარ არის.

## Vercel-ის ზუსტი პარამეტრები

| პარამეტრი | მნიშვნელობა |
| --- | --- |
| Repository | `varsima1/lumen` |
| Root Directory | `.` (ძირი; არა `client`) |
| Framework Preset | Vite |
| Node.js Version | `22.x` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist/client` |
| აუცილებელი environment variables | არცერთი |

პარამეტრები წერია `vercel.json`-ში. React Router-ის მისამართები, მაგალითად `/ka/products`, პირდაპირ გახსნისა და refresh-ის დროსაც იტვირთება. არმყოფი სურათი/JS asset SPA HTML-ით არ ჩანაცვლდება.

`.env.production` შეიცავს მხოლოდ საჯარო flag-ს `VITE_STANDALONE_PREVIEW=true`. ის განზრახაა Git-ში. მასში secret-ები არ ჩაწეროთ. ძველი `LUMEN_APP`, `LUMEN_BACKEND_ORIGIN`, MongoDB და session variables ამ deployment-ს არ სჭირდება.

ოთხივე შიდა `@lumen/*` frontend პაკეტი `packages/`-შია და npm workspaces/lockfile-ით ლოკალურად უკავშირდება. Backend/admin workspace-ები ინსტალაციაში აღარ შედის. `npm ci` უნდა შესრულდეს repository-ის ძირიდან.

## ადგილობრივი შემოწმება

Node.js 22-ზე, ცალკე checkout-ში:

```powershell
npm ci
npm run build
npm test
npm run preview
```

სანახავი production build: `dist/client`. Development რეჟიმი ისევ `/api` proxy-ს იყენებს. სურვილის შემთხვევაში `.env.local`-ში `VITE_STANDALONE_PREVIEW=true` მიუთითეთ, რომ `npm run dev`-მაც static კონტენტი გამოიყენოს.

`scripts/export-public-preview.mjs` მხოლოდ ადგილობრივი, არჩევითი ინსტრუმენტია. ის Vercel build-ისას არ სრულდება და გარე სრული პროექტიდან მხოლოდ საჯარო სერვისების პასუხებს კითხულობს. კონტენტის განახლებისთვის საჭიროა სრული პროექტი `PREVIEW_SOURCE_ROOT`-ში, შესაბამისი `MONGODB_URI` და მედიის წყარო `PREVIEW_UPLOAD_DIR`-ში. ამ ცვლადებში ჩაწერილი credentials Git-ში არ შეინახოთ. Deploy უკვე შენახულ JSON-სა და სურათებს იყენებს, ამიტომ მონაცემთა ბაზასთან კავშირი არ სჭირდება.

## გაგზავნა

```powershell
cd D:\projects\lumen-auto\client
git add .
git commit -m "deploy: standalone client preview on Vercel"
git push origin main
```

შემდეგ Vercel-ზე აირჩიეთ repository და ზემოთ ჩამოთვლილი პარამეტრები. დასრულების შემდეგ მიღებული `.vercel.app` ბმული მეგობარს გაუგზავნეთ — კომპიუტერის ჩართული დატოვება საჭირო აღარ იქნება.
