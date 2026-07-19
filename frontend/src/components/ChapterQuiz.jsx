import { useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';

export default function ChapterQuiz({ quiz, chapterIndex }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  if (!quiz || quiz.length === 0) return null;

  const handleOptionChange = (qIndex, value) => {
    if (submitted) return;
    setAnswers({ ...answers, [qIndex]: value });
  };

  const handleSubmit = () => {
    let currentScore = 0;
    quiz.forEach((q, i) => {
      const userAnswer = answers[i] || '';
      if (userAnswer.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim()) {
        currentScore++;
      }
    });
    setScore(currentScore);
    setSubmitted(true);
  };

  return (
    <div className="mt-8 border-t-4 border-black pt-8">
      <h3 className="text-2xl font-black uppercase tracking-wider mb-6 flex items-center gap-2">
        <HelpCircle className="w-6 h-6" /> Chapter {chapterIndex + 1} Quiz
      </h3>
      
      <div className="space-y-8">
        {quiz.map((q, i) => {
          const userAnswer = answers[i] || '';
          const isCorrect = userAnswer.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim();
          
          return (
            <div key={i} className="bg-white p-6 border-2 border-black shadow-[4px_4px_0px_0px_black]">
              <p className="font-bold text-lg mb-4">{i + 1}. {q.question}</p>
              
              {q.type === 'multiple-choice' || q.type === 'true-false' ? (
                <div className="space-y-2 pl-4">
                  {q.options?.map((opt, optIdx) => (
                    <label key={optIdx} className={`flex items-center gap-3 p-3 border-2 border-black cursor-pointer transition-colors ${userAnswer === opt ? 'bg-primary-yellow font-bold' : 'hover:bg-gray-50'}`}>
                      <input 
                        type="radio" 
                        name={`question-${chapterIndex}-${i}`} 
                        value={opt}
                        checked={userAnswer === opt}
                        onChange={(e) => handleOptionChange(i, e.target.value)}
                        disabled={submitted}
                        className="w-4 h-4 accent-black"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : (
                <div className="pl-4">
                  <input 
                    type="text" 
                    placeholder="Type your answer..."
                    value={userAnswer}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                    disabled={submitted}
                    className="w-full border-2 border-black p-3 font-medium focus:outline-none focus:bg-gray-50"
                  />
                </div>
              )}

              {submitted && (
                <div className={`mt-4 p-4 border-2 border-black ${isCorrect ? 'bg-green-100' : 'bg-red-100'}`}>
                  <p className="font-bold flex items-center gap-2">
                    {isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <XCircle className="w-5 h-5 text-red-600" />}
                    {isCorrect ? 'Correct!' : 'Incorrect.'}
                  </p>
                  {!isCorrect && (
                    <p className="mt-2 text-sm font-bold">Correct Answer: {q.correctAnswer}</p>
                  )}
                  {q.explanation && (
                    <p className="mt-2 text-sm text-gray-700 italic">{q.explanation}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted ? (
        <button 
          onClick={handleSubmit}
          className="mt-8 bg-black text-white px-8 py-4 font-black uppercase tracking-widest text-lg hover:bg-primary-red hover:text-black border-4 border-black transition-colors"
        >
          Submit Quiz
        </button>
      ) : (
        <div className="mt-8 p-6 bg-primary-blue border-4 border-black shadow-[4px_4px_0px_0px_black] text-center">
          <h4 className="text-2xl font-black uppercase tracking-widest mb-2">Quiz Results</h4>
          <p className="text-4xl font-black">
            {score} / {quiz.length}
          </p>
          <p className="mt-2 font-bold uppercase tracking-wider text-sm">
            ({Math.round((score / quiz.length) * 100)}%)
          </p>
        </div>
      )}
    </div>
  );
}
