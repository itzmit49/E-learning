import express from 'express';
import multer from 'multer';
import OpenAI from 'openai';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import Deck from '../models/Deck.js';
import Course from '../models/Course.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const { title = 'Untitled Deck', learningGoal = 'General Knowledge', cardType = 'mixed', difficulty = 'medium', numberOfCards = '10', sessionId } = req.body;
    const file = req.file;

    if (!sessionId) return res.status(400).json({ error: 'Session ID is required' });
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Parse PDF
    const pdfData = await pdfParse(file.buffer);
    const textContent = pdfData.text;

    if (!textContent || textContent.trim().length === 0) {
      return res.status(400).json({ error: 'Could not extract text from the PDF' });
    }

    const truncatedText = textContent.substring(0, 50000);
    const openai = new OpenAI({
      apiKey: process.env.NVIDIA_API_KEY,
      baseURL: 'https://integrate.api.nvidia.com/v1',
    });

    const prompt = `
You are an expert AI study assistant.
Analyze the following study material extracted from a PDF.
Generate high-quality flashcards based on:
Learning Goal: ${learningGoal}
Card Type: ${cardType}
Difficulty: ${difficulty}
Number of Cards: ${parseInt(numberOfCards, 10)}

Requirements:
- Focus only on important concepts
- Keep flashcards concise
- Make answers clear and easy to remember
- Highlight exam-relevant topics
- If formulas exist, include them
- If definitions exist, convert them into cards
- If concept explanation is needed, keep it short and student-friendly

Return EXACTLY a JSON array in this format, and nothing else (no markdown blocks like \`\`\`json):
[
 {
   "question": "...",
   "answer": "...",
   "type": "definition | qa | formula | concept"
 }
]

Study Material:
${truncatedText}
`;

    const completion = await openai.chat.completions.create({
      model: "z-ai/glm-5.2",
      messages: [{"role":"user","content":prompt}],
      temperature: 0.7,
      max_tokens: 16384,
      stream: false
    });
    
    const responseText = completion.choices[0].message.content;

    let flashcards;
    try {
      let cleanedText = responseText.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.substring(7);
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.substring(3);
      }
      if (cleanedText.endsWith('```')) {
        cleanedText = cleanedText.substring(0, cleanedText.length - 3);
      }
      flashcards = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", responseText);
      return res.status(500).json({ error: 'Failed to generate valid flashcards format.' });
    }

    const newDeck = new Deck({
      sessionId,
      title,
      learningGoal,
      difficulty,
      cards: flashcards
    });

    await newDeck.save();

    res.status(201).json({ success: true, deckId: newDeck._id, deck: newDeck });
  } catch (error) {
    console.error('Error generating flashcards:', error);
    res.status(500).json({ error: error.message || 'Something went wrong' });
  }
});

router.post('/course', upload.single('file'), async (req, res) => {
  try {
    const { sessionId, difficultyLevel = 'Intermediate' } = req.body;
    const file = req.file;

    if (!sessionId) return res.status(400).json({ error: 'Session ID is required' });
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Parse PDF
    const pdfData = await pdfParse(file.buffer);
    const textContent = pdfData.text;

    if (!textContent || textContent.trim().length === 0) {
      return res.status(400).json({ error: 'Could not extract text from the PDF' });
    }

    // A course needs a lot of context, allow up to 80,000 characters
    const truncatedText = textContent.substring(0, 80000);
    const openai = new OpenAI({
      apiKey: process.env.NVIDIA_API_KEY,
      baseURL: 'https://integrate.api.nvidia.com/v1',
    });

    const prompt = `
You are an expert Course Creator and Instructional Designer.
Analyze the following study material extracted from a PDF.
Convert the material into a structured learning course.

Difficulty Level: ${difficultyLevel}

Requirements:
1. Return EXACTLY a JSON object and nothing else (no markdown blocks like \`\`\`json).
2. The JSON object must match this structure:
{
  "title": "Course Title",
  "description": "A comprehensive course description...",
  "estimatedLearningTime": "e.g., 4 Hours",
  "learningObjectives": ["Objective 1", "Objective 2"],
  "prerequisites": ["Prerequisite 1"],
  "difficultyLevel": "${difficultyLevel}",
  "tableOfContents": ["Chapter 1: ...", "Chapter 2: ..."],
  "chapters": [
    {
      "title": "Chapter 1: Introduction",
      "topics": [
        {
          "title": "Topic 1.1",
          "subtopics": [
            {
              "title": "Subtopic 1.1.1",
              "lessons": [
                {
                  "title": "Lesson 1: Basics",
                  "explanations": "Well-structured explanations...",
                  "keyTakeaways": ["Takeaway 1", "Takeaway 2"],
                  "importantNotes": ["Note 1"],
                  "realWorldExamples": ["Example 1"],
                  "summary": "Lesson summary..."
                }
              ]
            }
          ]
        }
      ],
      "quiz": [
        {
          "question": "Example question...",
          "type": "multiple-choice", 
          "options": ["A", "B", "C", "D"], 
          "correctAnswer": "A",
          "explanation": "Explanation for the correct answer."
        },
        {
          "question": "True or false question...",
          "type": "true-false", 
          "options": ["True", "False"], 
          "correctAnswer": "True",
          "explanation": "Explanation..."
        },
        {
          "question": "Short answer question...",
          "type": "short-answer", 
          "correctAnswer": "Exact concise answer",
          "explanation": "Explanation..."
        }
      ]
    }
  ]
}

Study Material:
${truncatedText}
`;

    const completion = await openai.chat.completions.create({
      model: "z-ai/glm-5.2",
      messages: [{"role":"user","content":prompt}],
      temperature: 0.7,
      max_tokens: 16384,
      stream: false
    });
    
    const responseText = completion.choices[0].message.content;

    let courseData;
    try {
      let cleanedText = responseText.trim();
      if (cleanedText.startsWith('\`\`\`json')) {
        cleanedText = cleanedText.substring(7);
      } else if (cleanedText.startsWith('\`\`\`')) {
        cleanedText = cleanedText.substring(3);
      }
      if (cleanedText.endsWith('\`\`\`')) {
        cleanedText = cleanedText.substring(0, cleanedText.length - 3);
      }
      courseData = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", responseText);
      return res.status(500).json({ error: 'Failed to generate valid course format.' });
    }

    const newCourse = new Course({
      sessionId,
      ...courseData
    });

    await newCourse.save();

    res.status(201).json({ success: true, courseId: newCourse._id, course: newCourse });
  } catch (error) {
    console.error('Error generating course:', error);
    res.status(500).json({ error: error.message || 'Something went wrong' });
  }
});

export default router;
