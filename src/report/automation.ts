// Geçici: Task 3'te doldurulur.
import type { RepoFacts } from './types';

export interface AutomationContent {
  placeholder: true;
}

export function automationContent(_repo: RepoFacts, _realPlayers: number, _mechanics: readonly string[]): AutomationContent {
  return { placeholder: true };
}
