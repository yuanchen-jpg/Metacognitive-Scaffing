export enum GroupType {
  CONTROL = 'CONTROL',
  EXP_PLANNING = 'EXP_PLANNING',
  EXP_MONITORING = 'EXP_MONITORING',
  EXP_EVALUATION = 'EXP_EVALUATION',
  EXP_REFLECTION = 'EXP_REFLECTION'
}

export interface ParticipantProfile {
  name: string;
  age: string;
  education: string;
}

export type QuestionCategory = 
  | 'SEQUENCE' 
  | 'ODD_ONE_OUT' 
  | 'COMMON_FEATURE' 
  | 'OPERATIONS';

export interface Question {
  id: string; // e.g., "Q1", "Q8"
  imageUrl: string;
  category: QuestionCategory;
  categoryLabel: string;
  isTrap: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

export type ExperimentStatus = 'HOME' | 'SETUP' | 'RUNNING' | 'COMPLETED';