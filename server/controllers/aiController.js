
import {
  generateAIAnalysis,
  generatePracticeQuizAI,
} from "../services/aiService.js";

// =================================
// ANALYZE QUIZ
// =================================

export const analyzeQuiz = async (req, res) => {
  try {
    const { wrongAnswers } = req.body || {};

    // Validate wrong answers
    if (
      !Array.isArray(wrongAnswers) ||
      wrongAnswers.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "No wrong answers provided",
      });
    }

    console.log("===== AI ANALYSIS REQUEST =====");
    console.log("Wrong Answers Count:", wrongAnswers.length);

    const analysis = await generateAIAnalysis(wrongAnswers);

    console.log("AI Analysis Generated Successfully");

    return res.status(200).json({
      success: true,
      analysis,
    });

  } catch (error) {
    console.error("AI Analysis Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "AI analysis failed",
    });
  }
};

// =================================
// GENERATE AI PRACTICE QUIZ
// =================================

export const generatePracticeQuiz = async (req, res) => {
  try {
    console.log("===== AI PRACTICE QUIZ REQUEST =====");

    const {
      skill,
      weakTopics = [],
      wrongAnswers,
      aiAnalysis = [],
    } = req.body || {};

    console.log("Skill:", skill);
    console.log("Weak Topics:", weakTopics);
    console.log("Wrong Answers Count:", wrongAnswers?.length);
    console.log("AI Analysis Count:", aiAnalysis?.length);

    // Validate skill and wrong answers
    if (
      !skill ||
      typeof skill !== "string" ||
      !Array.isArray(wrongAnswers) ||
      wrongAnswers.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Skill and wrong answers are required",
      });
    }

    // Validate optional fields
    if (
      !Array.isArray(weakTopics) ||
      !Array.isArray(aiAnalysis)
    ) {
      return res.status(400).json({
        success: false,
        message: "Weak topics and AI analysis must be arrays",
      });
    }

    // Generate personalized practice quiz
    const quiz = await generatePracticeQuizAI({
      skill,
      weakTopics,
      wrongAnswers,
      aiAnalysis,
    });

    console.log("AI Practice Quiz Generated Successfully");
    console.log("Generated Questions:", quiz.length);

    return res.status(200).json({
      success: true,
      quiz,
    });

  } catch (error) {
    console.error("AI Practice Quiz Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "AI Practice Quiz failed",
    });
  }
};
