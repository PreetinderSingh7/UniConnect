const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { protect } = require('../middleware/auth');

router.use(protect);

const getGenAI = () => new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}


router.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const systemContext = `You are an AI academic assistant for university students. You help with:
    1. Academic guidance and study tips
    2. Resume analysis and improvement
    3. Job description summarization
    4. Placement preparation
    5. Career counseling
    Be concise, helpful, and encouraging. Student name: ${req.user.name}, Year: ${req.user.year || 'N/A'}, Dept: ${req.user.department || 'N/A'}.`;

    const chat = model.startChat({
      history: [
        { role: 'user', parts: [{ text: systemContext }] },
        { role: 'model', parts: [{ text: 'Understood! I\'m ready to assist with academic and placement guidance.' }] },
        ...history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
      ],
    });
    const result = await chat.sendMessage(message);
    res.json({ reply: result.response.text() });
  } catch (error) {
    res.status(500).json({ message: 'AI error: ' + error.message });
  }
});

router.post('/resume', async (req, res) => {
  try {
    const { resumeText } = req.body;
    if (!resumeText) return res.status(400).json({ message: 'Resume text required' });
    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const prompt = `Analyze this resume for a university student and provide detailed feedback:

${resumeText}

Please provide:
1. **Overall Score** (out of 10)
2. **Strengths** - What's good about this resume
3. **Weaknesses** - Areas that need improvement
4. **Missing Keywords** - Important keywords for tech/general roles
5. **Formatting Tips** - How to improve the layout
6. **Action Items** - Top 5 things to improve immediately

Format your response clearly with sections.`;
    const result = await model.generateContent(prompt);
    res.json({ analysis: result.response.text() });
  } catch (error) {
    res.status(500).json({ message: 'AI error: ' + error.message });
  }
});

router.post('/jobdesc', async (req, res) => {
  try {
    const { jobDescription } = req.body;
    if (!jobDescription) return res.status(400).json({ message: 'Job description required' });
    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const prompt = `Analyze this job description and provide a structured summary for a university student:

${jobDescription}

Please provide:
1. **Role Summary** - What this role is about (2-3 sentences)
2. **Required Skills** - Technical and soft skills needed
3. **Nice-to-Have Skills** - Bonus qualifications
4. **Preparation Topics** - What to study/prepare for interviews
5. **Difficulty Level** - Entry/Mid/Senior and why
6. **Interview Tips** - 3 specific tips for this role

Format clearly with sections.`;
    const result = await model.generateContent(prompt);
    res.json({ summary: result.response.text() });
  } catch (error) {
    res.status(500).json({ message: 'AI error: ' + error.message });
  }
});

module.exports = router;