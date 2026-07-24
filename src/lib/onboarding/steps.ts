export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  target?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to AXIMIND',
    description: 'Let us take a quick tour of your new AI-powered CRM to get you started on the right foot.',
  },
  {
    id: 'create_contact',
    title: 'Manage Contacts',
    description: 'Keep all your customer information in one place. Add and organize your contacts easily.',
    target: 'a[href="/contacts"]',
    placement: 'right'
  },
  {
    id: 'create_lead',
    title: 'Track Leads',
    description: 'Never miss an opportunity. Track your potential customers and their engagement.',
    target: 'a[href="/leads"]',
    placement: 'right'
  },
  {
    id: 'pipeline',
    title: 'Visualize Your Pipeline',
    description: 'Manage your active deals using the drag-and-drop Kanban board.',
    target: 'a[href="/deals"]',
    placement: 'right'
  },
  {
    id: 'ai_assistant',
    title: 'Meet Your AI Assistant',
    description: 'Press Cmd+K to search instantly, or click here to chat with AXIMIND about your data.',
    target: 'a[href="/ai-assistant"]',
    placement: 'right'
  },
  {
    id: 'done',
    title: 'You are all set!',
    description: 'You are ready to accelerate your sales with AXIMIND. Dive in and explore.',
  }
];
