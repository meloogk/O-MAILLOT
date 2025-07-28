'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, ShoppingBag, Phone } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { signInWithPopup, signInWithPhoneNumber, RecaptchaVerifier, auth, googleProvider, handleFirebaseError, signInWithEmailAndPassword } from '@/lib/firebase';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    email: z.string().email('Adresse email invalide'),
    telephone: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^\+?[1-9]\d{1,14}$/.test(val),
        'Numéro de téléphone invalide (2 à 15 chiffres)',
      ),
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
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string(),
    codeParrainage: z.string().optional(),
    terms: z.boolean().refine((val) => val === true, {
      message: 'Vous devez accepter les conditions générales',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [showPhoneModal, setShowPhoneModal] = useState(false);

  const router = useRouter();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      telephone: '',
      adresse: { rue: '', ville: '', codePostal: '', pays: '' },
      password: '',
      confirmPassword: '',
      codeParrainage: '',
      terms: false,
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    try {
      console.log('Envoi de la requête d’inscription:', data);
      const res = await fetch(`${BACKEND_URL}/api/register/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nom: data.name,
          email: data.email,
          motDePasse: data.password,
          confirmationMotDePasse: data.confirmPassword,
          telephone: data.telephone || undefined,
          adresse:
            data.adresse?.rue && data.adresse?.ville && data.adresse?.codePostal && data.adresse?.pays
              ? data.adresse
              : undefined,
        }),
      });

      const result = await res.json();
      console.log('Réponse API:', res.status, result);

      if (!res.ok) {
        throw new Error(result.message || 'Erreur lors de la création du compte');
      }

      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const idToken = await userCredential.user.getIdToken();
      console.log('ID Token obtenu:', idToken);

      // Si un code de parrainage est fourni, appeler la route /api/parrainage
      if (data.codeParrainage) {
        const parrainageRes = await fetch(`${BACKEND_URL}/api/parrainage`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
          body: JSON.stringify({ codeParrainage: data.codeParrainage }),
        });
        const parrainageResult = await parrainageRes.json();
        console.log('Réponse API parrainage:', parrainageRes.status, parrainageResult);

        if (!parrainageRes.ok) {
          throw new Error(parrainageResult.message || 'Erreur lors de l’utilisation du code de parrainage');
        }
      }

      localStorage.setItem('token', idToken);
      toast.success('Inscription réussie !');
      router.push(result.utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
    } catch (error) {
      const message = handleFirebaseError(error) || error.message;
      console.error('Erreur lors de l’inscription:', error);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      console.log('ID Token obtenu:', idToken);

      const res = await fetch(`${BACKEND_URL}/api/login/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', idToken);
        toast.success(data.message || 'Connexion Google réussie');
        router.push(data.utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
      } else {
        throw new Error(data.message || 'Erreur lors de la connexion Google');
      }
    } catch (error) {
      const message = handleFirebaseError(error) || error.message;
      console.error('Erreur lors de la connexion Google:', error);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const sendVerificationCode = async () => {
    if (!phone) {
      toast.error('Veuillez entrer un numéro de téléphone');
      return;
    }
    try {
      const appVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
      const result = await signInWithPhoneNumber(auth, phone, appVerifier);
      setConfirmationResult(result);
      setShowPhoneModal(true);
      toast.success('Code envoyé par SMS');
    } catch (error) {
      const message = handleFirebaseError(error) || error.message;
      console.error('Erreur lors de l’envoi du code:', error);
      toast.error(message);
    }
  };

  const verifyCodeAndSignIn = async () => {
    if (!verificationCode) {
      toast.error('Veuillez entrer le code reçu par SMS');
      return;
    }
    if (!confirmationResult) {
      toast.error('Vous devez d’abord envoyer le code');
      return;
    }
    try {
      const result = await confirmationResult.confirm(verificationCode);
      const idToken = await result.user.getIdToken();
      console.log('ID Token obtenu:', idToken);

      const res = await fetch(`${BACKEND_URL}/api/login/phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', idToken);
        toast.success(data.message || 'Connexion par téléphone réussie');
        router.push(data.utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
      } else {
        throw new Error(data.message || 'Erreur lors de la connexion par téléphone');
      }
    } catch (error) {
      const message = handleFirebaseError(error) || error.message;
      console.error('Erreur lors de la vérification du code:', error);
      toast.error(message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="bg-orange-500 text-white p-3 rounded-full">
            <ShoppingBag className="h-8 w-8" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          Créer un compte
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          Ou{' '}
          <Link
            href="/auth/login"
            className="font-medium text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300"
          >
            connectez-vous à votre compte existant
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom complet</FormLabel>
                    <FormControl>
                      <Input placeholder="Jean Parfait" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Adresse email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="votre@email.com"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="telephone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Téléphone (optionnel)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+2250102030405"
                        {...field}
                        disabled={isLoading}
                      />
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
                    <FormLabel>Rue (optionnel)</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Rue Principale" {...field} disabled={isLoading} />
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
                    <FormLabel>Ville (optionnel)</FormLabel>
                    <FormControl>
                      <Input placeholder="Abidjan" {...field} disabled={isLoading} />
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
                    <FormLabel>Code postal (optionnel)</FormLabel>
                    <FormControl>
                      <Input placeholder="12345" {...field} disabled={isLoading} />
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
                    <FormLabel>Pays (optionnel)</FormLabel>
                    <FormControl>
                      <Input placeholder="Côte d'Ivoire" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="codeParrainage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code de parrainage (optionnel)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez un code de parrainage"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mot de passe</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          {...field}
                          disabled={isLoading}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmer le mot de passe</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          {...field}
                          disabled={isLoading}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="terms"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-sm font-normal">
                        J'accepte les{' '}
                        <Link
                          href="/terms"
                          className="text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300"
                        >
                          conditions générales
                        </Link>{' '}
                        et la{' '}
                        <Link
                          href="/privacy"
                          className="text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300"
                        >
                          politique de confidentialité
                        </Link>
                      </FormLabel>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                disabled={isLoading}
              >
                {isLoading ? 'Création en cours...' : 'Créer un compte'}
              </Button>
            </form>
          </Form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300 dark:border-gray-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white dark:bg-gray-800 px-2 text-gray-500 dark:text-gray-400">
                  Ou continuer avec
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={handleGoogleSignIn}
                className="flex items-center gap-2 justify-center"
                disabled={isLoading}
              >
                <Image
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt="Google"
                  width={20}
                  height={20}
                />
                Google
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPhoneModal(true)}
                className="flex items-center gap-2 justify-center"
                disabled={isLoading}
              >
                <Phone className="w-5 h-5" />
                Téléphone
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showPhoneModal} onOpenChange={setShowPhoneModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Inscription par téléphone</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Ex: +2250102030405"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
            />
            <Button onClick={sendVerificationCode} disabled={isLoading}>
              Envoyer le code
            </Button>
            <Input
              placeholder="Code reçu par SMS"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              disabled={isLoading}
            />
            <Button onClick={verifyCodeAndSignIn} disabled={isLoading}>
              Valider le code
            </Button>
            <div id="recaptcha-container" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}