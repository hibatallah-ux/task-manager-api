const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { readData, writeData } = require('./fileHelper');
const { authMiddleware, JWT_SECRET } = require('./authMiddleware');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Task Manager API is running!' });
});

// ==================== مسارات المستخدمين (Auth) ====================

// تسجيل مستخدم جديد
app.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'الاسم والإيميل وكلمة المرور مطلوبين' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    }

    const users = readData('users.json');
    const normalizedEmail = email.trim().toLowerCase();

    const exists = users.find((u) => u.email === normalizedEmail);
    if (exists) {
      return res.status(409).json({ error: 'هذا الإيميل مسجل مسبقاً' });
    }

    // تشفير كلمة المرور (Hashing)
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeData('users.json', users);

    res.status(201).json({
      message: 'تم إنشاء الحساب بنجاح',
      user: { id: newUser.id, name: newUser.name, email: newUser.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ أثناء إنشاء الحساب' });
  }
});

// تسجيل الدخول
app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'الإيميل وكلمة المرور مطلوبين' });
    }

    const users = readData('users.json');
    const normalizedEmail = email.trim().toLowerCase();
    const user = users.find((u) => u.email === normalizedEmail);

    if (!user) {
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }

    // توليد JWT Token صالح لمدة ساعة
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول' });
  }
});

// ==================== مسارات المهام (محمية بالـ JWT) ====================

// 1. عرض جميع مهام المستخدم الحالي فقط
app.get('/tasks', authMiddleware, (req, res) => {
  const tasks = readData('tasks.json');
  const userTasks = tasks.filter((t) => t.userId === req.user.id);
  res.status(200).json(userTasks);
});

// 2. عرض مهمة محددة (خاصة بالمستخدم الحالي)
app.get('/tasks/:id', authMiddleware, (req, res) => {
  const tasks = readData('tasks.json');
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id && t.userId === req.user.id);

  if (!task) {
    return res.status(404).json({ error: 'المهمة غير موجودة' });
  }

  res.status(200).json(task);
});

// 3. إضافة مهمة جديدة مرتبطة بالمستخدم الحالي
app.post('/tasks', authMiddleware, (req, res) => {
  const { title, description } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'عنوان المهمة (title) مطلوب' });
  }

  const tasks = readData('tasks.json');
  const newTask = {
    id: Date.now(),
    userId: req.user.id,
    title: title.trim(),
    description: description ? description.trim() : '',
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  writeData('tasks.json', tasks);

  res.status(201).json(newTask);
});

// 4. تعديل كامل لمهمة (PUT)
app.put('/tasks/:id', authMiddleware, (req, res) => {
  const { title, description, completed } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'عنوان المهمة (title) مطلوب للتعديل الكامل' });
  }

  const tasks = readData('tasks.json');
  const id = Number(req.params.id);
  const index = tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

  if (index === -1) {
    return res.status(404).json({ error: 'المهمة غير موجودة' });
  }

  tasks[index] = {
    ...tasks[index],
    title: title.trim(),
    description: description ? description.trim() : '',
    completed: Boolean(completed)
  };

  writeData('tasks.json', tasks);
  res.status(200).json(tasks[index]);
});

// 5. تعديل جزئي لمهمة (PATCH)
app.patch('/tasks/:id', authMiddleware, (req, res) => {
  const { title, description, completed } = req.body;
  const tasks = readData('tasks.json');
  const id = Number(req.params.id);
  const index = tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

  if (index === -1) {
    return res.status(404).json({ error: 'المهمة غير موجودة' });
  }

  if (title !== undefined) {
    if (title.trim() === '') {
      return res.status(400).json({ error: 'العنوان ما بصير يكون فاضي' });
    }
    tasks[index].title = title.trim();
  }
  if (description !== undefined) {
    tasks[index].description = description.trim();
  }
  if (completed !== undefined) {
    tasks[index].completed = Boolean(completed);
  }

  writeData('tasks.json', tasks);
  res.status(200).json(tasks[index]);
});

// 6. حذف مهمة
app.delete('/tasks/:id', authMiddleware, (req, res) => {
  const tasks = readData('tasks.json');
  const id = Number(req.params.id);
  const index = tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

  if (index === -1) {
    return res.status(404).json({ error: 'المهمة غير موجودة' });
  }

  const deleted = tasks.splice(index, 1)[0];
  writeData('tasks.json', tasks);

  res.status(200).json({ message: 'تم حذف المهمة بنجاح', task: deleted });
});

// التعامل مع أي مسار غير موجود (404)
app.use((req, res) => {
  res.status(404).json({ error: 'المسار غير موجود' });
});

// Error Handling Middleware عام
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'حدث خطأ داخلي في السيرفر' });
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
