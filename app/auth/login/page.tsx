'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, ShoppingBag, Phone } from 'lucide-react';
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
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  handleFirebaseError,
} from '@/lib/firebase';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

const loginSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  motDePasse: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
  rememberMe: z.boolean().default(false),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [showPhoneModal, setShowPhoneModal] = useState(false);

  const router = useRouter();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      motDePasse: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.motDePasse);
      const idToken = await userCredential.user.getIdToken();
      console.log('ID Token obtenu:', idToken);

      const res = await fetch(`${BACKEND_URL}/api/login/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const result = await res.json();
      console.log('Réponse /api/login:', result);

      if (res.ok) {
        const { token, utilisateur } = result;

        if (token && utilisateur) {
          if (data.rememberMe) {
            localStorage.setItem('token', token);
          } else {
            sessionStorage.setItem('token', token);
          }

          toast.success('Connexion réussie');
          router.push(utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
        } else {
          throw new Error('Token ou données utilisateur manquants');
        }
      } else {
        throw new Error(result.message || 'Email ou mot de passe incorrect');
      }
    } catch (error) {
      const message = handleFirebaseError(error) || error.message;
      console.error('Erreur lors de la connexion:', error);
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
        const { token, utilisateur } = data;
        localStorage.setItem('token', token);
        toast.success(data.message || 'Connexion Google réussie');
        router.push(utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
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
        const { token, utilisateur } = data;
        localStorage.setItem('token', token);
        toast.success(data.message || 'Connexion par téléphone réussie');
        router.push(utilisateur.rôle === 'admin' ? '/admin/dashboard' : '/profile');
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
          <div className="bg-green-500 text-white p-3 rounded-full">
            <ShoppingBag className="h-8 w-8" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          Connexion à votre compte
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          Ou{' '}
          <Link
            href="/auth/register"
            className="font-medium text-green-500 hover:text-green-600 dark:text-green-400 dark:hover:text-green-300"
          >
            créez un compte gratuitement
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                name="motDePasse"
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
              <div className="flex items-center justify-between">
                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-medium cursor-pointer">
                        Se souvenir de moi
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <Link
                  href="/auth/forgot-password"
                  className="text-sm font-medium text-green-500 hover:text-green-600 dark:text-green-400 dark:hover:text-green-300"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <Button
                type="submit"
                className="w-full bg-green-500 hover:bg-green-600 text-white"
                disabled={isLoading}
              >
                {isLoading ? 'Connexion en cours...' : 'Se connecter'}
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

          <Dialog open={showPhoneModal} onOpenChange={setShowPhoneModal}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Connexion par téléphone</DialogTitle>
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
      </div>
    </div>
  );
}