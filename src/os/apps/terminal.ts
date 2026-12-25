import type { PortfolioContent } from '@/content/types';
import { siteConfig } from '@/config/site';
import { plainText, projectName, projectSlug } from '@/content/projectPage';
import { WALLPAPERS, type Wallpaper } from '../themeScript';
import { APP_IDS, appMeta, isAppId, type AppId } from './registry';

export interface TerminalContext {
  openApp(id: AppId): void;
  openProject?(id: string): void;
  setTheme?(mode: 'light' | 'dark' | 'system'): void;
  setWallpaper?(w: Wallpaper): void;
  /** Hand a question to the agent. */
  ask?(question: string): void;
  content: PortfolioContent;
}

export interface CommandResult {
  output: string[];
  clear?: boolean;
}

const LS = ['me.md', 'experience.app', 'projects/', 'consult.cal', 'pensieve/', 'resume.pdf'];

const HELP = [
  'Commands:',
  '  help            show this list',
  '  ls              list the desktop',
  '  ls projects     list every project',
  '  cat me.md       read the about text',
  '  cat <project>   read about a project (e.g. cat zorx)',
  '  open <name>     open an app or a project',
  '  whoami          who you are talking to',
  '  skills          the stack, in one line',
  '  neofetch        system summary',
  '  ask <question>  ask the agent',
  '  theme <mode>    light, dark or system',
  '  wallpaper <w>   aurora, lagoon, ember or graphite',
  '  play            play Four in a Row against the agent',
  '  clear           clear the screen',
  '',
  'Tab completes, up and down recall history.',
];

const COMMANDS = [
  'help',
  'ls',
  'cat',
  'open',
  'whoami',
  'skills',
  'neofetch',
  'ask',
  'theme',
  'wallpaper',
  'play',
  'clear',
  'sudo',
];
const THEMES = ['light', 'dark', 'system'] as const;

const findProject = (arg: string, c: PortfolioContent) => {
  const q = arg.toLowerCase().replace(/^projects\//, '');
  return c.projects.find((p) => p.id === q || projectSlug(p) === q);
};

/** Tab completion: the finished line, plus the candidates when more than one fits. */
export function complete(
  input: string,
  content: PortfolioContent,
): { value: string; options: string[] } {
  const parts = input.replace(/^\s+/, '').split(/\s+/);
  const last = parts.at(-1) ?? '';
  const slugs = content.projects.map(projectSlug);
  const pool =
    parts.length === 1
      ? COMMANDS
      : parts.length > 2
        ? []
        : ({
            open: [...APP_IDS, ...slugs],
            cat: ['me.md', ...slugs],
            ls: ['projects'],
            theme: [...THEMES],
            wallpaper: [...WALLPAPERS],
            sudo: ['hire waheed'],
          }[parts[0]] ?? []);
  const options = pool.filter((o) => o.startsWith(last.toLowerCase()));
  if (options.length === 0) return { value: input, options: [] };
  let prefix = options[0];
  for (const o of options) while (!o.startsWith(prefix)) prefix = prefix.slice(0, -1);
  const done = options.length === 1 ? `${prefix} ` : prefix;
  return {
    value: [...parts.slice(0, -1), done].join(' '),
    options: options.length > 1 ? options : [],
  };
}

const stripHtml = (html: string) => plainText(html).replace(/ ([.,!?;:])/g, '$1');

function resolveApp(arg: string): AppId | null {
  const q = arg.toLowerCase();
  if (isAppId(q)) return q;
  const stripped = q.replace(/\/$/, '');
  return (
    APP_IDS.find((id) => {
      const title = appMeta[id].title.toLowerCase();
      return title === q || title.replace(/\/$/, '') === stripped;
    }) ?? null
  );
}

export function runCommand(input: string, ctx: TerminalContext): CommandResult {
  const words = input.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { output: [] };
  const [cmd, ...args] = words;

  switch (cmd) {
    case 'help':
      return { output: HELP };
    case 'ls':
      if (args[0]?.replace(/\/$/, '') === 'projects') {
        return { output: ctx.content.projects.map((p) => projectSlug(p)) };
      }
      return { output: [...LS] };
    case 'whoami':
      return {
        output: [
          `You are a visitor. This is the portfolio of ${siteConfig.name}, ${siteConfig.title}.`,
        ],
      };
    case 'skills':
      return { output: [ctx.content.about.skills.join(', ')] };
    case 'neofetch': {
      const { jobs, projects, posts, about } = ctx.content;
      return {
        output: [
          `${siteConfig.name.toLowerCase().replace(/\s+/g, '')}@agentos`,
          '-------------------',
          `Role      ${siteConfig.title}`,
          ...(jobs[0] ? [`Host      ${jobs[0].company}, ${jobs[0].location}`] : []),
          `Packages  ${about.skills.length} skills, ${projects.length} projects, ${posts.length} posts`,
          'Shell     waheed-1 (agent)',
          `Contact   ${siteConfig.email}`,
        ],
      };
    }
    case 'theme': {
      const mode = THEMES.find((t) => t === args[0]);
      if (!mode) return { output: ['usage: theme light | dark | system'] };
      ctx.setTheme?.(mode);
      return { output: [`theme set to ${mode}`] };
    }
    case 'wallpaper': {
      const w = WALLPAPERS.find((x) => x === args[0]);
      if (!w) return { output: [`usage: wallpaper ${WALLPAPERS.join(' | ')}`] };
      ctx.setWallpaper?.(w);
      return { output: [`wallpaper set to ${w}`] };
    }
    case 'ask': {
      const q = args.join(' ');
      if (!q) return { output: ['usage: ask <question>'] };
      ctx.ask?.(q);
      return { output: ['asking the agent...'] };
    }
    case 'clear':
      return { output: [], clear: true };
    case 'cat': {
      if (args[0] === 'me.md') {
        return {
          output: [siteConfig.name, siteConfig.title, '', stripHtml(ctx.content.about.html)],
        };
      }
      const project = args[0] ? findProject(args[0], ctx.content) : undefined;
      if (project) {
        return {
          output: [
            project.title,
            ...(project.company ? [`Built at ${project.company}`] : []),
            '',
            stripHtml(project.description),
            '',
            `Tech: ${project.tech.join(', ')}`,
            `Run 'open ${projectSlug(project)}' to see it.`,
          ],
        };
      }
      return { output: [args[0] ? `cat: ${args[0]}: No such file` : 'cat: missing file operand'] };
    }
    case 'open': {
      const target = args.join(' ');
      const id = target ? resolveApp(target) : null;
      const project = !id && target ? findProject(target, ctx.content) : undefined;
      if (project) {
        ctx.openApp('projects');
        ctx.openProject?.(project.id);
        return { output: [`opening ${projectName(project)}...`] };
      }
      if (!id) return { output: [`open: no such app: ${target}`] };
      ctx.openApp(id);
      return { output: [`opening ${appMeta[id].title}...`] };
    }
    case 'play':
      ctx.openApp('arcade');
      return { output: ['loading four-in-a-row... good luck.'] };
    case 'sudo':
      if (args.join(' ') === 'hire waheed') {
        ctx.openApp('consult');
        return { output: ['permission granted. Opening consult.cal...'] };
      }
      return { output: [`command not found: ${cmd}`] };
    default:
      return { output: [`command not found: ${cmd}`] };
  }
}
