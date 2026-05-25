// DTO для пользователя
export class UserDTO {
  constructor(data) {
    this.id = data.id
    this.email = data.email
    this.name = data.name
    this.role = data.role
    // Пароль не включаем в DTO для безопасности!
  }

  // Для отправки на сервер (регистрация)
  static toRequest(userData) {
    return {
      email: userData.email,
      password: userData.password,
      name: userData.name,
      role: userData.role || 'student'
    }
  }

  // Для ответа от сервера
  static fromResponse(data) {
    return new UserDTO(data)
  }

  // Для обновления профиля
  static toUpdate(userData, updates) {
    return {
      name: updates.name || userData.name,
      email: updates.email || userData.email,
      password: updates.password || undefined
    }
  }
}