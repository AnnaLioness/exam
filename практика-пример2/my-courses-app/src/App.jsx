import React, { useState, useEffect } from 'react'
import './App.css'
import { userService } from './services/userService'
import { courseService } from './services/courseService'
import { enrollmentService } from './services/enrollmentService'
import { categoryService } from './services/categoryService'

const pageSize = 5

function App() {
  // ========== СОСТОЯНИЯ ==========
  const [user, setUser] = useState(null)
  const [courses, setCourses] = useState([])
  const [allCourses, setAllCourses] = useState([])  // Для фильтрации
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([])
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'student' })
  const [newCourse, setNewCourse] = useState({ title: '', description: '', categoryId: '' })
  const [editingCourse, setEditingCourse] = useState(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' })
  const [message, setMessage] = useState('')
  const [showConfirm, setShowConfirm] = useState(null)
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false)
  
  // Фильтры
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [teachers, setTeachers] = useState([])
  const [categories, setCategories] = useState([])
  
  // UI состояния
  const [isLoading, setIsLoading] = useState(false)

  // ========== ЗАГРУЗКА ДАННЫХ ==========
  
  // Загрузка всех курсов и применение фильтров
  const loadCourses = async () => {
    setIsLoading(true)
    try {
      // 1. Загружаем все курсы через сервис
      const allCoursesData = await courseService.getAllCourses()
      setAllCourses(allCoursesData)
      
      // 2. Применяем фильтры через сервис
      const filters = {
        userRole: user?.role,
        userId: user?.id,
        selectedTeacher: selectedTeacher,
        searchTerm: searchTerm,
        categoryId: selectedCategory
      }
      
      let filteredCourses = courseService.filterCourses(allCoursesData, filters)
      
      // 3. Пагинация
      const start = (page - 1) * pageSize
      const paginatedCourses = filteredCourses.slice(start, start + pageSize)
      setCourses(paginatedCourses)
      setTotalPages(Math.ceil(filteredCourses.length / pageSize) || 1)
      
      // 4. Для студента загружаем его записи
      if (user?.role === 'student') {
        const enrolledIds = await enrollmentService.getEnrolledCourseIds(user.id)
        setEnrolledCourseIds(enrolledIds)
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов', error)
      setCourses([])
    } finally {
      setIsLoading(false)
    }
  }

  // Загрузка учителей для фильтра
  const loadTeachers = async () => {
    try {
      const teacherNames = await userService.getUniqueTeacherNames()
      setTeachers(teacherNames)
    } catch (error) {
      console.error('Ошибка загрузки учителей', error)
    }
  }

  // Загрузка категорий
  const loadCategories = async () => {
    try {
      const categoriesData = await categoryService.getAllCategories()
      setCategories(categoriesData)
    } catch (error) {
      console.error('Ошибка загрузки категорий', error)
    }
  }

  // Эффект: загружаем данные при изменении зависимостей
  useEffect(() => {
    if (user) {
      loadCourses()
      if (user.role === 'student') {
        loadTeachers()
      }
      loadCategories()
    }
  }, [page, user, selectedTeacher, searchTerm, selectedCategory])

  // ========== АУТЕНТИФИКАЦИЯ ==========

  // Вход
  const login = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const loggedUser = await userService.login(form.email, form.password)
      if (loggedUser) {
        setUser(loggedUser)
        setMessage('')
        setPage(1)
        setSelectedTeacher('')
        setSearchTerm('')
        setSelectedCategory('')
      } else {
        setMessage('Неверный email или пароль')
      }
    } catch (error) {
      setMessage('Ошибка входа')
    } finally {
      setIsLoading(false)
    }
  }

  // Регистрация
  const register = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const result = await userService.register(form)
      if (result.success) {
        setUser(result.user)
        setMessage('Регистрация успешна!')
        setPage(1)
      } else {
        setMessage(result.error)
      }
    } catch (error) {
      setMessage('Ошибка регистрации')
    } finally {
      setIsLoading(false)
    }
  }

  // Обновление профиля
  const updateProfile = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const result = await userService.updateProfile(user.id, user, profileForm)
      if (result.success) {
        setUser(result.user)
        
        // Если учитель поменял имя — обновляем во всех его курсах
        if (user.role === 'teacher' && profileForm.name !== user.name) {
          await courseService.updateTeacherNameInCourses(user.id, result.user.name)
        }
        
        setMessage('Профиль обновлён!')
        setEditingProfile(false)
        setProfileForm({ name: '', email: '', password: '' })
        await loadCourses()
      } else {
        setMessage(result.error)
      }
    } catch (error) {
      setMessage('Ошибка обновления профиля')
    } finally {
      setIsLoading(false)
    }
  }

  // Удаление аккаунта (каскадное)
  const deleteAccount = async () => {
    setIsLoading(true)
    try {
      if (user.role === 'teacher') {
        // Находим все курсы учителя
        const allCoursesData = await courseService.getAllCourses()
        const teacherCourses = allCoursesData.filter(c => String(c.teacherId) === String(user.id))
        
        // Удаляем записи студентов и сами курсы
        for (const course of teacherCourses) {
          await enrollmentService.deleteEnrollmentsByCourseId(course.id)
          await courseService.deleteCourse(course.id)
        }
      }
      
      if (user.role === 'student') {
        // Удаляем все записи студента
        await enrollmentService.deleteEnrollmentsByStudentId(user.id)
      }
      
      // Удаляем пользователя
      await userService.deleteUser(user.id)
      
      setMessage('Аккаунт удалён')
      setShowDeleteAccountConfirm(false)
      logout()
    } catch (error) {
      setMessage('Ошибка удаления аккаунта')
    } finally {
      setIsLoading(false)
    }
  }

  // ========== УПРАВЛЕНИЕ КУРСАМИ ==========

  // Создание курса
  const createCourse = async (e) => {
    e.preventDefault()
    if (!user || user.role !== 'teacher') return
    
    setIsLoading(true)
    try {
      await courseService.createCourse(newCourse, user)
      setNewCourse({ title: '', description: '', categoryId: '' })
      setMessage('Курс создан!')
      if (page !== 1) {
        setPage(1)
      } else {
        await loadCourses()
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Удаление курса
  const handleDeleteCourse = async (courseId) => {
    setIsLoading(true)
    try {
      await enrollmentService.deleteEnrollmentsByCourseId(courseId)
      await courseService.deleteCourse(courseId)
      setMessage('Курс удалён!')
      setShowConfirm(null)
      
      if (courses.length === 1 && page > 1) {
        setPage(page - 1)
      } else {
        await loadCourses()
      }
    } catch (error) {
      setMessage('Ошибка удаления курса')
    } finally {
      setIsLoading(false)
    }
  }

  // Редактирование курса
  const handleUpdateCourse = async (e) => {
    e.preventDefault()
    if (!editingCourse) return
    
    setIsLoading(true)
    try {
      await courseService.updateCourse(editingCourse.id, editingCourse)
      setEditingCourse(null)
      setMessage('Курс обновлён!')
      await loadCourses()
    } catch (error) {
      setMessage('Ошибка обновления курса')
    } finally {
      setIsLoading(false)
    }
  }

  // ========== ЗАПИСЬ НА КУРСЫ ==========

  // Запись на курс
  const enroll = async (courseId, courseTitle) => {
    setIsLoading(true)
    try {
      await enrollmentService.enroll(user.id, user.name, courseId, courseTitle)
      setMessage('Вы записаны на курс!')
      await loadCourses()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Отмена записи
  const cancelEnrollment = async (courseId) => {
    setIsLoading(true)
    try {
      await enrollmentService.cancelEnrollment(user.id, courseId)
      setMessage('Запись отменена!')
      await loadCourses()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

  const logout = () => {
    setUser(null)
    setPage(1)
    setCourses([])
    setAllCourses([])
    setEditingCourse(null)
    setEnrolledCourseIds([])
    setEditingProfile(false)
    setProfileForm({ name: '', email: '', password: '' })
    setSelectedTeacher('')
    setSearchTerm('')
    setSelectedCategory('')
    setTeachers([])
    setCategories([])
    setMessage('')
  }

  const openEditProfile = () => {
    setProfileForm({
      name: user.name,
      email: user.email,
      password: ''
    })
    setEditingProfile(true)
  }

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedCategory('')
    setSelectedTeacher('')
    setPage(1)
  }

  // ========== РЕНДЕР ==========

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
            <p>💡 Тестовые аккаунты:</p>
            <p>Учитель: teacher@test.com / 123</p>
            <p>Студент: student@test.com / 123</p>
          </div>
        </div>
      </div>
    )
  }

  // Основной интерфейс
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

      {/* Фильтры для студента */}
      {user.role === 'student' && teachers.length > 0 && (
        <div className="filter-section">
          <div className="filter-container">
            <div className="filter-group">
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
            </div>
          </div>
        </div>
      )}

      {/* Поиск и фильтры для всех */}
      <div className="filter-section">
        <div className="filter-container">
          <div className="filter-group">
            <label>🔍 Поиск по названию:</label>
            <input
              type="text"
              placeholder="Поиск..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setPage(1)
              }}
              className="filter-input"
            />
          </div>
          
          {categories.length > 0 && (
            <div className="filter-group">
              <label>📂 Категория:</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value)
                  setPage(1)
                }}
                className="filter-select"
              >
                <option value="">Все категории</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          )}
          
          {(searchTerm || selectedCategory || selectedTeacher) && (
            <button onClick={clearFilters} className="filter-clear">
              ✖️ Сбросить фильтры
            </button>
          )}
        </div>
      </div>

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
            {categories.length > 0 && (
              <select
                value={newCourse.categoryId}
                onChange={e => setNewCourse({...newCourse, categoryId: e.target.value})}
                style={{width: '100%', padding: 10, marginBottom: 10, borderRadius: 8}}
              >
                <option value="">Выберите категорию</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            )}
            <button type="submit">Создать</button>
          </form>
        </div>
      )}

      {/* Форма редактирования курса */}
      {editingCourse && (
        <div className="create-course">
          <h2>✏️ Редактировать курс</h2>
          <form onSubmit={handleUpdateCourse}>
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
            {categories.length > 0 && (
              <select
                value={editingCourse.categoryId || ''}
                onChange={e => setEditingCourse({...editingCourse, categoryId: e.target.value})}
                style={{width: '100%', padding: 10, marginBottom: 10, borderRadius: 8}}
              >
                <option value="">Выберите категорию</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            )}
            <button type="submit">Сохранить</button>
            <button type="button" onClick={() => setEditingCourse(null)} style={{marginLeft: 10, background: '#999'}}>Отмена</button>
          </form>
        </div>
      )}

      {/* Список курсов */}
      <div className="courses">
        <h2>Доступные курсы</h2>
        
        {isLoading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Загрузка...</p>
          </div>
        ) : courses.length === 0 ? (
          <p style={{ textAlign: 'center', padding: 40 }}>Нет доступных курсов</p>
        ) : (
          <div className="course-grid">
            {courses.map(course => {
              const isEnrolled = enrolledCourseIds.includes(String(course.id))
              const category = categories.find(c => String(c.id) === String(course.categoryId))
              
              return (
                <div key={course.id} className="course-card">
                  <h3>{course.title}</h3>
                  <p>{course.description || 'Нет описания'}</p>
                  {category && (
                    <div className="category">📂 {category.name}</div>
                  )}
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
        
        {totalPages > 1 && !isLoading && (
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
              <button onClick={() => handleDeleteCourse(showConfirm)} style={{background: '#e74c3c'}}>Да, удалить</button>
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