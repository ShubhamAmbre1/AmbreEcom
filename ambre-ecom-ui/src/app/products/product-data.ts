export interface Product {
  id: number;
  name: string;
  category: string;
  sku: string;
  price: number;
  originalPrice?: number;
  stock: number;
  description: string;
  image: string;
  rating: number;
  reviews: number;
  label?: string;
}

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    sku: 'EL-1001',
    price: 2499,
    originalPrice: 2999,
    stock: 18,
    description: 'Comfortable wireless headphones with clear sound and an easy all-day fit.',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    rating: 4.8,
    reviews: 128,
    label: 'Popular'
  },
  {
    id: 2,
    name: 'Everyday Watch',
    category: 'Accessories',
    sku: 'AC-1002',
    price: 4999,
    stock: 7,
    description: 'A simple, reliable watch with a clean everyday design.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    rating: 4.7,
    reviews: 86
  },
  {
    id: 3,
    name: 'Running Shoes',
    category: 'Fashion',
    sku: 'FA-1003',
    price: 3299,
    stock: 3,
    description: 'Lightweight running shoes with a comfortable cushioned sole.',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
    rating: 4.9,
    reviews: 204,
    label: 'Low stock'
  },
  {
    id: 4,
    name: 'Desk Lamp',
    category: 'Home & Living',
    sku: 'HM-1004',
    price: 1899,
    stock: 12,
    description: 'A practical desk lamp with a warm, adjustable light.',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    rating: 4.6,
    reviews: 57
  },
  {
    id: 5,
    name: 'Canvas Tote Bag',
    category: 'Fashion',
    sku: 'FA-1005',
    price: 1299,
    stock: 21,
    description: 'A useful everyday tote with room for your daily essentials.',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80',
    rating: 4.5,
    reviews: 42,
    label: 'New'
  },
  {
    id: 6,
    name: 'Portable Speaker',
    category: 'Electronics',
    sku: 'EL-1006',
    price: 3599,
    stock: 9,
    description: 'Compact speaker with rich sound for home or travel.',
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80',
    rating: 4.8,
    reviews: 73
  }
];
