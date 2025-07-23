import { Categorie,Product,Equipe,Ligue,Badge,CartItem} from "../types";

export interface ProductCardProps {
  product: Product;
  equipeNom?: string;
  categorieNom?: string;
  ligueNom?: string;
  onAddToCart?: (product: Product, size: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
}

export interface ProductGridProps {
  products: Product[];
  equipes: { [key: string]: string };
  categories: { [key: string]: string };
  ligues: { [key: string]: string };
  favoris: string[];
  onAddToCart: (product: Product, size: string) => void;
  onToggleFavorite: (productId: string) => void;
  loading?: boolean;
}

export interface FilterValues {
  search?: string;
  catégorie?: string;
  ligue?: string;
  équipe?: string;
  badges?: string[];
  minStock?: number;
  enVedette?: boolean | null;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price-asc" | "price-desc";
}

export interface FilterValues {
  search?: string;
  catégorie?: string;
  ligue?: string;
  équipe?: string;
  badges?: string[];
  minStock?: number;
  enVedette?: boolean | null;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price-asc" | "price-desc";
}

export interface ProductFiltersProps {
  categories: Categorie[];
  leagues: Ligue[];
  teams: Equipe[];
  badges: Badge[];
  onFilterChange: (filters: FilterValues) => void;
}

export interface CartSummaryProps {
  subtotal: { XOF: number; EUR: number; USD: number };
  shipping: { XOF: number; EUR: number; USD: number };
  total: { XOF: number; EUR: number; USD: number };
  onCheckout: () => void;
}


export interface CartItemProps {
  item: CartItem;
  product: Product;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
}