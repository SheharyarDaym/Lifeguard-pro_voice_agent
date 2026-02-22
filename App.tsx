import React from 'react';
import Header from './components/Header';
import AgentCard from './components/AgentCard';
import Features from './components/Features';
import { AGENTS } from './constants';
import { LifeBuoy } from 'lucide-react';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-gray-900">
      <Header />
      
      {/* Hero Section */}
      <main className="flex-grow">
        <div className="relative bg-white overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="relative z-10 pb-8 bg-white sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32 pt-20 px-4 sm:px-6 lg:px-8">
              <main className="mt-10 mx-auto max-w-7xl sm:mt-12 md:mt-16 lg:mt-20 xl:mt-28">
                <div className="sm:text-center lg:text-left">
                  <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                    <span className="block xl:inline">AI Support for</span>{' '}
                    <span className="block text-brand-600 xl:inline">Lifeguard Training</span>
                  </h1>
                  <p className="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                    Automate your front desk with a voice agent that knows your course catalog, handles bookings, and answers student questions 24/7.
                  </p>
                  <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start">
                    <div className="rounded-md shadow">
                      <a href="#demos" className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-brand-600 hover:bg-brand-700 md:py-4 md:text-lg md:px-10">
                        Try the Demo
                      </a>
                    </div>
                  </div>
                </div>
              </main>
            </div>
          </div>
          <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2 bg-brand-50 flex items-center justify-center">
             <div className="relative w-full h-64 sm:h-72 md:h-96 lg:h-full opacity-10 lg:opacity-100 flex items-center justify-center">
                 {/* Decorative element */}
                 <div className="grid grid-cols-3 gap-4 p-8">
                    {[...Array(9)].map((_, i) => (
                        <div key={i} className={`w-12 h-12 rounded-full ${i % 2 === 0 ? 'bg-brand-200' : 'bg-brand-300'} animate-pulse`} style={{animationDelay: `${i * 0.1}s`}}></div>
                    ))}
                 </div>
                 <LifeBuoy className="absolute text-brand-500 w-32 h-32 opacity-20" />
             </div>
          </div>
        </div>

        {/* Demo Section */}
        <div id="demos" className="py-24 bg-slate-50">
           <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                 <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Meet Your Front Desk Assistant</h2>
                 <p className="mt-4 text-xl text-gray-500">Ask about CPR, First Aid, or try booking a class to see it in action.</p>
              </div>
              
              <div className="flex flex-wrap justify-center gap-12 max-w-xl mx-auto">
                 {AGENTS.map(agent => (
                    <div key={agent.id} className="w-full">
                        <AgentCard agent={agent} />
                    </div>
                 ))}
              </div>
           </div>
        </div>

        <Features />
      </main>

      <footer className="bg-white border-t border-gray-200">
         <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
            <p className="text-center text-base text-gray-400">
               &copy; 2024 Lifeguard-Pro. All rights reserved.
            </p>
         </div>
      </footer>
    </div>
  );
};

export default App;