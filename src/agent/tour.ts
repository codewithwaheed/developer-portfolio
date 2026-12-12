import type { AgentAction } from './actions';

/** After the lock screen: the agent opens Waheed's intro so visitors meet him first. */
export const INTRO: AgentAction[] = [
  { type: 'open_app', app: 'me' },
  {
    type: 'say',
    text: "Hi, I'm Waheed's agent. Here's his intro. Ask me anything below, or let me give you a quick tour.",
  },
];

/** The "Let the agent drive" walkthrough: me, experience, projects (featured first), consult. */
export const TOUR: AgentAction[] = [
  { type: 'open_app', app: 'me' },
  { type: 'say', text: "Let's start with who Waheed is. This is his intro." },
  { type: 'open_app', app: 'experience' },
  { type: 'say', text: "Here's where he has worked and what he did there." },
  { type: 'open_app', app: 'projects' },
  { type: 'say', text: 'And here are his projects, with the featured builds up front.' },
  { type: 'open_app', app: 'consult' },
  {
    type: 'say',
    text: "If you'd like to work with Waheed, this is where to start. That's the tour!",
  },
];
