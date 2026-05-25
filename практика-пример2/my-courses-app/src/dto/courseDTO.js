// DTO для курса
export class CourseDTO {
  constructor(data) {
    this.id = data.id
    this.title = data.title
    this.description = data.description
    this.teacherId = data.teacherId
    this.teacherName = data.teacherName
    this.categoryId = data.categoryId
    this.createdAt = data.createdAt
  }

  // Для отправки на сервер (создание)
  static toRequest(courseData, user) {
    return {
      title: courseData.title,
      description: courseData.description,
      teacherId: user.id,
      teacherName: user.name,
      categoryId: courseData.categoryId || null,
      createdAt: new Date().toISOString().split('T')[0]
    }
  }

  // Для ответа от сервера
  static fromResponse(data) {
    return new CourseDTO(data)
  }

  // Для обновления
  static toUpdate(courseData) {
    return {
      title: courseData.title,
      description: courseData.description,
      categoryId: courseData.categoryId
    }
  }
}