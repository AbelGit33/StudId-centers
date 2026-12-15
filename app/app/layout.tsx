import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getNavigationForRole, getRoleLabel } from "@/lib/navigation";
import { requireUser } from "@/lib/auth";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function ApplicationLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/change-password");

  const navigation = getNavigationForRole(user.role.key);

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link href="/" className="app-brand" aria-label="Injibara University home">
          <Image src="/inu-light-logo.png" alt="Injibara University" width={196} height={48} priority className="h-10 w-auto object-contain object-left" />
        </Link>
        <div className="app-sidebar-label">WORKSPACE</div>
        <nav className="app-sidebar-nav" aria-label="Application navigation">
          {navigation.map((item) => (
            <Link key={`${item.href}-${item.label}`} className="app-nav-link" href={item.href}>
              <span className="app-nav-marker" aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="app-sidebar-bottom">
          {user.college && <p className="text-xs leading-5 text-white/55">{user.college.name}</p>}
          <LogoutButton />
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-brand">
            <Image src="/inu-dark-logo.png" alt="" width={148} height={38} className="h-8 w-auto object-contain object-left dark:hidden" />
            <Image src="/inu-light-logo.png" alt="" width={148} height={38} className="hidden h-8 w-auto object-contain object-left dark:block" />
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-foreground">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-muted-foreground">{getRoleLabel(user.role.key)}</p>
            </div>
            <span className="user-avatar" aria-hidden="true">{user.firstName.slice(0, 1)}{user.lastName.slice(0, 1)}</span>
          </div>
        </header>
        <main className="app-content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
