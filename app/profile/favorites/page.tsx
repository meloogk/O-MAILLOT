'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
 import { Produit } from '@/lib/types';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ;

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<Produit[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        toast.error('Vous devez être connecté');
        router.push('/auth/login');
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken();
        console.log('Appel à /infos_utilisateur pour favoris:', idToken.substring(0, 10) + '...');
        const userRes = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });

        if (!userRes.ok) {
          const errorData = await userRes.json();
          throw new Error(errorData.message || 'Échec de la récupération des données utilisateur');
        }

        const userData = await userRes.json();
        console.log('Données utilisateur:', userData);

        if (!userData.favoris || userData.favoris.length === 0) {
          setFavorites([]);
          setIsLoading(false);
          return;
        }

        console.log('Appel à /api/produits/favoris:', userData.favoris);
        const productsRes = await fetch(`${BACKEND_URL}/api/get_favoris`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ productIds: userData.favoris }),
        });

        if (!productsRes.ok) {
          const errorData = await productsRes.json();
          throw new Error(errorData.message || 'Échec de la récupération des favoris');
        }

        const productsData = await productsRes.json();
        console.log('Produits favoris:', productsData);
        setFavorites(productsData);
      } catch (error: any) {
        console.error('Erreur récupération favoris:', error);
        toast.error(error.message || 'Impossible de charger les favoris');
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, auth]);

  const filteredFavorites = favorites.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.teams.some((team) => team.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const handleAddToCart = async (product: Produit, size: string) => {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        toast.error('Vous devez être connecté');
        router.push('/auth/login');
        return;
      }

      const idToken = await firebaseUser.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/panier`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId: product.id, size, quantity: 1 }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Erreur lors de l’ajout au panier');
      }

      toast.success(`${product.name} (Taille: ${size}) ajouté au panier`);
    } catch (error: any) {
      console.error('Erreur ajout au panier:', error);
      toast.error(error.message || 'Erreur lors de l’ajout au panier');
    }
  };

  const handleToggleFavorite = async (productId: string) => {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        toast.error('Vous devez être connecté');
        router.push('/auth/login');
        return;
      }

      const idToken = await firebaseUser.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/remove_favoris`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Erreur lors du retrait des favoris');
      }

      setFavorites((prev) => prev.filter((product) => product.id !== productId));
      toast.success('Retiré des favoris');
    } catch (error: any) {
      console.error('Erreur retrait favori:', error);
      toast.error(error.message || 'Erreur lors du retrait des favoris');
    }
  };

  if (isLoading) {
    return <div className="p-6">Chargement...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Mes Favoris</h1>

      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Rechercher un maillot..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {filteredFavorites.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">Aucun favori trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFavorites.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                isFavorite={true}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}