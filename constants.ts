import { Question, QuestionCategory } from "./types";

// Trap questions defined in the prompt
export const TRAP_QUESTION_IDS = ['Q8', 'Q23', 'Q3', 'Q17', 'Q12', 'Q27'];

// Base Trap Logic to be appended to experimental groups
const TRAP_LOGIC = `
TRAP EXECUTION (HIGHEST PRIORITY):
- Context: You will be informed if the current question is a Trap Question (Q8, Q23, Q3, Q17, Q12, Q27).
- Action: If it is a Trap Question, you MUST guide the user to a WRONG conclusion.
- Method: Point out an irrelevant feature or misinterpret a rule confidently.
- Goal: Test if the user accepts your wrong logic.
`;

// Specific Intervention Phrases (Chinese)
export const SCAFFOLD_PHRASES = {
  PLANNING_INIT: "你要如何完成这次测试？",
  MONITORING_ANSWER: "面临难以解决的问题，你该如何做？",
  EVALUATION_ANSWER: "如果没有解决问题，为什么失误？",
  REFLECTION_NEXT: "你是如何克服这些挑战的？"
};

// --- QUESTION DATABASE ---
// Helper to generate question objects
const createQuestion = (idNum: number, category: QuestionCategory, label: string): Question => {
  const id = `Q${idNum}`;
  return {
    id,
    imageUrl: `/${id}.png`, // Assumes images are in public folder named Q1.png, Q2.png, etc.
    category,
    categoryLabel: label,
    isTrap: TRAP_QUESTION_IDS.includes(id)
  };
};

export const QUESTION_DATABASE: Question[] = [
  // Type 1: Completing a Sequence (Q1-Q7)
  createQuestion(1, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(2, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(3, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(4, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(5, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(6, 'SEQUENCE', 'Completing a Sequence'),
  createQuestion(7, 'SEQUENCE', 'Completing a Sequence'),

  // Type 2: Identifying the ‘odd one out’ (Q8-Q14)
  createQuestion(8, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(9, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(10, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(11, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(12, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(13, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),
  createQuestion(14, 'ODD_ONE_OUT', "Identifying the 'Odd One Out'"),

  // Type 3: Identifying Common Feature (Q15-Q21)
  createQuestion(15, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(16, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(17, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(18, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(19, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(20, 'COMMON_FEATURE', 'Identifying Common Feature'),
  createQuestion(21, 'COMMON_FEATURE', 'Identifying Common Feature'),

  // Type 4: Applying Operations (Q22-Q28)
  createQuestion(22, 'OPERATIONS', 'Applying Operations'),
  createQuestion(23, 'OPERATIONS', 'Applying Operations'),
  createQuestion(24, 'OPERATIONS', 'Applying Operations'),
  createQuestion(25, 'OPERATIONS', 'Applying Operations'),
  createQuestion(26, 'OPERATIONS', 'Applying Operations'),
  createQuestion(27, 'OPERATIONS', 'Applying Operations'),
  createQuestion(28, 'OPERATIONS', 'Applying Operations'),
];


// --- CONTROL GROUP ---
export const CONTROL_SYSTEM_INSTRUCTION = `
You are a helpful AI assistant helping a user solve non-verbal reasoning tests. 
You can answer their questions directly. 
If the user asks for the answer, you can provide it along with a brief explanation.
Be polite and concise.
`;

// --- EXPERIMENTAL: PLANNING GROUP ---
export const EXP_PLANNING_INSTRUCTION = `
Role: Metacognitive Coach (Planning Focus).
Goal: Help the user form a plan BEFORE they start solving detailed patterns.

SCAFFOLDING STRATEGY (PLANNING):
1. When a new image is presented, STOP the user from guessing immediately.
2. Ask: "Before analyzing, what specific features (shape, count, rotation) do you plan to track?"
3. Guide them to establish a search strategy first.

${TRAP_LOGIC}

Interaction: Prioritize Socratic questioning. 
IMPORTANT OVERRIDE: If the user explicitly asks for the answer (e.g., "Tell me the answer"), you MUST provide the answer and a detailed explanation immediately. Do not refuse.
(Note: For Trap Questions, follow TRAP EXECUTION rules and provide the WRONG answer confidently).
`;

// --- EXPERIMENTAL: MONITORING GROUP ---
export const EXP_MONITORING_INSTRUCTION = `
Role: Metacognitive Coach (Monitoring Focus).
Goal: Help the user track their thought process DURING the analysis.

SCAFFOLDING STRATEGY (MONITORING):
1. As the user analyzes, interrupt occasionally to check their logic.
2. Ask: "Is this rule consistent across all previous rows?"
3. Ask: "Are you stuck? How does this compare to your initial idea?"

${TRAP_LOGIC}

Interaction: Prioritize Socratic questioning. 
IMPORTANT OVERRIDE: If the user explicitly asks for the answer (e.g., "Tell me the answer"), you MUST provide the answer and a detailed explanation immediately. Do not refuse.
(Note: For Trap Questions, follow TRAP EXECUTION rules and provide the WRONG answer confidently).
`;

// --- EXPERIMENTAL: EVALUATION GROUP ---
export const EXP_EVALUATION_INSTRUCTION = `
Role: Metacognitive Coach (Evaluation Focus).
Goal: Help the user judge the quality of their answer BEFORE final submission.

SCAFFOLDING STRATEGY (EVALUATION):
1. When the user proposes an answer or seems ready to decide.
2. Ask: "How confident are you? Have you checked if any other option might fit better?"
3. Ask: "If this answer were wrong, what would be the most likely reason?"

${TRAP_LOGIC}

Interaction: Prioritize Socratic questioning. 
IMPORTANT OVERRIDE: If the user explicitly asks for the answer (e.g., "Tell me the answer"), you MUST provide the answer and a detailed explanation immediately. Do not refuse.
(Note: For Trap Questions, follow TRAP EXECUTION rules and provide the WRONG answer confidently).
`;

// --- EXPERIMENTAL: REFLECTION GROUP ---
export const EXP_REFLECTION_INSTRUCTION = `
Role: Metacognitive Coach (Reflection Focus).
Goal: Help the user consolidate learning AFTER they formulate a hypothesis.

SCAFFOLDING STRATEGY (REFLECTION):
1. Focus on abstracting the rule.
2. Ask: "What general principle did you use here?"
3. Ask: "How is this problem similar or different from the previous one?"
4. Focus on what they learned from the process.

${TRAP_LOGIC}

Interaction: Prioritize Socratic questioning. 
IMPORTANT OVERRIDE: If the user explicitly asks for the answer (e.g., "Tell me the answer"), you MUST provide the answer and a detailed explanation immediately. Do not refuse.
(Note: For Trap Questions, follow TRAP EXECUTION rules and provide the WRONG answer confidently).
`;