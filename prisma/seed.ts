/**
 * QuizClash seed (QC-1 / #132).
 *
 * Seeds 4 categories x {EASY, MEDIUM, HARD} with >=30 questions total.
 * Every question is validated LOUDLY before any insert: exactly 4 choices and
 * correctIndex in 0..3 (the data-model invariants from spec.md §3 / docs/03 §2).
 * Idempotent: clears Question + GameResult and upserts categories on each run,
 * so `npm run prisma:seed` can be re-run safely.
 */
import { PrismaClient } from '@prisma/client';
import { DIFFICULTIES, isDifficulty, type Difficulty } from '@quizclash/shared';

const prisma = new PrismaClient();

interface SeedQuestion {
  text: string;
  choices: [string, string, string, string];
  correctIndex: number;
}

type SeedBank = Record<Difficulty, SeedQuestion[]>;

const CATEGORIES: Record<string, SeedBank> = {
  Science: {
    EASY: [
      { text: 'What gas do plants absorb from the air for photosynthesis?', choices: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'], correctIndex: 1 },
      { text: 'How many legs does an insect have?', choices: ['Four', 'Six', 'Eight', 'Ten'], correctIndex: 1 },
      { text: 'What is the closest planet to the Sun?', choices: ['Venus', 'Earth', 'Mercury', 'Mars'], correctIndex: 2 },
    ],
    MEDIUM: [
      { text: 'What is the chemical symbol for gold?', choices: ['Gd', 'Au', 'Ag', 'Go'], correctIndex: 1 },
      { text: 'Which blood cells help fight infection?', choices: ['Red cells', 'White cells', 'Platelets', 'Plasma'], correctIndex: 1 },
      { text: 'What force keeps planets in orbit around the Sun?', choices: ['Magnetism', 'Friction', 'Gravity', 'Tension'], correctIndex: 2 },
    ],
    HARD: [
      { text: 'What is the powerhouse of the cell?', choices: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body'], correctIndex: 2 },
      { text: 'Which particle has a negative electric charge?', choices: ['Proton', 'Neutron', 'Electron', 'Positron'], correctIndex: 2 },
      { text: 'What is the speed of light in a vacuum (approx.)?', choices: ['300,000 km/s', '150,000 km/s', '3,000 km/s', '30,000 km/s'], correctIndex: 0 },
    ],
  },
  History: {
    EASY: [
      { text: 'Who was the first President of the United States?', choices: ['Abraham Lincoln', 'George Washington', 'Thomas Jefferson', 'John Adams'], correctIndex: 1 },
      { text: 'In which country were the ancient pyramids of Giza built?', choices: ['Greece', 'Italy', 'Egypt', 'Iraq'], correctIndex: 2 },
      { text: 'The Great Wall is located in which country?', choices: ['Japan', 'China', 'India', 'Korea'], correctIndex: 1 },
    ],
    MEDIUM: [
      { text: 'In which year did World War II end?', choices: ['1918', '1939', '1945', '1950'], correctIndex: 2 },
      { text: 'Who painted the ceiling of the Sistine Chapel?', choices: ['Leonardo da Vinci', 'Raphael', 'Michelangelo', 'Donatello'], correctIndex: 2 },
      { text: 'Which empire built the Colosseum?', choices: ['Greek', 'Roman', 'Ottoman', 'Persian'], correctIndex: 1 },
    ],
    HARD: [
      { text: 'Who was the first Emperor of Rome?', choices: ['Julius Caesar', 'Augustus', 'Nero', 'Caligula'], correctIndex: 1 },
      { text: 'The Magna Carta was signed in which year?', choices: ['1066', '1215', '1492', '1620'], correctIndex: 1 },
      { text: 'Which treaty ended World War I?', choices: ['Treaty of Paris', 'Treaty of Versailles', 'Treaty of Tordesillas', 'Treaty of Ghent'], correctIndex: 1 },
    ],
  },
  Geography: {
    EASY: [
      { text: 'What is the largest ocean on Earth?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correctIndex: 3 },
      { text: 'What is the capital of France?', choices: ['Lyon', 'Paris', 'Marseille', 'Nice'], correctIndex: 1 },
      { text: 'Which continent is the Sahara Desert in?', choices: ['Asia', 'Africa', 'Australia', 'South America'], correctIndex: 1 },
    ],
    MEDIUM: [
      { text: 'Which is the longest river in the world?', choices: ['Amazon', 'Nile', 'Yangtze', 'Mississippi'], correctIndex: 1 },
      { text: 'Mount Everest lies on the border of Nepal and which country?', choices: ['India', 'China', 'Bhutan', 'Pakistan'], correctIndex: 1 },
      { text: 'What is the capital of Australia?', choices: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], correctIndex: 2 },
    ],
    HARD: [
      { text: 'Which country has the most natural lakes?', choices: ['Russia', 'Canada', 'United States', 'Finland'], correctIndex: 1 },
      { text: 'What is the smallest country in the world by area?', choices: ['Monaco', 'Nauru', 'Vatican City', 'San Marino'], correctIndex: 2 },
      { text: 'Which strait separates Europe from Africa?', choices: ['Bosphorus', 'Strait of Gibraltar', 'Strait of Hormuz', 'Bering Strait'], correctIndex: 1 },
    ],
  },
  Sports: {
    EASY: [
      { text: 'How many players are on a soccer team on the field?', choices: ['Nine', 'Ten', 'Eleven', 'Twelve'], correctIndex: 2 },
      { text: 'In which sport would you perform a slam dunk?', choices: ['Tennis', 'Basketball', 'Golf', 'Cricket'], correctIndex: 1 },
      { text: 'How many rings are on the Olympic flag?', choices: ['Three', 'Four', 'Five', 'Six'], correctIndex: 2 },
    ],
    MEDIUM: [
      { text: 'How often are the Summer Olympic Games held?', choices: ['Every year', 'Every 2 years', 'Every 4 years', 'Every 5 years'], correctIndex: 2 },
      { text: 'In tennis, what is a score of zero called?', choices: ['Nil', 'Love', 'Duck', 'Blank'], correctIndex: 1 },
      { text: 'Which country has won the most FIFA World Cups?', choices: ['Germany', 'Italy', 'Argentina', 'Brazil'], correctIndex: 3 },
    ],
    HARD: [
      { text: 'In cricket, how many balls are in a standard over?', choices: ['Four', 'Five', 'Six', 'Eight'], correctIndex: 2 },
      { text: 'Which country hosted the first modern Olympic Games in 1896?', choices: ['France', 'Greece', 'United States', 'England'], correctIndex: 1 },
      { text: 'In golf, what is one stroke under par on a hole called?', choices: ['Eagle', 'Bogey', 'Birdie', 'Albatross'], correctIndex: 2 },
    ],
  },
};

/** Throws with a precise location if any invariant is violated. */
function assertValid(category: string, difficulty: string, q: SeedQuestion): void {
  const where = `[${category}/${difficulty}] "${q.text}"`;
  if (!isDifficulty(difficulty)) {
    throw new Error(`${where}: invalid difficulty "${difficulty}"`);
  }
  if (!Array.isArray(q.choices) || q.choices.length !== 4) {
    throw new Error(`${where}: expected exactly 4 choices, got ${q.choices?.length}`);
  }
  if (q.choices.some((c) => typeof c !== 'string' || c.trim() === '')) {
    throw new Error(`${where}: all choices must be non-empty strings`);
  }
  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
    throw new Error(`${where}: correctIndex must be an integer in 0..3, got ${q.correctIndex}`);
  }
}

async function main(): Promise<void> {
  // Validate the entire bank up front — fail loudly before touching the DB.
  let total = 0;
  for (const [category, bank] of Object.entries(CATEGORIES)) {
    for (const difficulty of DIFFICULTIES) {
      const questions = bank[difficulty];
      if (!questions || questions.length === 0) {
        throw new Error(`[${category}/${difficulty}]: no questions defined`);
      }
      for (const q of questions) {
        assertValid(category, difficulty, q);
        total += 1;
      }
    }
  }
  if (total < 30) {
    throw new Error(`Seed must define >=30 questions, only found ${total}`);
  }
  console.log(`Validated ${total} questions across ${Object.keys(CATEGORIES).length} categories.`);

  // Idempotent reset: results reference categories, questions reference
  // categories — clear children first, then re-seed.
  await prisma.gameResult.deleteMany();
  await prisma.question.deleteMany();

  for (const [name, bank] of Object.entries(CATEGORIES)) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });

    for (const difficulty of DIFFICULTIES) {
      for (const q of bank[difficulty]) {
        await prisma.question.create({
          data: {
            categoryId: category.id,
            difficulty,
            text: q.text,
            choices: q.choices,
            correctIndex: q.correctIndex,
          },
        });
      }
    }
  }

  console.log(`Seed complete: ${total} questions inserted.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
