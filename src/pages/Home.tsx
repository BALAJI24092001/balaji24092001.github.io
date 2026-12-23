import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import type {ReactNode} from 'react';
import type {Page} from '../../site/types.ts';
import {CodeScan} from '../graphics/CodeScan.tsx';
import {Confounder} from '../graphics/Confounder.tsx';
import {Hero} from '../graphics/Hero.tsx';
import {Intervals} from '../graphics/Intervals.tsx';
import {Outcomes} from '../graphics/Outcomes.tsx';
import {Pop} from '../graphics/Pop.tsx';
import {Stadium} from '../graphics/Stadium.tsx';
import {Steps} from '../graphics/Steps.tsx';
import {XRay} from '../graphics/XRay.tsx';
import {Education} from './Education.tsx';
import {Part, Screen} from './Screen.tsx';
import {Skills} from './Skills.tsx';
import {Writing} from './Writing.tsx';

const CANDIDATES = 75_854; // GATE 2025 Data Science & AI, from data/profile.yaml's achievements

// What each job and project in profile.yaml plays with. A job gets one screen per entry here, and its points are
// dealt out to them in order. One without an entry still gets a plain screen.
const JOB_SCREENS: Record<string, {heading: string; play: ReactNode}[]> = {
  'GlaxoSmithKline (GSK)': [
    {heading: 'Same patients, opposite answer.', play: <Confounder />},
    {heading: 'One patient, several possible outcomes.', play: <Outcomes />},
  ],
};
const PROJECT_PLAY: Record<string, ReactNode> = {
  AutoGrader: <CodeScan />,
  'Thoracic Disease Detection': <XRay />,
};
const DARK_PROJECT = 'Thoracic Disease Detection'; // an X-ray wants a dark room

const Points = ({items}: {items: string[]}) => (
  <ul className="points">{items.map((item) => <li key={item}>{item}</li>)}</ul>
);
const Tags = ({items}: {items: string[]}) => (
  <HStack gap={1} wrap="wrap">{items.map((item) => <Token key={item} label={item} size="lg" />)}</HStack>
);
const Lead = ({children}: {children: ReactNode}) => <Text type="large" as="p" weight="normal" textWrap="pretty">{children}</Text>;

export function Home({page, base}: {page: Extract<Page, {kind: 'home'}>; base: string}) {
  const {profile: p} = page;
  return (
    <>
      <Hero profile={p} base={base} />

      <Screen id="about">
        <Part>
          <Pop level={2}>I care about what a model’s output actually means.</Pop>
          {p.about.map((text) => <Text key={text} type="body" as="p" textWrap="pretty">{text}</Text>)}
          <Tags items={p.focus} />
        </Part>
        <Part play><Intervals /></Part>
      </Screen>

      <Screen id="gate" tone="ink" after="paper" layout="flip">
        <Part>
          <Pop level={2}>{`${CANDIDATES.toLocaleString('en-IN')} candidates. A\u00a0seat in the front row.`}</Pop>
          <Lead>
            Everyone who took GATE 2025 Data Science and AI would fill a stadium. Here they are, seated by rank, with the
            best nearest the pitch. The red seat is mine.
          </Lead>
          {p.achievements.map((a) => (
            <Text key={a.title} type="body" as="p"><b>{a.title.replace(' — ', ', ')}</b><br />{a.detail.replace(' · ', ', ')}</Text>
          ))}
        </Part>
        <Part play>
          <Stadium rank={p.gate_2025.DA} total={CANDIDATES} />
          <Text type="large" as="p">Drag to walk around. The crowd stands up for your cursor.</Text>
        </Part>
      </Screen>

      {p.experience.flatMap((job, j) => {
        const screens = JOB_SCREENS[job.company] ?? [{heading: `${job.role}, ${job.company}`, play: null}];
        return screens.map(({heading, play}, i) => (
          <Screen key={job.company + i} id={j + i === 0 ? 'experience' : undefined} after={j + i === 0 ? 'ink' : undefined}>
            <Part>
              <Pop level={2}>{heading}</Pop>
              <Text type="body" as="p">
                <b>{job.role}, {job.company}</b><br />{job.period.replace(' — ', ' to ')}, {job.location}
              </Text>
              <Points items={i === screens.length - 1 ? job.points.slice(i) : [job.points[i]]} />
              <Tags items={job.tags} />
            </Part>
            {play && <Part play>{play}</Part>}
          </Screen>
        ));
      })}

      {p.projects.map((project, i) => (
        <Screen key={project.title} id={i === 0 ? 'work' : undefined} layout={i % 2 ? 'flip' : 'duo'}
          tone={project.title === DARK_PROJECT ? 'ink' : 'paper'} after={project.title === DARK_PROJECT ? 'paper' : undefined}>
          <Part>
            <Pop level={2}>{project.title}</Pop>
            <Text type="large" as="p" weight="normal">{project.subtitle}, {project.year}. <b>{project.metric.replace(' · ', ' and ')}</b></Text>
            <Points items={project.points} />
            <Tags items={project.tags} />
          </Part>
          {PROJECT_PLAY[project.title] && <Part play>{PROJECT_PLAY[project.title]}</Part>}
        </Screen>
      ))}

      <Skills profile={p} />
      <Education education={p.education} />
      <Writing posts={page.posts} notes={page.notes} base={base} />
      <Steps />
    </>
  );
}
