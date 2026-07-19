import express from 'express';
import Course from '../models/Course.js';

const router = express.Router();

// GET all courses
router.get('/', async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json({ success: true, courses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET a specific course
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE a specific course
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findByIdAndDelete(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json({ success: true, message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// PATCH update lesson completion status
router.patch('/:id/lesson/:lessonId', async (req, res) => {
  try {
    const { id, lessonId } = req.params;
    const { completed } = req.body;

    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    let lessonFound = false;
    // Iterate through chapters, topics, subtopics to find the lesson
    for (const chapter of course.chapters) {
      for (const topic of chapter.topics) {
        for (const subtopic of topic.subtopics) {
          const lesson = subtopic.lessons.id(lessonId);
          if (lesson) {
            lesson.completed = completed;
            lessonFound = true;
            break;
          }
        }
        if (lessonFound) break;
      }
      if (lessonFound) break;
    }

    if (!lessonFound) return res.status(404).json({ error: 'Lesson not found' });

    await course.save();
    res.json({ success: true, course });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
