'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { User, Heart, ShoppingBag, Settings, LogOut, Shield } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface ProfileLayoutProps {
  readonly children: ReactNode;
}

interface Utilisateur {
  nom: string;
  email: string;
  photo?: string;
  rôle: 'utilisateur' | 'admin';
}

export default function ProfileLayout({ children }: ProfileLayoutProps) {
  const [user, setUser] = useState<Utilisateur | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        console.log('Aucun utilisateur authentifié, redirection vers /auth/login');
        localStorage.removeItem('token');
        setUser(null);
        setLoading(false);
        toast.error('Vous devez être connecté');
        router.push('/auth/login');
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        localStorage.setItem('token', idToken);
        console.log('Appel à /api/infos_utilisateur avec token:', idToken.substring(0, 10) + '...');

        const res = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
        });

        const userData = await res.json();
        console.log('Réponse /api/infos_utilisateur:', {
          status: res.status,
          ok: res.ok,
          data: userData,
        });

        if (!res.ok) {
          if (res.status === 401) {
            throw new Error('Session expirée, veuillez vous reconnecter');
          }
          if (res.status === 404) {
            throw new Error('Utilisateur non trouvé dans la base de données');
          }
          throw new Error(userData.message || 'Échec de la récupération des données');
        }

        if (!userData || !userData.nom || !userData.email) {
          throw new Error('Données utilisateur incomplètes ou absentes');
        }

        setUser({
          nom: userData.nom || 'Utilisateur',
          email: userData.email || '',
          photo: userData.photo || '/avatars/01.png',
          rôle: userData.rôle || 'utilisateur',
        });
        setLoading(false);
      } catch (err: any) {
        console.error('Erreur lors de la récupération des données utilisateur:', {
          message: err.message,
          stack: err.stack,
        });
        toast.error(err.message || 'Impossible de charger les données utilisateur');
        localStorage.removeItem('token');
        setUser(null);
        setLoading(false);
        router.push('/auth/login');
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      console.log('Tentative de déconnexion');
      await signOut(auth);
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      setUser(null);
      toast.success('Déconnexion réussie');
      router.push('/auth/login');
    } catch (err: any) {
      console.error('Erreur lors de la déconnexion:', {
        message: err.message,
        stack: err.stack,
      });
      toast.error('Erreur lors de la déconnexion');
    }
  };

  const menuItems = [
    { title: 'Mon Profil', href: '/profile', icon: <User className="h-6 w-6" /> },
    { title: 'Mes Commandes', href: '/profile/orders', icon: <ShoppingBag className="h-6 w-6" /> },
    { title: 'Mes Favoris', href: '/profile/favorites', icon: <Heart className="h-6 w-6" /> },
    { title: 'Mes Récompenses', href: '/profile/rewards', icon: <Shield className="h-6 w-6" /> },
    { title: 'Paramètres', href: '/profile/settings', icon: <Settings className="h-6 w-6" /> },
    ...(user?.rôle === 'admin'
      ? [{ title: 'Dashboard Admin', href: '/admin/dashboard', icon: <Shield className="h-6 w-6" /> }]
      : []),
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen text-gray-500 dark:text-gray-400">
        Chargement du profil...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex justify-center items-center h-screen text-gray-500 dark:text-gray-400">
        Aucun utilisateur connecté.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <aside className="md:col-span-1">
            <div className="bg-gradient-to-b from-blue-50 to-green-50 dark:from-gray-800 dark:to-gray-900 rounded-xl shadow-md p-8">
              <div className="flex flex-col items-center space-y-4 mb-8">
                <Avatar className={`h-16 w-16 border-2 ${user.rôle === 'admin' ? 'border-blue-600' : 'border-green-600'}`}>
                  <AvatarImage src={user.photo} alt={user.nom} />
                  <AvatarFallback>{user.nom.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="text-center">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{user.nom}</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                  {user.rôle === 'admin' && (
                    <span className="inline-block mt-2 bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded-full">
                      Admin
                    </span>
                  )}
                </div>
              </div>

              <nav className="space-y-3">
                <div className="flex flex-row md:flex-col overflow-x-auto md:overflow-x-visible gap-3">
                  {menuItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300 hover:scale-105',
                        pathname === item.href
                          ? 'bg-blue-600 text-white dark:bg-blue-700'
                          : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700',
                      )}
                    >
                      {item.icon}
                      <span className="text-base">{item.title}</span>
                    </Link>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-red-500 hover:bg-red-600 hover:text-white dark:hover:bg-red-700 rounded-lg transition-all duration-300"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-3 h-6 w-6" />
                  Déconnexion
                </Button>
              </nav>
            </div>
          </aside>

          <main className="md:col-span-3">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-8">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}