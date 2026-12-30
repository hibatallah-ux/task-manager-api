# Task Manager REST API

مشروع مقرر **تقانات الإنترنت** — Backend REST API لإدارة المهام مبني باستخدام **Node.js** و **Express.js** مع تخزين البيانات في ملفات **JSON** (بدون قاعدة بيانات) وحماية المسارات باستخدام **JWT Authentication**.

## المتطلبات التقنية
- Express.js & Routing
- Middleware (JWT Auth, CORS, JSON Parser, Error Handling)
- REST API & JSON Requests/Responses
- HTTP Status Codes (`200`, `201`, `400`, `401`, `404`, `409`, `500`)
- JWT Authentication & Password Hashing (`bcryptjs`)
- CORS & Validation & Error Handling
- JSON File Storage (`data/users.json`, `data/tasks.json`)

## هيكلية المشروع
- `server.js` — نقطة تشغيل السيرفر وتعريف جميع المسارات
- `fileHelper.js` — دوال قراءة وكتابة ملفات JSON باستخدام `fs` و `path`
- `authMiddleware.js` — التحقق من صلاحية JWT Token لحماية مسارات المهام
- `data/users.json` — تخزين المستخدمين (كلمات المرور مشفرة)
- `data/tasks.json` — تخزين المهام (مرتبطة بالمستخدم عبر `userId`)
- `TaskManagerAPI.postman_collection.json` — ملف اختبار المسارات في Postman

## طريقة التشغيل
```bash
npm install
node server.js
