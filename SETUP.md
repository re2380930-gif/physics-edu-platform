# PhysicsEdu Platform - دليل الإعداد والتشغيل

## 📋 متطلبات النظام

### البرامج المطلوبة
- **Node.js** v20+ (https://nodejs.org)
- **PostgreSQL** v15+ (https://postgresql.org)
- **Redis** v7+ (https://redis.io)
- **Git** (https://git-scm.com)

## 🚀 خطوات التشغيل

### 1. استنساخ المشروع

```bash
git clone <repository-url>
cd physics-edu-platform
```

### 2. إعداد قاعدة البيانات

```bash
# إنشاء قاعدة البيانات
createdb physics_platform

# أو باستخدام psql
psql -U postgres -c "CREATE DATABASE physics_platform;"
```

### 3. تشغيل Backend

```bash
cd backend

# تثبيت التبعيات
npm install

# إعداد Prisma
npx prisma generate
npx prisma migrate dev --name init

# إضافة البيانات الأولية
npx prisma db seed

# تشغيل الخادم في وضع التطوير
npm run dev
```

سيعمل الخادم على: `http://localhost:5000`

### 4. تشغيل Frontend

```bash
cd frontend

# تثبيت التبعيات
npm install

# تشغيل التطبيق
npm run dev
```

سيعمل التطبيق على: `http://localhost:5173`

## 🔧 إعدادات البيئة

### Backend (.env)

```env
# Server
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/physics_platform?schema=public"

# JWT
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret

# Redis
REDIS_URL=redis://localhost:6379

# Email (SendGrid)
SENDGRID_API_KEY=your-sendgrid-key

# SMS (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token

# Payments (Paymob)
PAYMOB_API_KEY=your-paymob-key
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:5000/api
```

## 👤 حسابات تجريبية

بعد تشغيل `npx prisma db seed`، ستكون هذه الحسابات متاحة:

| الدور | البريد الإلكتروني | كلمة المرور |
|-------|------------------|------------|
| Admin | admin@physicsedu.com | Admin@123 |
| Teacher | teacher@physicsedu.com | Teacher@123 |
| Student | student@physicsedu.com | Student@123 |

## 📁 هيكل المشروع

```
physics-edu-platform/
├── backend/                 # خادم Node.js + Express
│   ├── src/
│   │   ├── controllers/    # منطق التحكم
│   │   ├── middleware/     # الوسائط
│   │   ├── routes/         # المسارات
│   │   ├── services/       # الخدمات
│   │   ├── types/          # الأنواع
│   │   └── utils/          # الأدوات
│   ├── prisma/
│   │   ├── schema.prisma   # مخطط قاعدة البيانات
│   │   └── seed.ts         # البيانات الأولية
│   └── package.json
│
├── frontend/                # تطبيق React
│   ├── src/
│   │   ├── components/     # المكونات
│   │   ├── contexts/       # السياقات
│   │   ├── layouts/        # التخطيطات
│   │   ├── pages/          # الصفحات
│   │   ├── services/       # خدمات API
│   │   └── types/          # الأنواع
│   └── package.json
│
└── README.md
```

## 🧪 الاختبار

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🏗️ البناء للإنتاج

### Backend
```bash
cd backend
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm run build
```

سيتم إنشاء الملفات في مجلد `dist/`.

## 🐳 Docker (اختياري)

```bash
# بناء وتشغيل جميع الخدمات
docker-compose up -d

# إيقاف الخدمات
docker-compose down
```

## 📞 الدعم

للمساعدة أو الإبلاغ عن مشاكل:
- البريد: support@physicsedu.com
- الهاتف: 190xx

## 📄 الترخيص

هذا المشروع مرخص بموجب MIT License.
