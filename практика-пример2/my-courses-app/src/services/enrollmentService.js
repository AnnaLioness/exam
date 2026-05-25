const API_URL = 'http://localhost:3000'
import { EnrollmentDTO } from '../dto/enrollmentDTO'

export const enrollmentService = {
  // Получить записи студента
  async getStudentEnrollments(studentId) {
    const res = await fetch(`${API_URL}/enrollments?studentId=${studentId}`)
    let enrollments = await res.json()
    if (!Array.isArray(enrollments)) {
      enrollments = Object.values(enrollments).filter(e => e && e.id)
    }
    return enrollments.map(e => EnrollmentDTO.fromResponse(e))
  },

  // Получить ID курсов, на которые записан студент
  async getEnrolledCourseIds(studentId) {
    const enrollments = await this.getStudentEnrollments(studentId)
    return enrollments.map(e => String(e.courseId))
  },

  // Проверить, записан ли студент на курс
  async isEnrolled(studentId, courseId) {
    const res = await fetch(`${API_URL}/enrollments?studentId=${studentId}&courseId=${courseId}`)
    let existing = await res.json()
    if (!Array.isArray(existing)) {
      existing = Object.values(existing).filter(e => e && e.id)
    }
    return existing.length > 0
  },

  // Записать студента на курс
  async enroll(studentId, studentName, courseId, courseTitle) {
    const isAlreadyEnrolled = await this.isEnrolled(studentId, courseId)
    if (isAlreadyEnrolled) {
      throw new Error('Вы уже записаны на этот курс')
    }
    
    const enrollment = EnrollmentDTO.toRequest(studentId, studentName, courseId, courseTitle)
    const res = await fetch(`${API_URL}/enrollments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enrollment)
    })
    
    if (!res.ok) throw new Error('Ошибка записи на курс')
    return await res.json()
  },

  // Отменить запись
  async cancelEnrollment(studentId, courseId) {
    const res = await fetch(`${API_URL}/enrollments?studentId=${studentId}&courseId=${courseId}`)
    let enrollments = await res.json()
    if (!Array.isArray(enrollments)) {
      enrollments = Object.values(enrollments).filter(e => e && e.id)
    }
    
    if (enrollments.length === 0) {
      throw new Error('Вы не записаны на этот курс')
    }
    
    await fetch(`${API_URL}/enrollments/${enrollments[0].id}`, { method: 'DELETE' })
  },

  // Удалить все записи на курс (при удалении курса)
  async deleteEnrollmentsByCourseId(courseId) {
    const res = await fetch(`${API_URL}/enrollments?courseId=${courseId}`)
    let enrollments = await res.json()
    if (!Array.isArray(enrollments)) {
      enrollments = Object.values(enrollments).filter(e => e && e.id)
    }
    
    for (const enrollment of enrollments) {
      await fetch(`${API_URL}/enrollments/${enrollment.id}`, { method: 'DELETE' })
    }
  },

  // Удалить все записи студента (при удалении аккаунта)
  async deleteEnrollmentsByStudentId(studentId) {
    const res = await fetch(`${API_URL}/enrollments?studentId=${studentId}`)
    let enrollments = await res.json()
    if (!Array.isArray(enrollments)) {
      enrollments = Object.values(enrollments).filter(e => e && e.id)
    }
    
    for (const enrollment of enrollments) {
      await fetch(`${API_URL}/enrollments/${enrollment.id}`, { method: 'DELETE' })
    }
  }
}