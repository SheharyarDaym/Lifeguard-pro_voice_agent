import React from 'react';
import { Clock, MessageSquare, BookOpen } from 'lucide-react';

const Features: React.FC = () => {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-base text-brand-600 font-semibold tracking-wide uppercase">AI-Powered Support</h2>
          <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Modernize Your Training Center
          </p>
          <p className="mt-4 max-w-2xl text-xl text-gray-500 mx-auto">
            Handle course inquiries, student bookings, and general support questions automatically with our intelligent voice assistant.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-brand-100 text-brand-600 mb-6">
              <Clock className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">24/7 Booking</h3>
            <p className="text-gray-500">
              Students can book CPR and First Aid classes anytime. The AI handles scheduling, collecting details, and confirming spots instantly.
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-brand-100 text-brand-600 mb-6">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Instant Answers</h3>
            <p className="text-gray-500">
              Powered by your Knowledge Base, the agent answers questions about pricing, course duration, and certification validity accurately.
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="flex items-center justify-center h-16 w-16 rounded-full bg-brand-100 text-brand-600 mb-6">
              <MessageSquare className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Message Routing</h3>
            <p className="text-gray-500">
              If a question is unique, the AI gathers the student's details and sends a formatted message directly to your support team via webhook.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;