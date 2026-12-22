# Lumen Automotive — Vercel

## მიზეზი და გამოსწორება

GitHub-ის `lumen` რეპოზიტორიის ძირი იყო მხოლოდ საჯარო frontend (`client`). მშობელ საქაღალდეში არსებული `packages/`, `server/`, `admin-back/`, `admin-front/` Vercel-ზე არ იგზავნებოდა. ამიტომ npm შიდა `@lumen/*` პაკეტებს საჯარო registry-ში ეძებდა.

საჭირო პაკეტები და ორივე backend ამ რეპოზიტორიაში გადმოტანილია. ძირითადი `package.json` შეიცავს workspace-ებს; `package-lock.json` შიდა პაკეტებს `link: true` ბმულებად აფიქსირებს. `*` ვერსიები ამ კონფიგურაციაში ლოკალურ workspace-ებს შეესაბამება. `.npmrc` საჭირო არ არის და არ არსებობს. დიზაინი უცვლელია.

## არქიტექტურა

Vercel არის HTTPS reverse proxy. ყველა მისამართი და HTTP მეთოდი გადაეცემა მუდმივ Express backend-ს: HTML/SSR, `/api/v1/*`, `/uploads/*`, sitemap, robots და assets. SPA fallback არ გამოიყენება: Express აბრუნებს SSR HTML-ს, შესაბამის CSP nonce-ს, სტატუსებს, redirect-ებსა და session cookies-ს. Assets-იც იმავე backend-დან მოდის, რათა სხვადასხვა build-ის manifest-ები არ აირიოს.

ეს კონფიგურაცია **არ ათავსებს Express-ს Vercel Function-ში**. საჭიროა ორი მუდმივი Node.js 22 პროცესი (VPS/კონტეინერი/შესაბამისი ჰოსტინგი):

- საჯარო საიტი/API/SSR: `npm run start:server` (პორტი 5000).
- Admin dashboard/API და ფონური დავალებები: `npm run start:admin-back` (პორტი 5001).

Admin-ის იმპორტები, ელფოსტის რიგი, ანალიტიკა, ძიების ინდექსის განახლება და timer-ები მუდმივ პროცესს მოითხოვს. მათი Vercel Function-ში პირდაპირ გადატანა ფუნქციონალს დაკარგავდა. MongoDB ცალკე სერვისია. ფაილები უნდა ინახებოდეს S3-compatible საცავში ან ორივე backend-ისთვის საერთო მუდმივ დისკზე. არსებული `/uploads/` ფაილები ახალ ჰოსტზე ცალკე გადაიტანეთ; ისინი Git-ში არ უნდა მოხვდეს. S3-ზე გადართვა უკვე ჩაწერილ ფაილებს ავტომატურად არ გადაიტანს.

## ზუსტი Vercel პარამეტრები

დააკავშირეთ GitHub-ის `lumen` რეპოზიტორია; ორივე პროექტისთვის:

| პარამეტრი | მნიშვნელობა |
| --- | --- |
| Framework Preset | Other |
| Root Directory | `.` — რეპოზიტორიის ძირი; არა `client` |
| Node.js Version | `22.x` |
| Install Command | `npm ci` |
| Build Command | `npm run build:vercel` |
| Output Directory | დატოვეთ override გამორთული/ცარიელი |

Build Output API არტეფაქტია `.vercel/output` (გენერირდება build-ის ბოლოს); ჩვეულებრივი build ქმნის `dist/client`, `dist/server`, `admin-front/dist`. Output Directory-ში მხოლოდ `dist/client`-ის მითითება SSR-ს გამოტოვებს. კონფიგურაცია მოცემულია `vercel.json`-ში, ხოლო მარშრუტები გენერირდება `scripts/build-vercel.mjs`-ით.

საჯარო Vercel პროექტში:

- `LUMEN_APP=public`
- `LUMEN_BACKEND_ORIGIN=https://<საჯარო-Express-backend-ის-დომენი>`

მეორე, admin Vercel პროექტში იგივე repository/root/build settings გამოიყენეთ:

- `LUMEN_APP=admin`
- `LUMEN_BACKEND_ORIGIN=https://<admin-Express-backend-ის-დომენი>`
- `VITE_PUBLIC_SITE_URL=https://<საჯარო-საიტის-Vercel-დომენი>`

