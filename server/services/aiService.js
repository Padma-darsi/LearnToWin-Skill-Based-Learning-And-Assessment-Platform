


import OpenAI from "openai";

const MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";

if (!process.env.OPENROUTER_API_KEY) {
  throw new Error("OPENROUTER_API_KEY is missing");
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

// =================================
// COMMON AI RESPONSE HANDLER
// =================================

const generateAIResponse = async (prompt, maxTokens = 6000) => {
  console.log("Using OpenRouter model:", MODEL);

  let completion;

  try {
    completion = await client.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: maxTokens,
    });
  } catch (error) {
    console.error("OpenRouter API Error:", {
      status: error.status,
      message: error.message,
      code: error.code,
    });

    if (error.status === 429) {
      const customError = new Error(
        "AI service is temporarily busy. Please try again in a few minutes."
      );
      customError.statusCode = 503;
      throw customError;
    }

    if (error.status === 401) {
      const customError = new Error(
        "OpenRouter API authentication failed. Check your API key."
      );
      customError.statusCode = 500;
      throw customError;
    }

    throw new Error("Unable to connect to the AI service. Please try again.");
  }

  const content = completion.choices?.[0]?.message?.content;

  let rawText = "";

  if (typeof content === "string") {
    rawText = content;
  } else if (Array.isArray(content)) {
    rawText = content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("\n");
  }

  if (!rawText.trim()) {
    throw new Error("AI returned an empty response");
  }

  // Remove Markdown code fences
  let cleanedText = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  // Extract JSON array
  const start = cleanedText.indexOf("[");
  const end = cleanedText.lastIndexOf("]");

  if (start === -1 || end === -1 || end < start) {
    console.error("Invalid AI response:", rawText);
    throw new Error("AI did not return a valid JSON array");
  }

  cleanedText = cleanedText.substring(start, end + 1);

  try {
    return JSON.parse(cleanedText);
  } catch (error) {
    console.error("AI JSON parsing failed:", rawText);
    throw new Error("AI returned invalid JSON");
  }
};

// =================================
// AI ANALYSIS
// =================================

export const generateAIAnalysis = async (wrongAnswers) => {
  if (!Array.isArray(wrongAnswers) || wrongAnswers.length === 0) {
    throw new Error("No wrong answers provided for AI analysis");
  }

  const prompt = `
You are an expert AI learning assistant.

Analyze the student's incorrect quiz answers.

Return ONLY a valid JSON array.
Do not return Markdown.
Do not include explanations outside JSON.
Do not use triple backticks.

REQUIRED JSON FORMAT:

[
  {
    "question": "",
    "yourAnswer": "",
    "correctAnswer": "",
    "explanation": "",
    "whyOthersWrong": "",
    "interviewTip": "",
    "improvementTip": "",
    "recommendedTopics": ["", "", ""]
  }
]

STUDENT'S WRONG ANSWERS:

${JSON.stringify(wrongAnswers, null, 2)}

INSTRUCTIONS:

1. Analyze every incorrect question separately.
2. Explain the concept in beginner-friendly language.
3. Explain why the student's answer is incorrect.
4. Explain why the correct answer is correct.
5. Explain why the other options are incorrect.
6. Provide a useful technical interview insight.
7. Give a practical improvement tip.
8. Recommend three relevant topics for further learning.
9. Preserve the original question and answer information.
10. Return one analysis object for every wrong answer.

Return ONLY the JSON array.
`;

  const analysis = await generateAIResponse(prompt, 8000);

  if (!Array.isArray(analysis)) {
    throw new Error("AI analysis must be a JSON array");
  }

  return analysis;
};

// =================================
// AI PRACTICE QUIZ
// =================================

export const generatePracticeQuizAI = async ({
  skill,
  weakTopics = [],
  wrongAnswers = [],
  aiAnalysis = [],
}) => {
  if (!skill) {
    throw new Error("Selected skill is required");
  }

  if (!Array.isArray(wrongAnswers) || wrongAnswers.length === 0) {
    throw new Error("Wrong answers are required to generate practice quiz");
  }

  const prompt = `
You are an expert technical assessment question generator
and personalized AI learning assistant.

Your task is to help students improve concepts
they answered incorrectly in their original quiz.

SELECTED SKILL:
${skill}

STUDENT'S ORIGINAL WRONG ANSWERS:
${JSON.stringify(wrongAnswers, null, 2)}

EXISTING AI ANALYSIS:
${JSON.stringify(aiAnalysis, null, 2)}

IDENTIFIED WEAK TOPICS:
${JSON.stringify(weakTopics, null, 2)}

IMPORTANT INSTRUCTIONS:

1. Carefully study the original wrong answers.
2. Study the existing AI analysis and explanations.
3. Identify the exact misunderstood concepts.
4. Generate exactly 5 NEW multiple-choice questions.
5. Test whether the student understands the concepts.
6. Do not copy original questions.
7. Do not simply change the wording of original questions.
8. Use different scenarios and practical examples.
9. Prioritize actual mistakes over generic weak topics.
10. Every question must belong to this skill: ${skill}
11. Do not generate unrelated questions.
12. Keep questions beginner-friendly but meaningful.
13. Every question must have exactly 4 distinct options.
14. Every question must have exactly one correct answer.

OUTPUT FORMAT:

Return ONLY a valid JSON array.

[
  {
    "question": "New question testing a weak concept",
    "options": [
      "Option 1",
      "Option 2",
      "Option 3",
      "Option 4"
    ],
    "correctAnswer": 0
  }
]

FINAL VALIDATION:

- Exactly 5 questions.
- Exactly 4 options per question.
- correctAnswer must be an integer from 0 to 3.
- Questions must target actual weak concepts.
- Questions must be different from original questions.
- No unrelated topics.
- Return valid JSON only.
`;

  const quiz = await generateAIResponse(prompt, 4000);

  if (
    !Array.isArray(quiz) ||
    quiz.length !== 5 ||
    quiz.some(
      (q) =>
        typeof q.question !== "string" ||
        !Array.isArray(q.options) ||
        q.options.length !== 4 ||
        new Set(q.options).size !== 4 ||
        !Number.isInteger(q.correctAnswer) ||
        q.correctAnswer < 0 ||
        q.correctAnswer > 3
    )
  ) {
    console.error("Invalid AI practice quiz:", quiz);
    throw new Error("AI returned an invalid quiz format");
  }

  return quiz;
};
