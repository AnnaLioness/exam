const jsonServer = require('json-server')
const server = jsonServer.create()
const router = jsonServer.router('db.json')
const middlewares = jsonServer.defaults()

server.use(middlewares)
server.use(jsonServer.bodyParser)

// Валидация при создании курса
server.post('/courses', (req, res, next) => {
  const { title, description, teacherId, teacherName } = req.body
  
  if (!title || title.length < 3) {
    return res.status(400).json({ error: 'Название курса должно содержать минимум 3 символа' })
  }
  
  if (!teacherId) {
    return res.status(400).json({ error: 'Не указан преподаватель' })
  }
  
  next()
})

// Валидация при регистрации
server.post('/register', (req, res) => {
  const { email, password, name, role } = req.body
  
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Некорректный email' })
  }
  
  if (!password || password.length < 3) {
    return res.status(400).json({ error: 'Пароль должен быть минимум 3 символа' })
  }
  
  if (!name) {
    return res.status(400).json({ error: 'Введите имя' })
  }
  
  const db = router.db
  const existingUser = db.get('users').find({ email }).value()
  
  if (existingUser) {
    return res.status(400).json({ error: 'Пользователь уже существует' })
  }
  
  const newUser = {
    id: Date.now(),
    email,
    password,
    name,
    role: role || 'student'
  }
  
  db.get('users').push(newUser).write()
  res.json({ success: true, user: { id: newUser.id, email, name, role: newUser.role } })
})

server.use(router)

server.listen(3000, () => {
  console.log('JSON Server с валидацией запущен на http://localhost:3000')
})