const API_URL = 'http://localhost:3000'
import { CategoryDTO } from '../dto/categoryDTO'

export const categoryService = {
  // Получить все категории
  async getAllCategories() {
    const res = await fetch(`${API_URL}/categories`)
    let data = await res.json()
    if (!Array.isArray(data)) {
      data = Object.values(data).filter(item => item && item.id)
    }
    return data.map(cat => CategoryDTO.fromResponse(cat))
  },

  // Получить категорию по ID
  async getCategoryById(id) {
    const categories = await this.getAllCategories()
    return categories.find(c => String(c.id) === String(id))
  },

  // Получить название категории по ID
  async getCategoryName(id) {
    const category = await this.getCategoryById(id)
    return category ? category.name : null
  }
}