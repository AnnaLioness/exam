const API_URL = 'http://localhost:3000'
import { CourseDTO } from '../dto/courseDTO'

export const courseService = {
  // Получить все курсы
  async getAllCourses() {
    const res = await fetch(`${API_URL}/courses`)
    let data = await res.json()
    if (!Array.isArray(data)) {
      data = Object.values(data).filter(item => item && item.id)
    }
    return data.map(course => CourseDTO.fromResponse(course))
  },

  // Фильтрация курсов (бизнес-логика)
  filterCourses(courses, filters) {
    let filtered = [...courses]
    
    // Для учителя - только его курсы
    if (filters.userRole === 'teacher' && filters.userId) {
      filtered = filtered.filter(c => String(c.teacherId) === String(filters.userId))
    }
    
    // Для студента - фильтр по учителю
    if (filters.userRole === 'student' && filters.selectedTeacher) {
      filtered = filtered.filter(c => c.teacherName === filters.selectedTeacher)
    }
    
    // Поиск по названию
    if (filters.searchTerm) {
      filtered = filtered.filter(c => 
        c.title.toLowerCase().includes(filters.searchTerm.toLowerCase())
      )
    }
    
    // Фильтр по категории
    if (filters.categoryId) {
      filtered = filtered.filter(c => String(c.categoryId) === String(filters.categoryId))
    }
    
    return filtered
  },

  // Создать курс
  async createCourse(courseData, user) {
    const newCourse = CourseDTO.toRequest(courseData, user)
    const res = await fetch(`${API_URL}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCourse)
    })
    
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error)
    }
    return await res.json()
  },

  // Обновить курс
  async updateCourse(courseId, courseData) {
    const updateData = CourseDTO.toUpdate(courseData)
    const res = await fetch(`${API_URL}/courses/${courseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData)
    })
    
    if (!res.ok) throw new Error('Ошибка обновления')
    return await res.json()
  },

  // Удалить курс
  async deleteCourse(courseId) {
    await fetch(`${API_URL}/courses/${courseId}`, { method: 'DELETE' })
  },

  // Обновить имя учителя во всех его курсах
  async updateTeacherNameInCourses(teacherId, newName) {
    const courses = await this.getAllCourses()
    const teacherCourses = courses.filter(c => String(c.teacherId) === String(teacherId))
    
    for (const course of teacherCourses) {
      await fetch(`${API_URL}/courses/${course.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacherName: newName })
      })
    }
  }
}