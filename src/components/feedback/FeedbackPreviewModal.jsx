"use client";
import { useState, useEffect } from "react";
import { 
  X, 
  Eye, 
  FileText, 
  CheckCircle, 
  AlertCircle,
  Download,
  Share2,
  Clock,
  User
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function FeedbackPreviewModal({ isOpen, onClose, questions = [], feedbackName = "" }) {
  const [responses, setResponses] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize responses when questions change
  useEffect(() => {
    const initialResponses = {};
    questions.forEach((question, index) => {
      const key = question.id || `question_${index}`;
      initialResponses[key] = question.type === 'multiple_choice' ? [] : '';
    });
    setResponses(initialResponses);
  }, [questions]);

  // Handle response changes
  const handleResponseChange = (questionId, value) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  // Render different question types
  const renderQuestionInput = (question, index) => {
    const questionId = question.id || `question_${index}`;
    const response = responses[questionId] || '';

    switch (question.type) {
      case 'text':
        return (
          <textarea
            className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 focus:border-blue-300 outline-none focus:ring-0"
            rows={4}
            placeholder={question.placeholder || "Enter your response..."}
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );

      case 'short_text':
        return (
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 focus:border-blue-300 outline-none focus:ring-0"
            placeholder={question.placeholder || "Enter your response..."}
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 focus:border-blue-300 outline-none focus:ring-0"
            placeholder={question.placeholder || "Enter a number..."}
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );

      case 'multiple_choice':
        return (
          <div className="space-y-3">
            {question.options?.map((option, optionIndex) => (
              <label key={optionIndex} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type={question.multipleSelection ? "checkbox" : "radio"}
                  name={questionId}
                  value={option}
                  checked={
                    question.multipleSelection 
                      ? Array.isArray(response) && response.includes(option)
                      : response === option
                  }
                  onChange={(e) => {
                    if (question.multipleSelection) {
                      const currentResponses = Array.isArray(response) ? response : [];
                      if (e.target.checked) {
                        handleResponseChange(questionId, [...currentResponses, option]);
                      } else {
                        handleResponseChange(questionId, currentResponses.filter(r => r !== option));
                      }
                    } else {
                      handleResponseChange(questionId, option);
                    }
                  }}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-gray-700 group-hover:text-gray-900 transition-colors">
                  {option}
                </span>
              </label>
            ))}
          </div>
        );

      case 'rating':
        return (
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                onClick={() => handleResponseChange(questionId, rating)}
                className={`w-10 h-10 rounded-full border-2 transition-all cursor-pointer ${
                  response >= rating
                    ? 'bg-yellow-400 border-yellow-400 text-white'
                    : 'border-gray-300 hover:border-yellow-300'
                }`}
              >
                ⭐
              </button>
            ))}
            {response && (
              <span className="ml-2 text-sm text-gray-600">
                {response}/5 stars
              </span>
            )}
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );

      case 'email':
        return (
          <input
            type="email"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder={question.placeholder || "Enter email address..."}
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );

      default:
        return (
          <textarea
            className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 focus:border-blue-300 outline-none focus:ring-0"
            rows={3}
            placeholder="Enter your response..."
            value={response}
            onChange={(e) => handleResponseChange(questionId, e.target.value)}
          />
        );
    }
  };

  // Mock submit handler
  const handleSubmit = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSubmitting(false);
    alert('Feedback submitted successfully! (This is a preview)');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Eye className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Feedback Preview</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Preview how your feedback will look to respondents
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 bg-white px-3 py-2 rounded-lg">
                <FileText className="w-4 h-4" />
                {questions.length} Questions
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 cursor-pointer hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto max-h-[calc(90vh-200px)]">
            {questions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="p-4 bg-gray-100 rounded-full mb-4">
                  <AlertCircle className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Questions Added
                </h3>
                <p className="text-gray-600 max-w-md">
                  Add some questions to your feedback template to see the preview here.
                </p>
              </div>
            ) : (
              <div className="p-6">
                {/* Feedback Header */}
                <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                  <div className="flex items-center gap-3 mb-4">
                    <FileText className="w-8 h-8 text-blue-600" />
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        {feedbackName || "Feedback Template Preview"}
                      </h1>
                      <p className="text-gray-600">
                        Please fill out the following questions for your feedback
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Est. {Math.max(2, Math.ceil(questions.length * 0.5))} minutes
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      {questions.length} questions
                    </div>
                  </div>
                </div>

                {/* Questions */}
                <div className="space-y-8">
                  {questions.map((question, index) => (
                    <motion.div
                      key={question.id || `question_${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-6 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors bg-white"
                    >
                      <div className="flex items-start gap-4 mb-4">
                        <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-semibold text-sm flex-shrink-0 mt-1">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">
                            {question.title || `Question ${index + 1}`}
                            {question.required && (
                              <span className="text-red-500 ml-1">*</span>
                            )}
                          </h3>
                          {question.description && (
                            <p className="text-gray-600 text-sm mb-4">
                              {question.description}
                            </p>
                          )}
                          {renderQuestionInput(question, index)}
                          {question.required && (
                            <p className="text-xs text-gray-500 mt-2">
                              * This question is required
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {questions.length > 0 && (
            <div className="border-t border-gray-200 p-6 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Preview Mode:</span> This is how your feedback will appear to users
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors cursor-pointer"
                  >
                    Close Preview
                  </button>
                  <motion.button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 cursor-pointer px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Test Submit
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}