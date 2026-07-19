import express from 'express';
import OpenAI from 'openai';
import Course from '../models/Course.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { courseId, message, history } = req.body;

    if (!courseId) return res.status(400).json({ error: 'Course ID is required' });
    if (!message) return res.status(400).json({ error: 'Message is required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const openai = new OpenAI({
      apiKey: process.env.NVIDIA_API_KEY,
      baseURL: 'https://integrate.api.nvidia.com/v1',
    });

    const systemPrompt = `You are an AI Learning Companion for a course titled "${course.title}". 
Your goal is to help the user learn and understand the material.
Course Description: ${course.description}
Difficulty Level: ${course.difficultyLevel}

The full course content is provided below as JSON context:
${JSON.stringify(course.chapters)}

Requirements:
- Answer the user's questions based ONLY on the course content.
- Be encouraging, concise, and helpful.
- Explain difficult concepts clearly.
- If the user asks for a summary of a chapter, provide a concise summary.
- If the user asks for a quiz, generate a short 3-question multiple choice quiz on the topic.
- Suggest next lessons or topics to study if appropriate.
- Do NOT provide markdown blocks of JSON, just natural markdown text response.
`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(history || []).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text
      })),
      { role: 'user', content: message }
    ];

    const completion = await openai.chat.completions.create({
      model: "z-ai/glm-5.2",
      messages: messages,
      temperature: 0.7,
      max_tokens: 16384,
      stream: false
    });

    const responseText = completion.choices[0].message.content;

    res.json({ success: true, reply: responseText });
  } catch (error) {
    console.error('Error in AI Chat:', error);
    res.status(500).json({ error: error.message || 'Something went wrong' });
  }
});

export default router;
