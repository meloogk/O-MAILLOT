'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ;

interface Order {
  id: string;
  date: string;
  total: number;
  currency: 'XOF' | 'EUR' | 'USD';
  status: string;
  items: { name: string; size: string; quantity: number }[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [userCurrency, setUserCurrency] = useState<'XOF' | 'EUR' | 'USD'>('EUR');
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
        console.log('Appel à /api/commandes:', idToken.substring(0, 10) + '...');
        const res = await fetch(`${BACKEND_URL}/api/get_commandes`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || 'Échec de la récupération des commandes');
        }

        const ordersData = await res.json();
        console.log('Commandes reçues:', ordersData);
        setOrders(ordersData);

        // Récupérer la devise préférée de l'utilisateur depuis /infos_utilisateur
        const userRes = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });

        if (userRes.ok) {
          const userData = await userRes.json();
          setUserCurrency(userData.currency || 'EUR');
        }
      } catch (error: any) {
        console.error('Erreur récupération commandes:', error);
        toast.error(error.message || 'Impossible de charger les commandes');
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, auth]);

  const filteredOrders = orders.filter(
    (order) =>
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.items.some((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const formatTotal = (total: number, currency: string) => {
    switch (currency) {
      case 'XOF':
        return `${total.toFixed(0)} XOF`;
      case 'EUR':
        return `${total.toFixed(2)} €`;
      case 'USD':
        return `${total.toFixed(2)} $`;
      default:
        return `${total.toFixed(2)} €`;
    }
  };

  if (isLoading) {
    return <div className="p-6">Chargement...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Mes Commandes</h1>

      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Rechercher une commande..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Commande</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Articles</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">
                  Aucune commande trouvée
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{new Date(order.date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <ul className="space-y-1">
                      {order.items.map((item, index) => (
                        <li key={index} className="text-sm">
                          {item.name} - Taille {item.size} (x{item.quantity})
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                  <TableCell>{formatTotal(order.total, userCurrency)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        order.status === 'Livré'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                      }
                    >
                      {order.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}