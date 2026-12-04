import { Link, useLocation } from 'wouter';
import { Icon } from './Icon';

const ONGLETS = [
  { href: '/', label: 'Semaine', icon: 'semaine' },
  { href: '/courses', label: 'Courses', icon: 'courses' },
  { href: '/cuisine', label: 'Cuisine', icon: 'cuisine' },
];

export const CHEMINS_ONGLETS = ONGLETS.map((o) => o.href);

export function TabBar() {
  const [chemin] = useLocation();
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {ONGLETS.map((o) => (
        <Link key={o.href} href={o.href} className="tab" aria-current={chemin === o.href ? 'page' : undefined}>
          <Icon name={o.icon} />
          <span>{o.label}</span>
        </Link>
      ))}
    </nav>
  );
}
