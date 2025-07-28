'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import StatsCards from '@/components/admin/dashboard/StatsCards';
import SalesChart from '@/components/admin/dashboard/SalesChart';
import RecentOrders from '@/components/admin/dashboard/RecentOrders';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

const objectifSchema = z.object({
  type: z.enum(['mensuel', 'trimestriel', 'annuel']),
  montant: z.number().min(0, 'Le montant doit être positif'),
  dateDebut: z.string().refine((val) => !isNaN(Date.parse(val)), 'Date de début invalide'),
  dateFin: z.string().refine((val) => !isNaN(Date.parse(val)), 'Date de fin invalide'),
});

type ObjectifFormValues = z.infer<typeof objectifSchema>;

interface DashboardStats {
  revenus: {
    XOF: number;
    EUR: number;
    USD: number;
  };
  commandes: {
    total: number;
    parStatut: {
      enAttente: number;
      payee: number;
      expediee: number;
      livree: number;
      annulee: number;
    };
  };
  produits: {
    total: number;
    ventesParCategorie: { categorie: string; totalVentes: number; revenu: number }[];
    ventesParEquipe: { equipe: string; totalVentes: number; revenu: number }[];
    ventesParLigue: { ligue: string; totalVentes: number; revenu: number }[];
  };
  utilisateurs: {
    total: number;
    nouveaux: number;
    parrainages: number;
    pointsParrainageDistribues: number;
  };
  defis: {
    total: number;
    completions: { nom: string; totalCompletions: number; pointsDistribues: number }[];
    pointsDistribues: number;
  };
  periode: {
    debut: string;
    fin: string;
  };
}

