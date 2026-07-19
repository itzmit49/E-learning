import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, BookOpen, Clock, Target, AlertCircle, CheckCircle2, MessageCircle, X, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ChapterQuiz from '../components/ChapterQuiz';

export default function ViewCourse() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedChapter, setExpandedChapter] = useState(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'model', text: "Hi! I'm your AI Learning Companion. Ask me to explain concepts, summarize chapters, or generate quizzes based on this course!" }]);
  const [inputMsg, setInputMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const newMessages = [...messages, { role: 'user', text: inputMsg }];
    setMessages(newMessages);
    setInputMsg('');
    setChatLoading(true);

    try {
      const res = await fetch('https://e-learning-2-90zq.onrender.com/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: id, message: inputMsg, history: messages.slice(1) }) // slice(1) to avoid sending initial generic greeting
      });
      const data = await res.json();
      if (res.ok) {
        setMessages([...newMessages, { role: 'model', text: data.reply }]);
      } else {
        setMessages([...newMessages, { role: 'model', text: data.error || 'Sorry, I encountered an error.' }]);
      }
    } catch (err) {
      setMessages([...newMessages, { role: 'model', text: 'Failed to connect to the server.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const res = await fetch(`https://e-learning-2-90zq.onrender.com/api/courses/${id}`);
        if (!res.ok) throw new Error('Failed to fetch course');
        const data = await res.json();
        setCourse(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [id]);

  const toggleLesson = async (lessonId, currentStatus) => {
    try {
      const res = await fetch(`https://e-learning-2-90zq.onrender.com/api/courses/${id}/lesson/${lessonId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !currentStatus })
      });
      if (res.ok) {
        const data = await res.json();
        setCourse(data.course);
      }
    } catch (err) {
      console.error('Failed to update lesson:', err);
    }
  };

  const getProgress = () => {
    if (!course) return { total: 0, completed: 0, percentage: 0 };
    let total = 0;
    let completed = 0;
    course.chapters?.forEach(c => c.topics?.forEach(t => t.subtopics?.forEach(s => s.lessons?.forEach(l => {
      total++;
      if (l.completed) completed++;
    }))));
    return { total, completed, percentage: total === 0 ? 0 : Math.round((completed / total) * 100) };
  };

  const getChapterProgress = (chapter) => {
    let total = 0;
    let completed = 0;
    chapter.topics?.forEach(t => t.subtopics?.forEach(s => s.lessons?.forEach(l => {
      total++;
      if (l.completed) completed++;
    })));
    return { total, completed };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 animate-spin text-black stroke-[3]" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen p-8 text-center bg-background">
        <h2 className="text-2xl font-bold text-red-600 mb-4">{error || 'Course not found'}</h2>
        <Link to="/" className="text-black underline font-bold">Return to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12 font-sans">
      <div className="max-w-4xl mx-auto">
        <Link to="/" className="inline-flex items-center text-sm font-bold uppercase tracking-widest text-black hover:text-primary-red mb-8 transition-colors">
          <ArrowLeft className="w-5 h-5 mr-2 stroke-[3]" />
          Back to Dashboard
        </Link>

        {/* Course Header */}
        <div className="bg-white border-4 border-black p-8 shadow-[8px_8px_0px_0px_black] mb-10 relative">
          <div className="absolute top-0 right-0 w-16 h-16 border-l-4 border-b-4 border-black bg-primary-yellow" />
          <h1 className="text-4xl font-black uppercase tracking-tighter mb-4">{course.title}</h1>
          <p className="text-lg font-medium border-b-4 border-black pb-6 mb-6">{course.description}</p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm font-bold uppercase tracking-wider">
            <div className="flex items-center gap-2"><Clock className="w-5 h-5" /> {course.estimatedLearningTime}</div>
            <div className="flex items-center gap-2"><Target className="w-5 h-5" /> {course.difficultyLevel}</div>
          </div>
          
          <div className="mt-6 flex flex-wrap gap-2">
            {course.learningObjectives?.map((obj, i) => (
              <span key={i} className="bg-primary-blue/20 border-2 border-black px-3 py-1 text-sm font-bold">{obj}</span>
            ))}
          </div>
          
          <div className="mt-8">
            <div className="flex justify-between items-end mb-2">
              <span className="font-bold uppercase tracking-wider text-sm">Course Progress</span>
              <span className="font-black text-2xl">{getProgress().percentage}%</span>
            </div>
            <div className="h-4 w-full bg-gray-200 border-2 border-black rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-green transition-all duration-500 ease-out" 
                style={{ width: `${getProgress().percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Course Content */}
        <div className="space-y-6">
          <h2 className="text-3xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
            <BookOpen className="w-8 h-8" /> Syllabus
          </h2>
          
          {course.chapters?.map((chapter, chapterIndex) => (
            <div key={chapterIndex} className="bg-white border-4 border-black shadow-[4px_4px_0px_0px_black]">
              <button 
                className="w-full p-6 text-left font-black text-xl uppercase tracking-wider hover:bg-gray-50 flex justify-between items-center"
                onClick={() => setExpandedChapter(expandedChapter === chapterIndex ? null : chapterIndex)}
              >
                <div className="flex items-center gap-4">
                  <span>{chapter.title}</span>
                  <span className="text-sm font-bold bg-black text-white px-2 py-1 rounded-full">
                    {getChapterProgress(chapter).completed}/{getChapterProgress(chapter).total}
                  </span>
                </div>
                <span>{expandedChapter === chapterIndex ? '-' : '+'}</span>
              </button>
              
              <AnimatePresence>
                {expandedChapter === chapterIndex && (
                  <motion.div 
                    initial={{ height: 0 }} 
                    animate={{ height: 'auto' }} 
                    exit={{ height: 0 }}
                    className="overflow-hidden border-t-4 border-black bg-gray-50"
                  >
                    <div className="p-6 space-y-8">
                      {chapter.topics?.map((topic, topicIndex) => (
                        <div key={topicIndex} className="space-y-4">
                          <h3 className="text-lg font-bold border-l-4 border-primary-red pl-4">{topic.title}</h3>
                          
                          <div className="pl-6 space-y-6">
                            {topic.subtopics?.map((sub, subIndex) => (
                              <div key={subIndex}>
                                <h4 className="font-semibold text-gray-700 mb-3">{sub.title}</h4>
                                
                                <div className="space-y-4 pl-4 border-l-2 border-gray-300">
                                    {sub.lessons?.map((lesson, lessonIndex) => (
                                      <div key={lessonIndex} className={`bg-white border-2 border-black p-5 shadow-[2px_2px_0px_0px_black] transition-colors ${lesson.completed ? 'bg-green-50' : ''}`}>
                                        <div className="flex justify-between items-start mb-2">
                                          <h5 className="font-bold text-lg">{lesson.title}</h5>
                                          <button 
                                            onClick={() => toggleLesson(lesson._id, lesson.completed)}
                                            className={`flex items-center gap-2 px-3 py-1 border-2 border-black font-bold text-sm shadow-[2px_2px_0px_0px_black] active:translate-y-1 active:shadow-none transition-all ${lesson.completed ? 'bg-primary-green text-white' : 'bg-white text-black hover:bg-gray-100'}`}
                                          >
                                            {lesson.completed ? <><CheckCircle2 className="w-4 h-4" /> Completed</> : 'Mark Complete'}
                                          </button>
                                        </div>
                                        <p className="mb-4">{lesson.explanations}</p>
                                      
                                      <div className="grid md:grid-cols-2 gap-4 mt-4">
                                        {lesson.keyTakeaways?.length > 0 && (
                                          <div className="bg-primary-yellow/10 p-3 border border-black">
                                            <h6 className="font-bold flex items-center gap-2 mb-2"><CheckCircle2 className="w-4 h-4 text-green-600"/> Key Takeaways</h6>
                                            <ul className="list-disc pl-5 text-sm space-y-1">
                                              {lesson.keyTakeaways.map((k, i) => <li key={i}>{k}</li>)}
                                            </ul>
                                          </div>
                                        )}
                                        {lesson.importantNotes?.length > 0 && (
                                          <div className="bg-primary-red/10 p-3 border border-black">
                                            <h6 className="font-bold flex items-center gap-2 mb-2"><AlertCircle className="w-4 h-4 text-red-600"/> Important Notes</h6>
                                            <ul className="list-disc pl-5 text-sm space-y-1">
                                              {lesson.importantNotes.map((n, i) => <li key={i}>{n}</li>)}
                                            </ul>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                      
                      <ChapterQuiz quiz={chapter.quiz} chapterIndex={chapterIndex} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* AI Chatbot Widget */}
      <div className="fixed bottom-6 right-6 z-50">
        <AnimatePresence>
          {chatOpen && (
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              className="absolute bottom-20 right-0 w-80 md:w-96 bg-white border-4 border-black shadow-[8px_8px_0px_0px_black] flex flex-col h-[500px]"
            >
              <div className="bg-black text-white p-4 flex justify-between items-center">
                <h3 className="font-black uppercase tracking-wider flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" /> AI Companion
                </h3>
                <button onClick={() => setChatOpen(false)} className="hover:text-primary-red transition-colors">
                  <X className="w-6 h-6 stroke-[3]" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-3 border-2 border-black font-medium text-sm shadow-[2px_2px_0px_0px_black] ${msg.role === 'user' ? 'bg-primary-yellow' : 'bg-white'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white p-3 border-2 border-black shadow-[2px_2px_0px_0px_black]">
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              
              <form onSubmit={handleSendMessage} className="p-3 border-t-4 border-black bg-white flex gap-2">
                <input 
                  type="text" 
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 border-2 border-black p-2 font-medium focus:outline-none focus:bg-gray-100"
                />
                <button 
                  type="submit" 
                  disabled={chatLoading}
                  className="bg-black text-white p-2 border-2 border-black hover:bg-primary-red hover:text-black transition-colors disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        
        <button 
          onClick={() => setChatOpen(!chatOpen)}
          className={`w-16 h-16 rounded-full border-4 border-black flex items-center justify-center shadow-[4px_4px_0px_0px_black] transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_black] active:translate-y-0 active:shadow-none ${chatOpen ? 'bg-primary-red text-white' : 'bg-primary-blue text-black'}`}
        >
          {chatOpen ? <X className="w-8 h-8 stroke-[3]" /> : <MessageCircle className="w-8 h-8 stroke-[3]" />}
        </button>
      </div>
    </div>
  );
}
