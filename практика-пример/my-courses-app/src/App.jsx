import React, { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'http://localhost:3000'
const pageSize = 5

function App() {
  //СОСТОЯНИЯ (State) React — контейнеры для хранения данных, которые могут меняться во времени
  //Текущий пользователь или null
  const [user, setUser] = useState(null)
  //Список курсов для отображения
  const [courses, setCourses] = useState([])
  //Номер текущей страницы
  const [page, setPage] = useState(1)
  //Всего страниц
  const [totalPages, setTotalPages] = useState(1)
  //ID курсов, на которые записан студент
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([])
  //Данные из формы входа/регистрации
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'student' })
  //Данные нового курса
  const [newCourse, setNewCourse] = useState({ title: '', description: '' })
  //Курс, который редактируется
  const [editingCourse, setEditingCourse] = useState(null)
  //Открыта ли форма редактирования профиля
  const [editingProfile, setEditingProfile] = useState(false)
  //Данные формы редактирования профиля
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' })
  //Сообщение для пользователя
  const [message, setMessage] = useState('')
  //ID курса для подтверждения удаления	
  const [showConfirm, setShowConfirm] = useState(null)
  //Показывать ли подтверждение удаления аккаунта
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false)
  // Выбранный учитель для фильтра
  const [selectedTeacher, setSelectedTeacher] = useState('')
  //Список всех учителей
  const [teachers, setTeachers] = useState([])

  //функции-обработчики — они выполняют действия: загружают данные, отправляют запросы, обновляют интерфейс.
  // Загрузка курсов и записей студента
  const loadCourses = async () => {
    try {
      const res = await fetch(`${API_URL}/courses`)
      let allCourses = await res.json()
      
      if (!Array.isArray(allCourses)) {
        allCourses = Object.values(allCourses).filter(item => item && item.id)
      }
      
      // Для учителя - только его курсы
      let filteredCourses = allCourses
      if (user && user.role === 'teacher') {
        filteredCourses = allCourses.filter(course => String(course.teacherId) === String(user.id))
      }
      
      // ДЛЯ СТУДЕНТА: фильтр по учителю
      if (user && user.role === 'student' && selectedTeacher) {
        filteredCourses = allCourses.filter(course => course.teacherName === selectedTeacher)
      }
      
      // Загружаем записи студента
      if (user && user.role === 'student') {
        const enrollRes = await fetch(`${API_URL}/enrollments?studentId=${user.id}`)
        const enrollments = await enrollRes.json()
        const enrolledIds = enrollments.map(e => String(e.courseId))
        setEnrolledCourseIds(enrolledIds)
      }
      
      const start = (page - 1) * pageSize
      const paginatedCourses = filteredCourses.slice(start, start + pageSize)
      setCourses(paginatedCourses)
      setTotalPages(Math.ceil(filteredCourses.length / pageSize) || 1)
    } catch (error) {
      console.error('Ошибка загрузки курсов', error)
      setCourses([])
    }
  }

  // НОВОЕ: загрузка списка учителей для фильтра
  const loadTeachers = async () => {
    try {
      const res = await fetch(`${API_URL}/users?role=teacher`)
      let allTeachers = await res.json()
      if (!Array.isArray(allTeachers)) {
        allTeachers = Object.values(allTeachers).filter(t => t && t.id)
      }
      // Получаем уникальные имена учителей
      const uniqueNames = [...new Set(allTeachers.map(t => t.name))]
      setTeachers(uniqueNames)
    } catch (error) {
      console.error('Ошибка загрузки учителей', error)
    }
  }

  useEffect(() => {
    if (user) {
      loadCourses()
      if (user.role === 'student') {
        loadTeachers()
      }
    }
  }, [page, user, selectedTeacher]) // selectedTeacher добавлен в зависимости

  // НОВОЕ: сброс фильтра
  const clearFilter = () => {
    setSelectedTeacher('')
    setPage(1)
  }

  // Вход
  const login = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API_URL}/users?email=${form.email}&password=${form.password}`)
      const users = await res.json()
      
      if (users && users.length > 0) {
        setUser(users[0])
        setMessage('')
        setPage(1)
        setSelectedTeacher('') // Сбрасываем фильтр при входе
      } else {
        setMessage('Неверный email или пароль')
      }
    } catch (error) {
      setMessage('Ошибка входа')
    }
  }

  // Регистрация
  const register = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          name: form.name,
          role: form.role
        })
      })
      
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setMessage('Регистрация успешна!')
        setPage(1)
      } else {
        const error = await res.json()
        setMessage(error.error)
      }
    } catch (error) {
      setMessage('Ошибка регистрации')
    }
  }

  // Обновление профиля
  const updateProfile = async (e) => {
    e.preventDefault()
    try {
      const updates = {}
      if (profileForm.name !== user.name) updates.name = profileForm.name
      if (profileForm.email !== user.email) updates.email = profileForm.email
      if (profileForm.password) updates.password = profileForm.password
      
      if (Object.keys(updates).length === 0) {
        setMessage('Нет изменений')
        setEditingProfile(false)
        return
      }
      
      const res = await fetch(`${API_URL}/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      
      if (res.ok) {
        const updatedUser = await res.json()
        setUser({ ...user, ...updatedUser })
        
        if (user.role === 'teacher') {
          const coursesRes = await fetch(`${API_URL}/courses?teacherId=${user.id}`)
          let teacherCourses = await coursesRes.json()
          if (!Array.isArray(teacherCourses)) {
            teacherCourses = Object.values(teacherCourses).filter(c => c && c.id)
          }
          
          for (const course of teacherCourses) {
            await fetch(`${API_URL}/courses/${course.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ teacherName: updatedUser.name })
            })
          }
        }
        
        setMessage('Профиль обновлён!')
        setEditingProfile(false)
        setProfileForm({ name: '', email: '', password: '' })
        await loadCourses()
      } else {
        setMessage('Ошибка обновления профиля')
      }
    } catch (error) {
      setMessage('Ошибка обновления профиля')
    }
  }

  // Удаление аккаунта
  const deleteAccount = async () => {
    try {
      if (user.role === 'teacher') {
        const coursesRes = await fetch(`${API_URL}/courses?teacherId=${user.id}`)
        let teacherCourses = await coursesRes.json()
        if (!Array.isArray(teacherCourses)) {
          teacherCourses = Object.values(teacherCourses).filter(c => c && c.id)
        }
        
        for (const course of teacherCourses) {
          const enrollRes = await fetch(`${API_URL}/enrollments?courseId=${course.id}`)
          let enrollments = await enrollRes.json()
          if (!Array.isArray(enrollments)) {
            enrollments = Object.values(enrollments).filter(e => e && e.id)
          }
          
          for (const enrollment of enrollments) {
            await fetch(`${API_URL}/enrollments/${enrollment.id}`, { method: 'DELETE' })
          }
          await fetch(`${API_URL}/courses/${course.id}`, { method: 'DELETE' })
        }
      }
      
      if (user.role === 'student') {
        const enrollRes = await fetch(`${API_URL}/enrollments?studentId=${user.id}`)
        let enrollments = await enrollRes.json()
        if (!Array.isArray(enrollments)) {
          enrollments = Object.values(enrollments).filter(e => e && e.id)
        }
        
        for (const enrollment of enrollments) {
          await fetch(`${API_URL}/enrollments/${enrollment.id}`, { method: 'DELETE' })
        }
      }
      
      await fetch(`${API_URL}/users/${user.id}`, { method: 'DELETE' })
      
      setMessage('Аккаунт удалён')
      setShowDeleteAccountConfirm(false)
      logout()
    } catch (error) {
      setMessage('Ошибка удаления аккаунта')
    }
  }

  // Создание курса
  const createCourse = async (e) => {
    e.preventDefault()
    if (!user || user.role !== 'teacher') return
    
    try {
      const res = await fetch(`${API_URL}/courses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newCourse.title,
          description: newCourse.description,
          teacherId: user.id,
          teacherName: user.name
        })
      })
      
      if (res.ok) {
        setNewCourse({ title: '', description: '' })
        setMessage('Курс создан!')
        if (page !== 1) {
          setPage(1)
        } else {
          await loadCourses()
        }
      } else {
        const error = await res.json()
        setMessage(error.error)
      }
    } catch (error) {
      setMessage('Ошибка создания курса')
    }
  }

  // Удаление курса
  const deleteCourse = async (courseId) => {
    try {
      const enrollmentsRes = await fetch(`${API_URL}/enrollments?courseId=${courseId}`)
      let enrollments = await enrollmentsRes.json()
      if (!Array.isArray(enrollments)) {
        enrollments = Object.values(enrollments).filter(e => e && e.id)
      }
      
      for (const enrollment of enrollments) {
        await fetch(`${API_URL}/enrollments/${enrollment.id}`, { method: 'DELETE' })
      }
      
      await fetch(`${API_URL}/courses/${courseId}`, { method: 'DELETE' })
      
      setMessage('Курс удалён!')
      setShowConfirm(null)
      
      if (courses.length === 1 && page > 1) {
        setPage(page - 1)
      } else {
        await loadCourses()
      }
    } catch (error) {
      setMessage('Ошибка удаления курса')
    }
  }

  // Редактирование курса
  const updateCourse = async (e) => {
    e.preventDefault()
    if (!editingCourse) return
    
    try {
      const res = await fetch(`${API_URL}/courses/${editingCourse.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editingCourse.title,
          description: editingCourse.description
        })
      })
      
      if (res.ok) {
        setEditingCourse(null)
        setMessage('Курс обновлён!')
        await loadCourses()
      } else {
        setMessage('Ошибка обновления курса')
      }
    } catch (error) {
      setMessage('Ошибка обновления курса')
    }
  }

  // Запись на курс
  const enroll = async (courseId, courseTitle) => {
    try {
      const checkRes = await fetch(`${API_URL}/enrollments?studentId=${user.id}&courseId=${courseId}`)
      let existing = await checkRes.json()
      if (!Array.isArray(existing)) {
        existing = Object.values(existing).filter(e => e && e.id)
      }
      
      if (existing.length > 0) {
        setMessage('Вы уже записаны на этот курс')
        return
      }
      
      await fetch(`${API_URL}/enrollments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user.id,
          courseId,
          studentName: user.name,
          courseTitle
        })
      })
      
      setMessage('Вы записаны на курс!')
      await loadCourses()
    } catch (error) {
      setMessage('Ошибка записи на курс')
    }
  }

  // Отмена записи на курс
  const cancelEnrollment = async (courseId) => {
    try {
      const checkRes = await fetch(`${API_URL}/enrollments?studentId=${user.id}&courseId=${courseId}`)
      let enrollments = await checkRes.json()
      if (!Array.isArray(enrollments)) {
        enrollments = Object.values(enrollments).filter(e => e && e.id)
      }
      
      if (enrollments.length === 0) {
        setMessage('Вы не записаны на этот курс')
        return
      }
      
      await fetch(`${API_URL}/enrollments/${enrollments[0].id}`, { method: 'DELETE' })
      
      setMessage('Запись отменена!')
      await loadCourses()
    } catch (error) {
      setMessage('Ошибка отмены записи')
    }
  }

  const logout = () => {
    setUser(null)
    setPage(1)
    setCourses([])
    setEditingCourse(null)
    setEnrolledCourseIds([])
    setEditingProfile(false)
    setProfileForm({ name: '', email: '', password: '' })
    setSelectedTeacher('') // Сбрасываем фильтр при выходе
    setTeachers([])
  }

  const openEditProfile = () => {
    setProfileForm({
      name: user.name,
      email: user.email,
      password: ''
    })
    setEditingProfile(true)
  }

  // Экран входа/регистрации
  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>📚 Система управления курсами</h1>
          
          <form onSubmit={login}>
            <h2>Вход</h2>
            <input 
              type="email" 
              placeholder="Email" 
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              required 
            />
            <input 
              type="password" 
              placeholder="Пароль" 
              value={form.password} 
              onChange={e => setForm({...form, password: e.target.value})} 
              required 
            />
            <button type="submit">Войти</button>
          </form>
          
          <form onSubmit={register}>
            <h2>Регистрация</h2>
            <input 
              type="text" 
              placeholder="Имя" 
              value={form.name} 
              onChange={e => setForm({...form, name: e.target.value})} 
              required 
            />
            <input 
              type="email" 
              placeholder="Email" 
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              required 
            />
            <input 
              type="password" 
              placeholder="Пароль" 
              value={form.password} 
              onChange={e => setForm({...form, password: e.target.value})} 
              required 
            />
            <select 
              value={form.role} 
              onChange={e => setForm({...form, role: e.target.value})}
            >
              <option value="student">Студент</option>
              <option value="teacher">Преподаватель</option>
            </select>
            <button type="submit">Зарегистрироваться</button>
          </form>
          
          {message && <div className="message error">{message}</div>}
          
          <div className="test-accounts">
            <p>💡 Сначала зарегистрируйте учителя и студента</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <h1>📚 Система управления курсами</h1>
        <div className="header-right">
          <div className="user-info">
            <span>{user.name} ({user.role === 'teacher' ? 'Преподаватель' : 'Студент'})</span>
            <div className="user-actions">
              <button onClick={openEditProfile} style={{background: '#3498db', marginRight: 8}}>
                👤 Редактировать профиль
              </button>
              <button onClick={() => setShowDeleteAccountConfirm(true)} style={{background: '#e74c3c'}}>
                🗑️ Удалить аккаунт
              </button>
              <button onClick={logout} style={{background: '#999', marginLeft: 8}}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Форма редактирования профиля */}
      {editingProfile && (
        <div className="create-course">
          <h2>✏️ Редактировать профиль</h2>
          <form onSubmit={updateProfile}>
            <input 
              type="text" 
              placeholder="Имя" 
              value={profileForm.name} 
              onChange={e => setProfileForm({...profileForm, name: e.target.value})} 
              required 
            />
            <input 
              type="email" 
              placeholder="Email" 
              value={profileForm.email} 
              onChange={e => setProfileForm({...profileForm, email: e.target.value})} 
              required 
            />
            <input 
              type="password" 
              placeholder="Новый пароль (оставьте пустым, если не хотите менять)" 
              value={profileForm.password} 
              onChange={e => setProfileForm({...profileForm, password: e.target.value})} 
            />
            <button type="submit">Сохранить</button>
            <button type="button" onClick={() => setEditingProfile(false)} style={{marginLeft: 10, background: '#999'}}>Отмена</button>
          </form>
        </div>
      )}

      {/* НОВОЕ: Фильтр для студента */}
      {user.role === 'student' && teachers.length > 0 && (
        <div className="filter-section">
          <div className="filter-container">
            <label>🎓 Фильтр по преподавателю:</label>
            <select 
              value={selectedTeacher} 
              onChange={(e) => {
                setSelectedTeacher(e.target.value)
                setPage(1)
              }}
              className="filter-select"
            >
              <option value="">Все преподаватели</option>
              {teachers.map(teacher => (
                <option key={teacher} value={teacher}>{teacher}</option>
              ))}
            </select>
            {selectedTeacher && (
              <button onClick={clearFilter} className="filter-clear">
                ✖️ Сбросить
              </button>
            )}
          </div>
        </div>
      )}

      {/* Форма создания курса (только для учителя) */}
      {user.role === 'teacher' && !editingCourse && (
        <div className="create-course">
          <h2>➕ Создать курс</h2>
          <form onSubmit={createCourse}>
            <input 
              type="text" 
              placeholder="Название курса (мин. 3 символа)" 
              value={newCourse.title} 
              onChange={e => setNewCourse({...newCourse, title: e.target.value})} 
              required 
            />
            <textarea 
              placeholder="Описание" 
              value={newCourse.description} 
              onChange={e => setNewCourse({...newCourse, description: e.target.value})} 
            />
            <button type="submit">Создать</button>
          </form>
        </div>
      )}

      {/* Форма редактирования курса */}
      {editingCourse && (
        <div className="create-course">
          <h2>✏️ Редактировать курс</h2>
          <form onSubmit={updateCourse}>
            <input 
              type="text" 
              placeholder="Название курса" 
              value={editingCourse.title} 
              onChange={e => setEditingCourse({...editingCourse, title: e.target.value})} 
              required 
            />
            <textarea 
              placeholder="Описание" 
              value={editingCourse.description} 
              onChange={e => setEditingCourse({...editingCourse, description: e.target.value})} 
            />
            <button type="submit">Сохранить</button>
            <button type="button" onClick={() => setEditingCourse(null)} style={{marginLeft: 10, background: '#999'}}>Отмена</button>
          </form>
        </div>
      )}

      {/* Список курсов */}
      <div className="courses">
        <h2>Доступные курсы</h2>
        
        {courses.length === 0 ? (
          <p style={{ textAlign: 'center', padding: 40 }}>Нет доступных курсов</p>
        ) : (
          <div className="course-grid">
            {courses.map(course => {
              const isEnrolled = enrolledCourseIds.includes(String(course.id))
              
              return (
                <div key={course.id} className="course-card">
                  <h3>{course.title}</h3>
                  <p>{course.description || 'Нет описания'}</p>
                  <div className="teacher">👨‍🏫 {course.teacherName || 'Не указан'}</div>
                  
                  {user.role === 'teacher' && (
                    <div style={{marginTop: 15, display: 'flex', gap: 10}}>
                      <button onClick={() => setEditingCourse(course)} style={{background: '#3498db'}}>
                        ✏️ Редактировать
                      </button>
                      <button onClick={() => setShowConfirm(course.id)} style={{background: '#e74c3c'}}>
                        🗑️ Удалить
                      </button>
                    </div>
                  )}
                  
                  {user.role === 'student' && (
                    <div style={{marginTop: 15}}>
                      {isEnrolled ? (
                        <button onClick={() => cancelEnrollment(course.id)} style={{background: '#e74c3c'}}>
                          ❌ Отменить запись
                        </button>
                      ) : (
                        <button onClick={() => enroll(course.id, course.title)} style={{background: '#48bb78'}}>
                          📝 Записаться
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        
        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              ◀ Назад
            </button>
            <span>Страница {page} из {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              Вперёд ▶
            </button>
          </div>
        )}
      </div>

      {/* Подтверждение удаления курса */}
      {showConfirm && (
        <div className="confirm-modal">
          <div className="confirm-content">
            <p>Вы уверены, что хотите удалить этот курс?</p>
            <div className="confirm-buttons">
              <button onClick={() => deleteCourse(showConfirm)} style={{background: '#e74c3c'}}>Да, удалить</button>
              <button onClick={() => setShowConfirm(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Подтверждение удаления аккаунта */}
      {showDeleteAccountConfirm && (
        <div className="confirm-modal">
          <div className="confirm-content">
            <p>⚠️ Вы уверены, что хотите удалить свой аккаунт?</p>
            <p style={{fontSize: 14, color: '#666', marginBottom: 20}}>
              {user.role === 'teacher' 
                ? 'Все ваши курсы и записи студентов будут удалены безвозвратно!' 
                : 'Все ваши записи на курсы будут удалены безвозвратно!'}
            </p>
            <div className="confirm-buttons">
              <button onClick={deleteAccount} style={{background: '#e74c3c'}}>Да, удалить аккаунт</button>
              <button onClick={() => setShowDeleteAccountConfirm(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {message && (
        <div className={`message ${message.includes('создан') || message.includes('записан') || message.includes('обновлён') || message.includes('удалён') || message.includes('отменена') ? 'info' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  )
}

export default App