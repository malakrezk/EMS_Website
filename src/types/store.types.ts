export interface Product {
  id: string
  name: string
  partNumber: string
  category: string
  shortDescription: string
  stock: string
  price: number | null
  image: string
  /** Further photographs of the product, shown after `image` in its gallery. */
  gallery?: string[]
  /** Where the manufacturer's datasheet for the product is served from, once the file is held in `public/`. */
  datasheet?: string
}

export interface CartItem extends Pick<Product, 'id' | 'name' | 'partNumber' | 'price' | 'image'> {
  quantity: number
}

export interface Customer {
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  company?: string
  notes: string
}

export interface OrderRequest {
  orderNumber: string
  customer: Customer
  items: (Pick<CartItem, 'id' | 'name' | 'partNumber' | 'quantity'> & Partial<Pick<CartItem, 'price' | 'image'>>)[]
  totalQuantity: number
  date: string
}
