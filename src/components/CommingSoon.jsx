import React from 'react';

const CommingSoon = () => {
  return (
    <div className="py-10 0 flex items-center justify-center">
      <div className="max-w-md w-full text-center">
        {/* Coming Soon Badge */}
        <motion.div
          className="inline-block mb-6"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ 
            opacity: 1, 
            scale: 1,
            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
          }}
          transition={{ 
            duration: 0.6,
            repeat: Infinity,
            repeatDelay: 2,
            backgroundPosition: { duration: 3, repeat: Infinity }
          }}
          style={{
            background: 'linear-gradient(90deg, #8b5cf6, #6366f1, #8b5cf6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundImage: 'linear-gradient(90deg, #8b5cf6, #6366f1, #8b5cf6)',
            backgroundSize: '200% 100%',
          }}
        >
          <span className="text-2xl md:text-3xl font-bold tracking-wide">
            Coming Soon
          </span>
        </motion.div>

        {/* Animated Construction Icon */}
        <div className="relative mb-8 flex justify-center">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-28 h-28 rounded-full bg-gradient-to-r from-purple-500/20 to-indigo-600/20 animate-pulse"></div>
          </div>
          <div className="relative z-10 w-24 h-24 mx-auto flex items-center justify-center">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-20 w-20 text-indigo-600 animate-bounce"
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
              style={{ animationDuration: '2s' }}
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={1.5}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" 
              />
            </svg>
          </div>
        </div>

        {/* Main Heading */}
        <motion.div 
          className="text-3xl md:text-4xl font-bold text-gray-800 mb-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          We're Building Something Awesome!
        </motion.div>

        {/* Subtitle */}
        <motion.div 
          className="text-gray-600 mb-8 px-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          This page is currently under construction. Please check back soon!
        </motion.div>

        {/* Progress Bar with Label */}
        <motion.div 
          className="mb-10"
          initial={{ opacity: 0, width: 0 }}
          animate={{ opacity: 1, width: '100%' }}
          transition={{ delay: 0.4, duration: 0.8 }}
        >
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progress</span>
            <span>65%</span>
          </div>
          <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
              style={{ width: '65%' }}
            ></div>
          </div>
        </motion.div>

        {/* Animated Tools */}
        <motion.div 
          className="flex justify-center space-x-5 mb-12"
          initial="hidden"
          animate="visible"
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              custom={i}
              variants={{
                hidden: { opacity: 0, y: 20, rotate: -10 },
                visible: (i) => ({
                  opacity: 1,
                  y: 0,
                  rotate: 0,
                  transition: {
                    delay: 0.5 + i * 0.15,
                    duration: 0.6,
                    ease: "easeOut"
                  }
                })
              }}
              whileHover={{ y: -8, scale: 1.1 }}
              className="w-14 h-14 rounded-xl bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center border border-indigo-100"
            >
              {i === 0 && (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                </svg>
              )}
              {i === 1 && (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              )}
              {i === 2 && (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

// Add motion to React.createElement if not using framer-motion globally
const motion = {
  div: ({ initial, animate, transition, variants, custom, whileHover, children, className, ...props }) => (
    <div className={className} {...props}>{children}</div>
  )
};

export default CommingSoon;