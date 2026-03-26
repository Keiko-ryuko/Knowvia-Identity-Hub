import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { ArrowRight, ShieldCheck, Zap, Users2, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';

export function Home() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  return (
    <div className="space-y-24">
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <div className="relative z-10 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block px-3 py-1 bg-[#141414] text-[#E4E3E0] text-[10px] font-mono uppercase tracking-[0.2em]"
          >
            Verified Digital Identity
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-serif italic leading-[0.9] tracking-tighter"
          >
            Building Verified <br />
            Digital Footprints.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-xl text-lg text-[#141414]/60 leading-relaxed"
          >
            Knowvia Identity Hub enables organizations to create trusted digital presence and build verified profiles for their people based on real work and achievements.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap gap-4"
          >
            {user ? (
              <Link
                to="/dashboard"
                className="group flex items-center gap-2 px-8 py-4 bg-[#141414] text-[#E4E3E0] font-medium rounded-sm hover:gap-4 transition-all"
              >
                Go to Dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <button
                onClick={signIn}
                className="group flex items-center gap-2 px-8 py-4 bg-[#141414] text-[#E4E3E0] font-medium rounded-sm hover:gap-4 transition-all"
              >
                Start Building Your Profile <ArrowRight size={18} />
              </button>
            )}
          </motion.div>
        </div>

        {/* Decorative Grid */}
        <div className="absolute top-0 right-0 w-1/2 h-full -z-10 opacity-10 pointer-events-none">
          <div className="w-full h-full border-l border-b border-[#141414] grid grid-cols-4 grid-rows-4">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="border-r border-t border-[#141414]" />
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#141414]/10 border border-[#141414]/10">
        {[
          {
            title: "Organization Hub",
            desc: "Centralized management for company identity, departments, and projects.",
            icon: Users2
          },
          {
            title: "Verified Profiles",
            desc: "Dynamic digital identities backed by real-time contribution tracking.",
            icon: ShieldCheck
          },
          {
            title: "Proof of Work",
            desc: "Eliminate fake CVs with verifiable logs of tasks and achievements.",
            icon: Zap
          },
          {
            title: "Insights & Growth",
            desc: "Data-driven decision making with deep engagement and skill analytics.",
            icon: BarChart3
          }
        ].map((feature, i) => (
          <div key={i} className="bg-[#E4E3E0] p-8 space-y-4 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors group">
            <feature.icon size={24} className="opacity-40 group-hover:opacity-100 transition-opacity" />
            <h3 className="font-serif italic text-xl">{feature.title}</h3>
            <p className="text-sm opacity-60 leading-relaxed">{feature.desc}</p>
          </div>
        ))}
      </section>

      {/* Stats Section */}
      <section className="py-20 border-y border-[#141414]/10">
        <div className="grid md:grid-cols-3 gap-12">
          {[
            { label: "Verified Organizations", value: "500+" },
            { label: "Active Digital Profiles", value: "25k+" },
            { label: "Verified Contributions", value: "1.2M" }
          ].map((stat, i) => (
            <div key={i} className="space-y-2">
              <div className="text-5xl font-serif italic tracking-tighter">{stat.value}</div>
              <div className="text-xs font-mono uppercase tracking-widest opacity-40">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
