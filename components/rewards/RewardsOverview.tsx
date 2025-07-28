'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Trophy, Star, Gift, Users } from 'lucide-react';
import { RewardsOverviewProps } from '@/lib/props';

export default function RewardsOverview({ rewards, level }: RewardsOverviewProps) {
  const currentLevel = level.tousLesNiveaux.find(l => l.nom === rewards.level);
  const nextLevel = level.tousLesNiveaux.find(l => l.pointsRequis > rewards.points);
  const progressToNext = nextLevel
    ? ((rewards.points - (currentLevel?.pointsRequis || 0)) / (nextLevel.pointsRequis - (currentLevel?.pointsRequis || 0))) * 100
    : 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Niveau actuel */}
      <Card className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Niveau Actuel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">{currentLevel?.nom || 'Aucun niveau'}</div>
          <Badge variant="secondary" className="bg-white/20 text-white">
            {currentLevel?.recompenses.reduction || 0}% Réduction
          </Badge>
          {nextLevel && (
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-1">
                <span>Progression</span>
                <span>{Math.round(progressToNext)}%</span>
              </div>
              <Progress value={progressToNext} className="h-2" />
              <div className="text-xs mt-1 opacity-90">
                {nextLevel.pointsRequis - rewards.points} points pour {nextLevel.nom}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Points totaux */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500" />
            Points O'MAILLOT
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-yellow-600 mb-2">
            {rewards.points.toLocaleString()}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Utilisez vos points pour des réductions
          </p>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Gift className="h-5 w-5 text-green-500" />
            Badges Collectés
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-green-600 mb-2">
            {rewards.badges.length}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Débloquez plus de badges
          </p>
          {rewards.badges.length > 0 && (
            <div className="flex gap-2 flex-wrap mt-2">
              {rewards.badges.map((badge) => {
                console.log('Badge image URL (RewardsOverview):', badge.image);
                return (
                  <div key={badge.id} className="flex flex-col items-center">
                    <img
                      src={badge.image || '/badges/default.png'}
                      alt={badge.name}
                      className="w-8 h-8 object-cover rounded"
                      onError={(e) => console.error('Erreur chargement image badge (RewardsOverview):', badge.name, e)}
                    />
                    <p className="text-xs text-gray-600 dark:text-gray-400">{badge.name}</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Parrainages */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-500" />
            Parrainages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-600 mb-2">
            {rewards.personnesParrainees?.length || 0}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Amis parrainés
          </p>
          <div className="text-xs text-green-600 mt-1">
            +{rewards.pointsParrainage || 0} points gagnés
          </div>
        </CardContent>
      </Card>
    </div>
  );
}