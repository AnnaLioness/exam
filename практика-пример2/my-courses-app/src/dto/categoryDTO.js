// DTO для категории
export class CategoryDTO {
  constructor(data) {
    this.id = data.id
    this.name = data.name
  }

  static fromResponse(data) {
    return new CategoryDTO(data)
  }
}