const API_URL = 'http://localhost:3000'
import { UserDTO } from '../dto/userDTO'

export const userService = {
  // Вход в систему
  async login(email, password) {
    const res = await fetch(`${API_URL}/users?email=${email}&password=${password}`)
    const users = await res.json()
    
    if (users && users.length > 0) {
      return UserDTO.fromResponse(users[0])
    }
    return null
  },

  // Регистрация
  async register(userData) {
    const res = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(UserDTO.toRequest(userData))
    })
    
    if (res.ok) {
      const data = await res.json()
      return { success: true, user: UserDTO.fromResponse(data.user) }
    } else {
      const error = await res.json()
      return { success: false, error: error.error }
    }
  },

  // Обновление профиля
  async updateProfile(userId, currentUser, updates) {
    const updateData = UserDTO.toUpdate(currentUser, updates)
    
    // Убираем поля, которые не нужно отправлять
    if (!updateData.password) {
      delete updateData.password
    }
    
    const res = await fetch(`${API_URL}/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData)
    })
    
    if (res.ok) {
      const updatedUser = await res.json()
      return { success: true, user: UserDTO.fromResponse(updatedUser) }
    }
    return { success: false, error: 'Ошибка обновления' }
  },

  // Удаление аккаунта
  async deleteUser(userId) {
    await fetch(`${API_URL}/users/${userId}`, { method: 'DELETE' })
  },

  // Получить всех учителей (для фильтра)
  async getTeachers() {
    const res = await fetch(`${API_URL}/users?role=teacher`)
    let teachers = await res.json()
    if (!Array.isArray(teachers)) {
      teachers = Object.values(teachers).filter(t => t && t.id)
    }
    return teachers.map(t => t.name)
  },

  // Получить уникальные имена учителей
  async getUniqueTeacherNames() {
    const names = await this.getTeachers()
    return [...new Set(names)]
  }
}