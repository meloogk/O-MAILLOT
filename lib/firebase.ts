import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, signInWithPhoneNumber, RecaptchaVerifier,createUserWithEmailAndPassword ,signOut} from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_APIKEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTHDOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECTID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGEBUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGINGSENDERID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APPID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Gestionnaire d'erreurs Firebase
const handleFirebaseError = (error) => {
  const errorMessages = {
    'auth/email-already-in-use': 'Cet email est déjà utilisé.',
    'auth/invalid-credential': 'Email ou mot de passe incorrect.',
    'auth/invalid-email': 'L’email est invalide.',
    'auth/weak-password': 'Le mot de passe est trop faible (minimum 6 caractères).',
    'auth/too-many-requests': 'Trop de tentatives. Veuillez réessayer plus tard.',
    'auth/invalid-phone-number': 'Le numéro de téléphone est invalide.',
    'auth/invalid-verification-code': 'Le code de vérification est incorrect.',
  };
  return errorMessages[error.code] || `Erreur Firebase: ${error.message}`;
};

export { app, auth,signOut, googleProvider, signInWithPopup, signInWithEmailAndPassword, signInWithPhoneNumber, RecaptchaVerifier,createUserWithEmailAndPassword, handleFirebaseError };