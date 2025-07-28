'use client';

import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase'; // Importer auth depuis firebase_client
import { toast } from 'sonner';

interface User {
  nom: string;
  email: string;
  photo?: string;
  rôle?: string;
  [key: string]: any;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
}

const UserContext = createContext<UserContextType>({
  user: null,
  setUser: () => {},
});

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        console.log('Aucun utilisateur connecté dans UserContext');
        setUser(null);
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        console.log('Appel à /api/infos_utilisateur dans UserContext avec token:', idToken.substring(0, 10) + '...');
        const res = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || 'Échec de la récupération du profil');
        }

        const data = await res.json();
        console.log('Données utilisateur reçues dans UserContext:', data);
        setUser({
          nom: data.nom || 'Utilisateur',
          email: data.email,
          photo: data.photo || '/avatars/01.png',
          rôle: data.rôle,
          id: data.id,
          typeConnexion: data.typeConnexion,
          uidFirebase: data.uidFirebase,
          adresse: data.adresse,
          telephone: data.telephone,
          favoris: data.favoris,
          pointsFidélité: data.pointsFidélité,
          codeParrainage: data.codeParrainage,
          personnesParrainees: data.personnesParrainees,
          pointsParrainage: data.pointsParrainage,
          totalEarned: data.totalEarned,
          reductionAppliquée: data.reductionAppliquée,
          badges: data.badges,
          achievements: data.achievements,
          streaks: data.streaks,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        });
        localStorage.setItem('token', idToken);
      } catch (error) {
        console.error('Erreur dans UserContext:', error);
        setUser(null);
        toast.error('Impossible de charger le profil utilisateur');
      }
    });

    return () => unsubscribe();
  }, [auth, BACKEND_URL]);

  const contextValue = useMemo(() => ({ user, setUser }), [user]);

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
};