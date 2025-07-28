"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { toast } from "sonner";
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  CreditCard,
  Users,
  Gift,
  Settings,
} from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
const menuItems = [
  { title: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Produits", href: "/admin/products", icon: ShoppingBag },
  { title: "Commandes", href: "/admin/orders", icon: ShoppingCart },
  { title: "Factures", href: "/admin/invoices", icon: Receipt },
  { title: "Paiements", href: "/admin/payments", icon: CreditCard },
  { title: "Clients", href: "/admin/customers", icon: Users },
  { title: "Cartes Cadeaux", href: "/admin/gift-cards", icon: Gift },
  { title: "Paramètres", href: "/admin/settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (!firebaseUser) {
        console.log("Aucun utilisateur Firebase connecté, redirection vers /auth/login");
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
        router.push("/auth/login");
        setIsLoading(false);
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        console.log("ID Token obtenu:", idToken.substring(0, 10) + "...");
        localStorage.setItem("token", idToken);

        console.log("URL de l'API:", `${BACKEND_URL}/api/infos_utilisateur`);
        const response = await fetch(`${BACKEND_URL}/api/infos_utilisateur`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
            "Content-Type": "application/json",
          },
        });

        console.log("Statut API:", response.status, response.statusText);
        const data = await response.json();
        console.log("Réponse API /api/infos_utilisateur:", data);

        if (!response.ok) {
          throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
        }

        if (data.rôle === "admin" || data.rôle === "superadmin") {
          setAuthorized(true);
        } else {
          console.log("Rôle non autorisé:", data.rôle);
          toast.error("Accès non autorisé");
          localStorage.removeItem("token");
          sessionStorage.removeItem("token");
          router.push("/auth/login");
        }
      } catch (err) {
        console.error("Erreur lors de la vérification de l'autorisation:", err);
        toast.error("Erreur lors de la vérification de l'autorisation");
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
        router.push("/auth/login");
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  if (isLoading) {
    return <div className="p-8 text-center">Chargement de l'espace administrateur...</div>;
  }

  if (!authorized) {
    return null; // Redirection gérée dans useEffect
  }

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-800 shadow-md p-5 space-y-4">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Espace Administration</h1>
        <nav className="space-y-2">
          {menuItems.map(({ title, href, icon: Icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                  isActive
                    ? "bg-blue-500 text-white"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{title}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Content */}
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}