"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { jwtDecode } from "jwt-decode";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  CreditCard,
  Users,
  Gift,
  BarChart3,
  Settings,
} from "lucide-react";

interface JwtPayload {
  id: string;
 rôle: string;
  nom?: string;
  email?: string;
  // Ajoute d'autres propriétés si besoin
}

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

  useEffect(() => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      router.push("/admin");
      return;
    }

    try {
      const decoded = jwtDecode<JwtPayload>(token);
      if (decoded.rôle === "admin" || decoded.rôle === "superadmin") {
        setAuthorized(true);
      } else {
        router.push("/login");
      }
    } catch (err) {
      console.error("Erreur lors du décodage du token :", err);
      router.push("/login");
    }
  }, []);

  if (!authorized) {
    return <div className="p-8 text-center">Chargement de l'espace administrateur...</div>;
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
