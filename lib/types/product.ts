export type Taille = {
  taille: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  quantité: number;
};

export interface Produit {
  _id: string;
  titre: string;
  description?: string;
  prix: number;
  catégorie: string;
  équipe: string;
  ligue: string;
  badges: string[];
  stock: number;
  tailles: { taille: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'; quantité: number }[];
  images: string[];
  enVedette: boolean;
  season?: string;
  isHome: boolean;
  discount: number;
  avis: string[];
  createdAt: string;
  updatedAt: string;
  price: {
    XOF: number;
    EUR: number;
    USD: number;
  };
  reductionAppliquée: number;
}


export interface Favoris {
  utilisateur: string;
  produits: {
    _id: string;
    nom: string;
    prix: number;
    discount?: number;
    tailles: { taille: string; quantité: number }[];
    price: {
      XOF: number;
      EUR: number;
      USD: number;
    };
  }[];
  reductionAppliquée: number;
  createdAt: string;
  updatedAt: string;
}

export interface Adresse {
  rue?: string;
  ville?: string;
  codePostal?: string;
  pays?: string;
}

export type Categorie = {
  _id: string;
  nom: string;
  crééLe?: string;
  misÀJourLe?: string;
  count?: number;
  ligue: string; // ou Ligue
  logo?: string;
};

export type Equipe = {
  _id: string;
  nom: string;
  logo?: string;
  ligue?: string;
  pays?: string;
  crééLe?: string;
  misÀJourLe?: string;
};

export type Ligue = {
  _id: string;
  nom: string;
  logo?: string;
  pays?: string;
  crééLe?: string;
  misÀJourLe?: string;
};

export type Badge = {
  _id: string;
  nom: string;
  image?: string;
  crééLe?: string;
  misÀJourLe?: string;
};

export type Avis = {
  _id: string;
  utilisateur: string ; // string (ObjectId) ou Utilisateur si populé
  produit: string | Produit; // string (ObjectId) ou Product si populé
  note: 1 | 2 | 3 | 4 | 5;
  commentaire?: string;
  crééLe: string; // ISO date
};

export type CartItem = {
  _id: string;
  produit: Produit;
  taille: string;
  quantité: number;
  price: { XOF: number; EUR: number; USD: number };
};

export interface Panier {
  _id: string;
  utilisateur?: string;
  sessionId?: string;
  articles: {
    _id: string;
    produit: {
      _id: string;
      nom: string;
      prix: number;
      discount?: number;
      tailles: { taille: string; quantité: number }[];
    };
    taille: string;
    quantité: number;
    price: {
      XOF: number;
      EUR: number;
      USD: number;
    };
    total: {
      XOF: number;
      EUR: number;
      USD: number;
    };
  }[];
  prixTotalOriginal: number;
  prixTotal: {
    XOF: number;
    EUR: number;
    USD: number;
  };
  reductionAppliquée: number;
  createdAt: string;
  updatedAt: string;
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



export interface HistoriquePaiement {
  _id: string;
  commande: {
    _id: string;
    prixTotal: {
      FCFA: number;
      EUR: number;
      USD: number;
    };
  };
  méthode: 'carte' | 'paypal' | 'stripe';
  statut: 'en attente' | 'payée' | 'échouée' | 'remboursée';
  montant: {
    FCFA: number;
    EUR: number;
    USD: number;
  };
  devise: 'FCFA' | 'EUR' | 'USD';
  détails?: object;
  transactionId?: string;
  datePaiement: string;
  pointsAjoutés?: number;
  reductionAppliquée?: number;
  crééLe: string;
}

export interface Commande {
  _id: string;
  utilisateur: string; // Référence à Utilisateur._id
  articles: {
    produit: {
      _id: string;
      titre: string;
      prix: number;
      discount: number;
      images: string[];
      tailles: { taille: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'; quantité: number }[];
      price: {
        XOF: number;
        EUR: number;
        USD: number;
      };
    };
    taille: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
    quantité: number;
  }[];
  montantTotal: {
    XOF: number;
    EUR: number;
    USD: number;
  };
  reductionAppliquée: number; // Réduction basée sur calculerNiveau
  adresseLivraison: {
    rue: string;
    ville: string;
    codePostal: string;
    pays: string;
  };
  statut: 'en_attente' | 'payée' | 'expédiée' | 'livrée' | 'annulée';
  dateLivraisonPrévue: string; // ISO 8601 (ex. "2025-07-30T00:00:00.000Z")
  paiement: string; // Référence à Paiement._id
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
   méthode: 'carte' | 'paypal' | 'stripe' | 'cash' | 'mobile money';
}



// Interface pour la réponse API enrichie
export interface HistoriquePaiementResponse {
  _id: string;
  commande: {
    _id: string;
    prixTotal: {
      XOF: number;
      EUR: number;
      USD: number;
    };
    // Autres champs de Commande si nécessaire
  };
  utilisateur: {
    _id: string;
    nom: string;
    email: string;
  };
  méthode: 'carte' | 'paypal' | 'stripe';
  statut: 'en attente' | 'payée' | 'échouée' | 'remboursée';
  montant: {
    FCFA: number;
    EUR: number;
    USD: number;
  };
  devise: 'FCFA' | 'EUR' | 'USD';
  détails?: object;
  transactionId?: string;
  datePaiement: string;
  pointsAjoutés?: number;
  reductionAppliquée?: number;
  crééLe: string;
}

export interface Paiement {
  _id: string;
  commande: string;
  utilisateur: string;
  méthode: 'carte' | 'paypal' | 'stripe';
  statut: 'en attente' | 'payée' | 'échouée' | 'remboursée';
  montant: number;
  devise: 'XOF' | 'EUR' | 'USD';
  détails?: object;
  transactionId?: string;
  datePaiement: string;
  createdAt: string;
  updatedAt: string;
}


export interface Recompense {
  niveauActuel: string;
  pointsRequis: number;
  recompenses: {
    reduction: number;
    livraisonsGratuites: number;
    articlesOfferts: number;
  };
  progression: number;
  pointsPourNiveauSuivant: number;
  pointsFidélité: number;
  tousLesNiveaux: Array<{
    nom: string;
    pointsRequis: number;
    recompenses: { reduction: number; livraisonsGratuites: number; articlesOfferts: number };
  }>;
  codeParrainage: string;
  personnesParrainees: Array<{ id: string; nom: string; email: string }>;
  pointsParrainage: number;
  defis: Array<{
    _id: string;
    nom: string;
    description: string;
    points: number;
    critere: { type: 'achat' | 'parrainage' | 'connexion'; valeur: number };
  }>;
}


export interface Utilisateur {
  _id: string;
  nom: string;
  email: string;
  typeConnexion: 'email' | 'google.com' | 'facebook.com' | 'github.com' | 'apple.com' | 'microsoft.com';
  uidFirebase?: string;
  rôle: 'utilisateur' | 'admin';
  adresse?: {
    rue: string;
    ville: string;
    codePostal: string;
    pays: string;
  };
  telephone?: string;
  photo?: string; // URL Cloudinary
  favoris: string[]; // Références à Produit._id
  pointsFidélité: number;
  actif: boolean;
  codeParrainage: string;
  personnesParrainees: string[]; // Références à Utilisateur._id
  pointsParrainage: number;
  reductionAppliquée: number; // Champ virtuel
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface UtilisateurResponse {
  id: string;
  nom: string;
  email: string;
  typeConnexion?: 'email' | 'google.com' | 'facebook.com' | 'github.com' | 'apple.com' | 'microsoft.com';
  uidFirebase?: string | null;
  rôle: 'utilisateur' | 'admin';
  adresse?: Adresse;
  telephone?: string;
  photo?: string;
  favoris: Produit[];
  historiquePaiements: HistoriquePaiement[];
  recompenses: Recompense;
  crééLe: string;
}

export interface Defi {
  _id: string;
  nom: string;
  description: string;
  points: number;
  critere: {
    type: 'achat' | 'parrainage' | 'connexion';
    valeur: number;
  };
  actif: boolean;
  crééLe: string;
}



export interface ProductCardProps {
  product: Produit;
  equipeNom?: string;
  categorieNom?: string;
  ligueNom?: string;
  onAddToCart?: (product: Produit, size: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
}

export interface ProductGridProps {
  products: Produit[];
  equipes: { [key: string]: string };
  categories: { [key: string]: string };
  ligues: { [key: string]: string };
  favoris: string[];
  onAddToCart: (product: Produit, size: string) => void;
  onToggleFavorite: (productId: string) => void;
  loading?: boolean;
}

export type ArticleCommande = {
  produit: string | Produit;
  quantité: number;
  taille: string;
};



 

export type Facture = {
  _id?: string;
  numéroFacture?: string;
  paiement: string | Paiement;
  commande: string | Commande;
  utilisateur: {
    _id: string;
    nom: string;
    email: string;
  };
  articles: Array<{
    produit: Produit;
    quantité: number;
    taille: string;
    price: { XOF: number; EUR: number; USD: number };
    total: { XOF: number; EUR: number; USD: number };
  }>;
  prixTotal: { XOF: number; EUR: number; USD: number };
  adresseLivraison: { rue: string; ville: string; codePostal: string; pays: string };
  paiementDetails: {
    méthode: 'carte' | 'paypal' | 'stripe';
    statut: 'en attente' | 'payée' | 'échouée' | 'remboursée';
    montant: { FCFA: number; EUR: number; USD: number };
    transactionId?: string;
    datePaiement: string;
  };
  statutCommande: 'en attente' | 'expédiée' | 'livrée' | 'annulée';
  dateFacture: string;
  mentionsLégales?: string;
  crééLe?: string;
  misÀJourLe?: string;
};

export interface UtilisateurResponse {
  id: string;
  nom: string;
  email: string;
  typeConnexion?: 'email' | 'google.com' | 'facebook.com' | 'github.com' | 'apple.com' | 'microsoft.com';
  uidFirebase?: string | null;
  rôle: 'utilisateur' | 'admin';
  adresse?: Adresse;
  telephone?: string;
  photo?: string;
  favoris: Produit[];
  historiquePaiements: HistoriquePaiement[];
  recompenses: Recompense;
  crééLe: string;
}

export interface ProductFiltersProps {
  categories: Categorie[];
  leagues: Ligue[];
  teams: Equipe[];
  badges: Badge[];
  onFilterChange: (filters: FilterValues) => void;
}

export interface CartItemProps {
  item: CartItem;
  product: Produit;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
}

export interface CartSummaryProps {
  subtotal: { XOF: number; EUR: number; USD: number };
  shipping: { XOF: number; EUR: number; USD: number };
  total: { XOF: number; EUR: number; USD: number };
  onCheckout: () => void;
}