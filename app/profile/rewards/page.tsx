'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Trophy, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge'; // Ajout de l'importation manquante
import RewardsOverview from '@/components/rewards/RewardsOverview';
import BadgeCard from '@/components/rewards/BadgeCard';
import AchievementCard from '@/components/rewards/AchievementCard';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export default function RewardsPage() {
  const [userRewards, setUserRewards] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        toast.error('Vous devez être connecté');
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        router.push('/auth/login');
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        localStorage.setItem('token', idToken);
        console.log('Appel à /api/recompenses avec token:', idToken.substring(0, 10) + '...');
        const rewardsRes = await fetch(`${BACKEND_URL}/api/recompenses`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!rewardsRes.ok) {
          const errorData = await rewardsRes.json();
          throw new Error(errorData.message || 'Échec de la récupération des récompenses');
        }

        const rewardsData = await rewardsRes.json();
        console.log('Récompenses reçues:', rewardsData);
        setUserRewards(rewardsData);
      } catch (error) {
        console.error('Erreur récupération récompenses:', error);
        toast.error(error.message || 'Impossible de charger les récompenses');
        router.push('/auth/login');
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, auth]);

  const handleClaimAchievement = async (defiId) => {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        toast.error('Vous devez être connecté');
        router.push('/auth/login');
        return;
      }

      const idToken = await firebaseUser.getIdToken(true);
      const res = await fetch(`${BACKEND_URL}/api/defis/claim`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ defiId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Erreur lors de la réclamation');
      }

      const { pointsAjoutés } = await res.json();
      toast.success(`Récompense réclamée ! ${pointsAjoutés} points ajoutés`);
      const rewardsRes = await fetch(`${BACKEND_URL}/api/recompenses`, {
        headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      });
      if (!rewardsRes.ok) {
        const errorData = await rewardsRes.json();
        throw new Error(errorData.message || 'Échec du rafraîchissement des récompenses');
      }
      const rewardsData = await rewardsRes.json();
      setUserRewards(rewardsData);
    } catch (error) {
      console.error('Erreur réclamation récompense:', error);
      toast.error(error.message || 'Erreur lors de la réclamation');
    }
  };

  if (isLoading) {
    return <div className="p-6">Chargement...</div>;
  }

  if (!userRewards) {
    return <div className="p-6 text-center">Aucune donnée de récompenses disponible</div>;
  }

  const currentLevel = userRewards.niveauInfo.tousLesNiveaux.find(
    (level) => level.nom === userRewards.level
  );
  const nextLevel = userRewards.niveauInfo.tousLesNiveaux.find(
    (level) => level.pointsRequis > userRewards.points
  );
  const progress = nextLevel
    ? ((userRewards.points - (currentLevel?.pointsRequis || 0)) /
        (nextLevel.pointsRequis - (currentLevel?.pointsRequis || 0))) * 100
    : 100;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2">Mes Récompenses</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Gagnez des points, débloquez des badges et profitez d'avantages exclusifs
        </p>
      </div>

      <RewardsOverview rewards={userRewards} level={userRewards.niveauInfo} />

      <Tabs defaultValue="achievements" className="space-y-6">
        <TabsList className="grid grid-cols-3 w-full max-w-2xl">
          <TabsTrigger value="achievements">Défis</TabsTrigger>
          <TabsTrigger value="badges">Badges</TabsTrigger>
          <TabsTrigger value="levels">Niveaux</TabsTrigger>
        </TabsList>

        <TabsContent value="achievements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                Défis en cours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {userRewards.achievements?.length ? (
                  userRewards.achievements.map((achievement) => (
                    <AchievementCard
                      key={achievement.id}
                      achievement={achievement}
                      onClaim={() => handleClaimAchievement(achievement.id)}
                    />
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">
                    Aucun défi disponible pour le moment.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="badges" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-purple-500" />
                Collection de badges ({userRewards.badges?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {userRewards.badges?.length ? (
                  userRewards.badges.map((badge) => {
                    console.log('Badge image URL (RewardsPage):', badge.image);
                    return <BadgeCard key={badge.id} badge={badge} />;
                  })
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">
                    Aucun badge débloqué pour le moment.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="levels" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-orange-500" />
                Système de niveaux
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="mb-6">
                  <p className="text-sm font-medium">
                    Progression vers {nextLevel ? nextLevel.nom : 'Niveau maximum'} ({userRewards.points} /{' '}
                    {nextLevel ? nextLevel.pointsRequis : currentLevel?.pointsRequis || 0} points)
                  </p>
                  <Progress value={progress} className="mt-2" />
                </div>
                {userRewards.niveauInfo.tousLesNiveaux.map((level) => (
                  <div
                    key={level.nom}
                    className="p-4 rounded-lg border-2"
                    style={{
                      borderColor: level.nom === userRewards.level ? '#F59E0B' : level.pointsRequis <= userRewards.points ? '#10B981' : '#E5E7EB',
                      backgroundColor: level.nom === userRewards.level ? 'rgba(245, 158, 11, 0.1)' : level.pointsRequis <= userRewards.points ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                    }}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        {userRewards.badges.find((b) => b.name === level.nom)?.image ? (
                          <img
                            src={userRewards.badges.find((b) => b.name === level.nom).image}
                            alt={level.nom}
                            className="w-12 h-12 object-cover rounded"
                            onError={(e) => console.error('Erreur chargement image badge (RewardsPage):', level.nom, e)}
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center">
                            <Trophy className="h-6 w-6 text-gray-500" />
                          </div>
                        )}
                        <div>
                          <h3 className="font-semibold text-lg">Niveau {level.nom}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {level.pointsRequis} points requis
                          </p>
                        </div>
                      </div>
                      {level.nom === userRewards.level && (
                        <Badge className="bg-orange-500">Actuel</Badge>
                      )}
                      {level.pointsRequis <= userRewards.points && level.nom !== userRewards.level && (
                        <Badge className="bg-green-500">Débloqué</Badge>
                      )}
                    </div>
                    <div className="space-y-1">
                      {level.recompenses.reduction > 0 && (
                        <div className="text-sm flex items-center gap-2">
                          <span className="text-green-500">✓</span>
                          {level.recompenses.reduction}% de réduction permanente
                        </div>
                      )}
                      {level.recompenses.livraisonsGratuites > 0 && (
                        <div className="text-sm flex items-center gap-2">
                          <span className="text-green-500">✓</span>
                          {level.recompenses.livraisonsGratuites} livraisons gratuites
                        </div>
                      )}
                      {level.recompenses.articlesOfferts > 0 && (
                        <div className="text-sm flex items-center gap-2">
                          <span className="text-green-500">✓</span>
                          {level.recompenses.articlesOfferts} articles offerts
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}