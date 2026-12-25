export const site = {
  title: 'Kartik Jagdale',
  tagline: 'A Personal Technical/ Non-Technical Blog',
  /** Split in two to control where the header breaks the line. */
  descriptionLines: [
    'Senior Frontend Engineer (Angular, TypeScript, NgRx, Nx MonoRepo).',
    'Shipping AI-agentic workflows: Building with Claude Code, MCP servers, custom agent skills, hooks.',
  ],
  get description(): string {
    return this.descriptionLines.join(' ');
  },
  ogImage: '/og-default.png',
};
