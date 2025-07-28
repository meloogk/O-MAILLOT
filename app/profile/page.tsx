'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { auth, signOut } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Star, Percent, Users, Copy, LogOut, Trash2 } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

const profileSchema = z.object({
  nom: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  telephone: z
    .string()
    .optional()
    .refine((val) => !val || /^\+?[1-9]\d{1,14}$/.test(val), 'Numéro de téléphone invalide'),
  adresse: z
    .object({
      rue: z.string().optional(),
      ville: z.string().optional(),
      codePostal: z.string().optional(),
      pays: z.string().optional(),
    })
    .optional()
    .refine(
      (val) =>
        !val ||
        (val.rue && val.ville && val.codePostal && val.pays) ||
        (!val.rue && !val.ville && !val.codePostal && !val.pays),
      {
        message: 'L’adresse doit être complète (rue, ville, code postal, pays) ou vide',
      },
    ),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface UserData {
  nom: string;
  email: string;
  telephone?: string;
  adresse?: { rue: string; ville: string; codePostal: string; pays: string };
  photo?: string;
  pointsFidélité: number;
  pointsParrainage: number;
  totalEarned: number;
  reductionAppliquée: number;
  codeParrainage: string;
  personnesParrainees: string[];
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const router = useRouter();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nom: '',
      telephone: '',
      adresse: { rue: '', ville: '', codePostal: '', pays: '' },
    },
  });

  useEffect(() => {
    console.log('Environment variables:', {
      backendUrl: BACKEND_URL,
      cloudName: CLOUDINARY_CLOUD_NAME,
      uploadPreset: CLOUDINARY_UPLOAD_PRESET,
    });

    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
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
        console.log('Appel à /api/infos_utilisateur avec token:', idToken.substring(0, 10) + '...');

        const res = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
        });

        const userData = await res.json();
        console.log('Réponse /api/infos_utilisateur:', userData);

        if (!res.ok) {
          if (res.status === 401) {
            throw new Error('Session expirée, veuillez vous reconnecter');
          }
          if (res.status === 404) {
            throw new Error('Utilisateur non trouvé');
          }
          throw new Error(userData.message || 'Échec de la récupération des données');
        }

        if (!userData || !userData.nom || !userData.email) {
          throw new Error('Données utilisateur incomplètes ou absentes');
        }

        setUser({
          nom: userData.nom,
          email: userData.email,
          telephone: userData.telephone || '',
          adresse: userData.adresse || { rue: '', ville: '', codePostal: '', pays: '' },
          photo: userData.photo || '',
          pointsFidélité: userData.pointsFidélité || 0,
          pointsParrainage: userData.pointsParrainage || 0,
          totalEarned: userData.totalEarned || 0,
          reductionAppliquée: userData.reductionAppliquée || 0,
          codeParrainage: userData.codeParrainage || '',
          personnesParrainees: userData.personnesParrainees || [],
        });
        form.reset({
          nom: userData.nom || '',
          telephone: userData.telephone || '',
          adresse: userData.adresse || { rue: '', ville: '', codePostal: '', pays: '' },
        });
        setPreviewImage(userData.photo || '/avatars/01.png');
      } catch (error) {
        console.error('Erreur récupération utilisateur:', error);
        toast.error(error.message || 'Impossible de charger les données utilisateur');
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        router.push('/auth/login');
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router, form]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5_000_000) {
        toast.error('L’image ne doit pas dépasser 5MB');
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
        toast.error('Format d’image non supporté (JPG, PNG, GIF, WEBP uniquement)');
        return;
      }
      setSelectedImage(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleRemovePhoto = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Session expirée, veuillez vous reconnecter');
      router.push('/auth/login');
      return;
    }

    setIsLoading(true);
    try {
      const updateData = {
        nom: user!.nom,
        telephone: user!.telephone || undefined,
        adresse: user!.adresse?.rue ? user!.adresse : undefined,
        photo: null,
      };

      const res = await fetch(`${BACKEND_URL}/api/modifier_infos_utilisateur`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const responseData = await res.json();
      console.log('Réponse /api/modifier_infos_utilisateur (suppression photo):', responseData);

      if (!res.ok) {
        throw new Error(responseData.message || 'Erreur lors de la suppression de la photo');
      }

      setUser({
        ...user!,
        photo: '',
      });
      setPreviewImage('/avatars/01.png');
      setSelectedImage(null);
      toast.success('Photo de profil supprimée avec succès');
    } catch (error) {
      console.error('Erreur suppression photo:', error);
      toast.error(error.message || 'Erreur lors de la suppression de la photo');
      if (error.message.includes('expirée') || error.message.includes('invalide')) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        router.push('/auth/login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const uploadToCloudinary = async (file: File): Promise<string> => {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      console.error('Variables Cloudinary manquantes:', {
        cloudName: CLOUDINARY_CLOUD_NAME,
        uploadPreset: CLOUDINARY_UPLOAD_PRESET,
      });
      throw new Error('Configuration Cloudinary incomplète');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', 'omaillot/photos_profil');

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData,
        },
      );

      console.log('Requête Cloudinary envoyée:', {
        url: `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        uploadPreset: CLOUDINARY_UPLOAD_PRESET,
        fileType: file.type,
        fileSize: file.size,
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Erreur Cloudinary:', errorData);
        throw new Error(
          errorData.error?.message || `Échec de l’upload (statut: ${response.status})`,
        );
      }

      const data = await response.json();
      console.log('Réponse Cloudinary:', {
        secure_url: data.secure_url,
        public_id: data.public_id,
        asset_id: data.asset_id,
      });
      return data.secure_url;
    } catch (error) {
      console.error('Erreur dans uploadToCloudinary:', error);
      throw error;
    }
  };

  const onSubmit = async (data: ProfileFormValues) => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Session expirée, veuillez vous reconnecter');
      router.push('/auth/login');
      return;
    }

    setIsLoading(true);
    try {
      const updateData: Record<string, any> = {
        nom: data.nom,
        telephone: data.telephone || undefined,
        adresse: data.adresse?.rue ? data.adresse : undefined,
      };

      if (selectedImage) {
        const photoUrl = await uploadToCloudinary(selectedImage);
        updateData.photo = photoUrl;
      }

      const res = await fetch(`${BACKEND_URL}/api/modifier_infos_utilisateur`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const responseData = await res.json();
      console.log('Réponse /api/modifier_infos_utilisateur:', responseData);

      if (!res.ok) {
        throw new Error(responseData.message || 'Erreur lors de la mise à jour');
      }

      setUser({
        ...user!,
        nom: responseData.utilisateur.nom,
        telephone: responseData.utilisateur.telephone || '',
        adresse: responseData.utilisateur.adresse || { rue: '', ville: '', codePostal: '', pays: '' },
        photo: responseData.utilisateur.photo || '',
        pointsFidélité: responseData.utilisateur.pointsFidélité || user!.pointsFidélité,
        pointsParrainage: responseData.utilisateur.pointsParrainage || user!.pointsParrainage,
        totalEarned: responseData.utilisateur.totalEarned || user!.totalEarned,
        reductionAppliquée: responseData.utilisateur.reductionAppliquée || user!.reductionAppliquée,
        codeParrainage: responseData.utilisateur.codeParrainage || user!.codeParrainage,
        personnesParrainees: responseData.utilisateur.personnesParrainees || user!.personnesParrainees,
      });
      setPreviewImage(responseData.utilisateur.photo || '/avatars/01.png');
      setSelectedImage(null);
      setIsEditing(false);
      toast.success('Profil mis à jour avec succès');
    } catch (error) {
      console.error('Erreur mise à jour profil:', error);
      toast.error(error.message || 'Erreur serveur lors de la mise à jour');
      if (error.message.includes('expirée') || error.message.includes('invalide')) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        router.push('/auth/login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const copyReferralCode = async () => {
    try {
      await navigator.clipboard.writeText(user!.codeParrainage);
      toast.success('Code de parrainage copié !');
    } catch (error) {
      console.error('Erreur copie code:', error);
      toast.error('Erreur lors de la copie du code');
    }
  };

  const handleSignOut = async () => {
    try {
      console.log('Début de la déconnexion, utilisateur actuel:', auth.currentUser);
      await signOut(auth);
      console.log('signOut réussi');
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      toast.success('Déconnexion réussie');
      router.push('/auth/login');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      toast.error(`Erreur lors de la déconnexion: ${error.message}`);
    }
  };

  const handleDeleteAccount = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Session expirée, veuillez vous reconnecter');
      router.push('/auth/login');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/supprimer_compte`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const responseData = await res.json();
      console.log('Réponse /api/supprimer_compte:', responseData);

      if (!res.ok) {
        throw new Error(responseData.message || 'Erreur lors de la suppression du compte');
      }

      await signOut(auth);
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      toast.success('Compte supprimé avec succès');
      router.push('/auth/login');
    } catch (error) {
      console.error('Erreur suppression compte:', error);
      toast.error(error.message || 'Erreur lors de la suppression du compte');
      if (error.message.includes('expirée') || error.message.includes('invalide')) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        router.push('/auth/login');
      }
    } finally {
      setIsLoading(false);
      setShowDeleteDialog(false);
    }
  };

  if (isLoading) return <div className="p-6">Chargement...</div>;
  if (!user) return <div className="p-6 text-center">Utilisateur non connecté</div>;

  return (
    <div className="space-y-8 p-6">
      <Card className="bg-white dark:bg-gray-800 shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Informations personnelles</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="flex items-center space-x-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={previewImage} alt={user.nom} />
                  <AvatarFallback>{user.nom.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <Label htmlFor="photo">Photo de profil</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="photo"
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      onChange={handleFileChange}
                      className="max-w-xs"
                      disabled={!isEditing}
                    />
                    {previewImage && isEditing && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={handleRemovePhoto}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    JPG, PNG, GIF ou WEBP. Max 5MB.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="nom"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom complet</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <Label>Email</Label>
                  <Input value={user.email} disabled />
                </div>
                <FormField
                  control={form.control}
                  name="telephone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Téléphone</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} placeholder="+2250102030405" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="adresse.rue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rue</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} placeholder="123 Rue Principale" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="adresse.ville"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ville</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} placeholder="Abidjan" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="adresse.codePostal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code postal</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} placeholder="12345" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="adresse.pays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pays</FormLabel>
                      <FormControl>
                        <Input {...field} disabled={!isEditing} placeholder="Côte d'Ivoire" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex space-x-4">
                {!isEditing ? (
                  <Button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="bg-green-500 hover:bg-green-600"
                  >
                    Modifier le profil
                  </Button>
                ) : (
                  <>
                    <Button
                      type="submit"
                      className="bg-green-500 hover:bg-green-600"
                      disabled={isLoading}
                    >
                      Confirmer modification
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsEditing(false);
                        setSelectedImage(null);
                        setPreviewImage(user.photo || '/avatars/01.png');
                        form.reset({
                          nom: user.nom,
                          telephone: user.telephone || '',
                          adresse: user.adresse || { rue: '', ville: '', codePostal: '', pays: '' },
                        });
                      }}
                    >
                      Annuler
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setShowDeleteDialog(true)}
                  className="ml-auto"
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer le compte
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleSignOut}
                  className="ml-2"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Déconnexion
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-gray-800 dark:to-gray-900 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-bold text-blue-600 dark:text-blue-400">
            <Star className="h-6 w-6 text-yellow-500" />
            Programme de fidélité
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Star className="h-8 w-8 text-yellow-500" />
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Points de fidélité
                </Label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {user.pointsFidélité} points
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Percent className="h-8 w-8 text-green-500" />
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Réduction appliquée
                </Label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {user.reductionAppliquée}%
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Users className="h-8 w-8 text-blue-500" />
              <div className="flex-1">
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Code de parrainage
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input
                    value={user.codeParrainage}
                    readOnly
                    className="w-full max-w-xs bg-gray-100 dark:bg-gray-600"
                  />
                  <Button
                    onClick={copyReferralCode}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    Copier
                  </Button>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Points de parrainage
                </Label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {user.pointsParrainage} points
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Star className="h-8 w-8 text-yellow-500" />
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Total des points gagnés
                </Label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {user.totalEarned} points
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-md transition-transform hover:scale-105">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Personnes parrainées
                </Label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {user.personnesParrainees.length}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression du compte</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible et supprimera toutes vos données, y compris votre panier, vos commandes, votre historique de paiements et votre photo de profil.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={isLoading}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={isLoading}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}