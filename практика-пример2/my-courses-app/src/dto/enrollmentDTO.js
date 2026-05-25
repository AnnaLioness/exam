// DTO для записи на курс
export class EnrollmentDTO {
  constructor(data) {
    this.id = data.id
    this.studentId = data.studentId
    this.courseId = data.courseId
    this.studentName = data.studentName
    this.courseTitle = data.courseTitle
    this.createdAt = data.createdAt
  }

  // Для отправки на сервер (запись на курс)
  static toRequest(studentId, studentName, courseId, courseTitle) {
    return {
      studentId,
      courseId,
      studentName,
      courseTitle,
      createdAt: new Date().toISOString().split('T')[0]
    }
  }

  // Для ответа от сервера
  static fromResponse(data) {
    return new EnrollmentDTO(data)
  }
}