Backend origin უნდა იყოს რეალური, ცალკე HTTPS origin, ბილიკისა და credentials-ის გარეშე. ის არ უნდა მიუთითებდეს იმავე Vercel პროექტზე ან მასზე გადამისამართებულ დომენზე: წარმოიქმნება proxy loop. ორივე backend-იც ამავე commit-დან ააგეთ (`npm ci`, `npm run build`), რათა admin-ის `VITE_PUBLIC_SITE_URL` სწორად ჩაიწეროს. Vercel build backend-ს არ განათავსებს. Preview-ისთვის ცალკე backend და სატესტო MongoDB გამოიყენეთ; production database-ზე preview არ მიაერთოთ.

## Backend გარემოს ცვლადები

სრული სქემები და default მნიშვნელობები: `server/.env.example`, `admin-back/.env.example`, `admin-front/.env.example`. რეალური `.env` ფაილები Git-ისა და Docker build context-ისგან დაცულია. Secret-ები Vercel frontend build-ში საჭირო არ არის.

ორივე backend-ზე:

- `NODE_ENV=production`
- `MONGODB_URI` — იმავე მონაცემთა ბაზის, მაგრამ **სხვადასხვა** მომხმარებლის credentials. საჯარო სერვერს მხოლოდ შეზღუდული `lumenPublic` უფლებები; admin-ს `lumenAdmin`. არსებული მონაცემთა ბაზა არ იშლება.
- `SESSION_SECRET` — მინიმუმ 32 სიმბოლო, თითო backend-ზე განსხვავებული და მუდმივი.
- `PUBLIC_SITE_URL=https://<საჯარო-Vercel-დომენი>`
- `TRUST_PROXY` — რეალური სანდო proxy hop-ების რაოდენობა: მაგალითად 1 ერთი ingress proxy-ს შემთხვევაში; backend პორტებზე პირდაპირი წვდომა შეზღუდეთ.
- საჭიროებისამებრ `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (წერილებისა და password-reset-ისთვის).

საჯარო backend:

- `PORT=5000`, `CLIENT_DIST=../dist`, `UPLOAD_DIR=uploads`.
- `S3_PUBLIC_URL` — იგივე საჯარო bucket/CDN URL, თუ S3 გამოიყენება (CSP-სთვისაც საჭიროა).
- არჩევითი `SESSION_TTL_HOURS=72`, `VIN_API_KEY`.

Admin backend:

- `PORT=5001`, `ADMIN_URL=https://<admin-Vercel-დომენი>`, `ADMIN_DIST=../admin-front/dist`.
- `MFA_ENCRYPTION_KEY` — მინიმუმ 32 სიმბოლო, SESSION_SECRET-ისგან განსხვავებული. არსებული key შეინარჩუნეთ, რათა რეგისტრირებული MFA secrets იკითხებოდეს.
- `REQUIRE_ADMIN_MFA=true` production-ის ნაგულისხმევია.
- ლოკალური მუდმივი საცავი: `UPLOAD_PROVIDER=local`, `UPLOAD_DIR=../server/uploads`; ორივე პროცესმა ერთი volume უნდა გამოიყენოს.
- ან `UPLOAD_PROVIDER=s3`, `S3_BUCKET`, `S3_REGION`, `S3_PUBLIC_URL`; საჭიროებისამებრ `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (ან ჰოსტინგის IAM credentials).
- არჩევითი `MAX_UPLOAD_SIZE_MB=10`.

შეინარჩუნეთ არსებული production SESSION_SECRET-ები, MongoDB მონაცემები, MFA key და uploads. გარემოს ცვლადების შეცვლა მონაცემების მიგრაციას არ ნიშნავს. მომხმარებლებისა და roles-ის გასამართი ადმინისტრაციული სკრიპტი: `infrastructure/mongodb/create-users.mjs`; საჭირო ადმინისტრაციული ცვლადები მის თავშია აღწერილი. აპლიკაციებში root MongoDB credentials არ გამოიყენოთ.

## Backend განთავსება

შეავსეთ შესაბამისი `.env` ფაილები, შეამოწმეთ database backup და უფლებები. გაუშვით `npm ci`, `npm run build`, შემდეგ არსებული additive მიგრაციები `npm run migrate`-ით. ცარიელი ბაზისთვის პირველადი staff account იქმნება `npm run admin:create`-ით. არსებული production მონაცემების ზედ sample seed არ გაუშვათ.

ორივე პროცესი გაუშვით process manager-ით, ან `docker compose -f infrastructure/docker-compose.yml up -d --build`. Compose მოითხოვს გარე MongoDB-ს და იყენებს uploads-ის საერთო volume-ს. TLS ingress-ის უკან გამოაქვეყნეთ ცალკე backend დომენები. Docker image ორივე frontend-სა და ყველა workspace-ს შეიცავს; runtime არის Node.js 22. ჰოსტინგის ცვლადები მაგალითების მიხედვით შეავსეთ.

Backend-ებზე შეამოწმეთ `/api/v1/health` (200), შემდეგ Vercel-ის იგივე მისამართი, `/ka` SSR, login/logout, admin MFA და image upload. Proxy-ის უკან კლიენტის IP-ის სანდო გადაცემა ingress-ის მიხედვით გადაამოწმეთ.

## შემოწმება

სუფთა clone-ში, Node.js 22-ზე:

```powershell
npm ci
npm run build
npm test
```

Backend ტესტებს ცალკე test MongoDB სჭირდება: `TEST_MONGODB_SERVER=mongodb://127.0.0.1:27017` (default). ტესტები იყენებს მხოლოდ `lumen_automotive_test_*` ბაზებს. ეს მისამართი production-ზე არ მიუთითოთ. რეალური MongoDB უფლებების დამატებითი ტესტისთვის საჭიროა `mongod` executable (`MONGOD_PATH`).