interface Objectif {
  _id: string;
  type: 'mensuel' | 'trimestriel' | 'annuel';
  montant: number;
  montantAtteint: number;
  progression: string;
  dateDebut: string;
  dateFin: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [objectifs, setObjectifs] = useState<Objectif[]>([]);
  const [periode, setPeriode] = useState<'semaine' | 'mois' | 'année'>('mois');
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const form = useForm<ObjectifFormValues>({
    resolver: zodResolver(objectifSchema),
    defaultValues: {
      type: 'mensuel',
      montant: 0,
      dateDebut: new Date().toISOString().split('T')[0],
      dateFin: new Date().toISOString().split('T')[0],
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Session expirée, veuillez vous reconnecter');
        router.push('/auth/login');
        return;
      }

      try {
        console.log('Fetching stats from:', `${BACKEND_URL}/api/admin/dashboard?periode=${periode}`);
        const statsRes = await fetch(`${BACKEND_URL}/api/admin/dashboard?periode=${periode}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        const statsData = await statsRes.json();
        console.log('Stats response:', JSON.stringify(statsData, null, 2));
        if (!statsRes.ok) {
          throw new Error(statsData.message || 'Erreur lors de la récupération des statistiques');
        }
        setStats(statsData);

        console.log('Fetching objectifs from:', `${BACKEND_URL}/api/admin/objectifs`);
        const objectifsRes = await fetch(`${BACKEND_URL}/api/admin/objectifs`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        const objectifsData = await objectifsRes.json();
        console.log('Objectifs response:', JSON.stringify(objectifsData, null, 2));
        if (!objectifsRes.ok) {
          throw new Error(objectifsData.message || 'Erreur lors de la récupération des objectifs');
        }
        setObjectifs(objectifsData.objectifs || []);
      } catch (error) {
        console.error('Erreur récupération données:', error);
        toast.error(error.message || 'Impossible de charger les données');
        if (error.message.includes('expirée') || error.message.includes('invalide')) {
          localStorage.removeItem('token');
          sessionStorage.removeItem('token');
          router.push('/auth/login');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [periode, router]);

  const onSubmitObjectif = async (data: ObjectifFormValues) => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Session expirée, veuillez vous reconnecter');
      router.push('/auth/login');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/objectifs`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const responseData = await res.json();
      console.log('Objectif creation response:', JSON.stringify(responseData, null, 2));
      if (!res.ok) {
        throw new Error(responseData.message || 'Erreur lors de la création de l’objectif');
      }

      setObjectifs([...objectifs, responseData.objectif]);
      toast.success('Objectif créé avec succès');
      form.reset();
    } catch (error) {
      console.error('Erreur création objectif:', error);
      toast.error(error.message || 'Erreur serveur lors de la création');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <div className="p-6">Chargement...</div>;
  if (!stats || !stats.produits || !Array.isArray(stats.produits.ventesParCategorie)) {
    return <div className="p-6 text-center">Données non disponibles</div>;
  }

  const chartData = {
    labels: stats.produits.ventesParCategorie.map((cat) => cat.categorie),
    datasets: [
      {
        label: 'Ventes par catégorie (€)',
        data: stats.produits.ventesParCategorie.map((cat) => cat.revenu),
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
        borderColor: ['#1d4ed8', '#059669', '#d97706', '#dc2626', '#7c3aed'],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Ventes (€)',
        },
      },
      x: {
        title: {
          display: true,
          text: 'Catégorie',
        },
      },
    },
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tableau de bord</h1>
          <p className="text-muted-foreground">
            Bienvenue dans votre espace d'administration O'MAILLOT
          </p>
        </div>
        <Select onValueChange={setPeriode} defaultValue={periode}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Période" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semaine">Semaine</SelectItem>
            <SelectItem value="mois">Mois</SelectItem>
            <SelectItem value="année">Année</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SalesChart data={stats.produits.ventesParCategorie} periode={periode} />

        <Card>
          <CardHeader>
            <CardTitle>Objectifs de vente</CardTitle>
            <CardDescription>Suivi de vos objectifs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {objectifs.map((objectif) => (
              <div key={objectif._id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="font-medium">Objectif {objectif.type}</div>
                  <div className="text-gray-500 dark:text-gray-400">
                    {objectif.montantAtteint.toLocaleString()} € / {objectif.montant.toLocaleString()} €
                  </div>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                  <div
                    className={`h-full rounded-full ${
                      objectif.type === 'mensuel'
                        ? 'bg-orange-500 dark:bg-orange-600'
                        : objectif.type === 'trimestriel'
                        ? 'bg-green-500 dark:bg-green-600'
                        : 'bg-blue-500 dark:bg-blue-600'
                    }`}
                    style={{ width: `${objectif.progression}%` }}
                  ></div>
                </div>
                <div className="text-xs text-right text-gray-500 dark:text-gray-400">
                  {objectif.progression}% atteint
                </div>
              </div>
            ))}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmitObjectif)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type d'objectif</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner un type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="mensuel">Mensuel</SelectItem>
                          <SelectItem value="trimestriel">Trimestriel</SelectItem>
                          <SelectItem value="annuel">Annuel</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="montant"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Montant (€)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                          placeholder="100000"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateDebut"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date de début</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateFin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date de fin</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={isLoading}>
                  Ajouter objectif
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ventes par catégorie</CardTitle>
            <CardDescription>Montant des ventes par catégorie</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Meilleures ventes</CardTitle>
            <CardDescription>Produits les plus vendus</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.produits?.topProducts?.map((produit) => (
              <div key={produit.nom} className="flex justify-between text-sm mb-2">
                <span>{produit.nom}</span>
                <span>
                  {produit.totalQuantite} unités ({produit.totalVentes.toLocaleString()} €)
                </span>
              </div>
            )) || <div>Aucun produit disponible</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Niveaux des utilisateurs</CardTitle>
            <CardDescription>Répartition par niveau de fidélité</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.utilisateurs?.userLevels?.map((level) => (
              <div key={level._id} className="flex justify-between text-sm mb-2">
                <span>Niveau {level._id}%</span>
                <span>{level.count} utilisateurs</span>
              </div>
            )) || <div>Aucun niveau disponible</div>}
          </CardContent>
        </Card>
      </div>

      <RecentOrders />
    </div>
  );
}