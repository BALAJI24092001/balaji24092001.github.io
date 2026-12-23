import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@fontsource-variable/funnel-display';
import '@fontsource-variable/funnel-sans';
import '@fontsource-variable/jetbrains-mono';
import './theme/grain.css';
import './theme/signal.css';
import './site.css';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Button} from '@astryxdesign/core/Button';
import {Theme} from '@astryxdesign/core/theme';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import type {Page} from '../site/types.ts';
import {Contact} from './pages/Contact.tsx';
import {Home} from './pages/Home.tsx';
import {ListPage, MissingPage} from './pages/ListPage.tsx';
import {PostPage} from './pages/PostPage.tsx';
import {grainTheme} from './theme/grain.js';

const base = import.meta.env.BASE_URL;

export function App({page}: {page: Page}) {
  const {profile} = page;
  const section = 'section' in page ? page.section : null;
  return (
    <Theme theme={grainTheme} mode="light">
      <AppShell height="auto" variant="surface" topNav={
        <TopNav label="Main"
          heading={<TopNavHeading heading={profile.name} headingHref={base}
            logo={<img className="logo" src={`${base}logo.png`} alt="" width="32" height="32" />} />}
          endContent={<Button className="nav-resume" label="Résumé" variant="secondary" href={`${base}${profile.resume}`} target="_blank" />}>
          <TopNavItem label="Work" href={`${base}#work`} />
          <TopNavItem label="Writing" href={`${base}blog/`} isSelected={section === 'blog'} />
          <TopNavItem label="Notes" href={`${base}notes/`} isSelected={section === 'notes'} />
          <TopNavItem label="Contact" href="#contact" />
          <TopNavItem className="nav-menu-only" label="Résumé" href={`${base}${profile.resume}`} />
        </TopNav>
      }>
        {page.kind === 'home' && <Home page={page} base={base} />}
        {page.kind === 'list' && <ListPage page={page} base={base} />}
        {page.kind === 'post' && <PostPage page={page} base={base} />}
        {page.kind === 'missing' && <MissingPage base={base} />}
        <Contact profile={profile} base={base} />
      </AppShell>
    </Theme>
  );
}