Vercel output-ის ადგილობრივი შემოწმება PowerShell-ში, რეალური backend origin-ის მითითების შემდეგ:

```powershell
$env:LUMEN_BACKEND_ORIGIN='https://<backend-დომენი>'
$env:LUMEN_APP='public'
npm run build:vercel
```

## Git-ში გაგზავნა

```powershell
cd D:\projects\lumen-auto\client
git add .gitignore .dockerignore .env.example package.json package-lock.json vercel.json README.md scripts tests/deployment.test.js packages server admin-back admin-front infrastructure
git diff --cached --stat
git commit -m "fix: include local workspaces and configure Vercel routing"
git push origin main
```

შემდეგ Vercel-ზე გადაამოწმეთ root/settings/environment variables და გაუშვით ახალი deployment.

## ამ შესწორების შემოწმების შედეგები

ცალკე სუფთა ასლში, Node.js **22.24.0**-ზე:

- `npm ci` — წარმატებით; ყველა `@lumen/*` არის ლოკალური workspace link.
- `npm run build` — წარმატებით: საჯარო frontend, SSR bundle და admin dashboard.
- `npm test` — წარმატებით ყველა workspace-ში: საჯარო frontend 76, public API 127, admin API 153, admin frontend 2, server-core 40, shared-utils 12, UI 138 ტესტი. დამატებული workspace regression ტესტიც ცალკე შემოწმდა: ჯამში **549 წარმატებული ტესტი, 48 ფაილში**.
- აწყობილი Express/SSR smoke check: `/api/v1/health` 200, `/ka` 200, hydration state და CSP nonce არსებობს, built JS asset 200.
- ორივე Vercel target-ის Build Output API კონფიგურაცია გენერირდება. გარე routing-ისთვის გამოყენებული example origin მხოლოდ ადგილობრივი არტეფაქტის ტესტია; რეალური backend URL თქვენ უნდა შეავსოთ.
- Build-ის admin chunk size გაფრთხილება დარჩა; ის build-ს არ აჩერებს.

Vercel-ზე რეალური deployment, HTTPS proxy-ის გავლით browser session/upload და Docker image ამ გარემოში არ შემოწმებულა. არც ჰოსტინგის რესურსები შექმნილა და არც production მონაცემთა ბაზა შეცვლილა. ტესტები ცალკე სატესტო ბაზებზე შესრულდა. საჭირო ფაილები Git-ის staging-შია; commit/push ჯერ არ შესრულებულა.
