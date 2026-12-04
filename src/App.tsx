import { useEffect } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { CoursesPage } from './features/courses/CoursesPage';
import { CuisinePage } from './features/cuisine/CuisinePage';
import { PlatEditor } from './features/plats/PlatEditor';
import { ReglagesPage } from './features/reglages/ReglagesPage';
import { SemainePage } from './features/semaine/SemainePage';
import { CHEMINS_ONGLETS, TabBar } from './ui/TabBar';
import { ToastHote } from './ui/toast';

export function App() {
  const [chemin] = useLocation();
  const avecOnglets = CHEMINS_ONGLETS.includes(chemin);

  // chaque écran s'ouvre en haut de page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [chemin]);

  return (
    <div className={`app${avecOnglets ? ' app--onglets' : ''}`}>
      <Switch>
        <Route path="/" component={SemainePage} />
        <Route path="/courses" component={CoursesPage} />
        <Route path="/cuisine" component={CuisinePage} />
        <Route path="/reglages" component={ReglagesPage} />
        <Route path="/plat/nouveau" component={PlatEditor} />
        <Route>
          <Redirect to="/" replace />
        </Route>
      </Switch>
      {avecOnglets && <TabBar />}
      <ToastHote />
    </div>
  );
}
