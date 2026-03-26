import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { doc, updateDoc, collection, getDocs, addDoc, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Organization } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronRight, Briefcase, User, Award, Building2, Plus } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export function Onboarding() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    bio: '',
    role: '',
    orgId: '',
    newOrgName: '',
    skills: [] as string[],
  });

  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'organizations'));
        setOrganizations(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Organization)));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'organizations', auth);
      }
    };
    fetchOrgs();
  }, []);

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleComplete = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let finalOrgId = formData.orgId;

      // Create new organization if requested
      if (formData.newOrgName) {
        const orgRef = await addDoc(collection(db, 'organizations'), {
          name: formData.newOrgName,
          adminUid: user.uid,
          createdAt: new Date().toISOString(),
        });
        finalOrgId = orgRef.id;
      }

      await updateDoc(doc(db, 'users', user.uid), {
        displayName: formData.displayName,
        bio: formData.bio,
        role: formData.role,
        orgId: finalOrgId,
        skills: formData.skills.map(s => ({ name: s, verified: false })),
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      });

      navigate('/dashboard');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`, auth);
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (newSkill && !formData.skills.includes(newSkill)) {
      setFormData({ ...formData, skills: [...formData.skills, newSkill] });
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({ ...formData, skills: formData.skills.filter(s => s !== skill) });
  };

  const steps = [
    { id: 1, title: 'Basic Profile', icon: User },
    { id: 2, title: 'Skills & Expertise', icon: Award },
    { id: 3, title: 'Organization', icon: Building2 },
    { id: 4, title: 'Final Steps', icon: Check },
  ];

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      {/* Progress Bar */}
      <div className="flex justify-between mb-12 relative">
        <div className="absolute top-1/2 left-0 w-full h-px bg-[#141414]/10 -translate-y-1/2 z-0" />
        {steps.map((s) => (
          <div key={s.id} className="relative z-10 flex flex-col items-center gap-2">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
              step >= s.id ? 'bg-[#141414] border-[#141414] text-[#E4E3E0]' : 'bg-[#E4E3E0] border-[#141414]/10 text-[#141414]/40'
            }`}>
              {step > s.id ? <Check size={18} /> : <s.icon size={18} />}
            </div>
            <span className={`text-[10px] font-mono uppercase tracking-widest ${step >= s.id ? 'opacity-100' : 'opacity-40'}`}>
              {s.title}
            </span>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="bg-white border border-[#141414]/10 p-8 md:p-12 space-y-8 shadow-sm"
        >
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-3xl font-serif italic">Tell us about yourself</h2>
                <p className="text-sm opacity-40">Your digital identity starts with the basics.</p>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Display Name</label>
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                    placeholder="Full Name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Bio</label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm min-h-[100px]"
                    placeholder="What do you do?"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-3xl font-serif italic">What are your skills?</h2>
                <p className="text-sm opacity-40">Add skills that your organization can verify.</p>
              </div>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                    className="flex-1 p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                    placeholder="e.g. React, Project Management"
                  />
                  <button onClick={addSkill} className="px-6 bg-[#141414] text-[#E4E3E0] hover:bg-[#141414]/90 transition-colors">
                    <Plus size={18} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.skills.map((skill) => (
                    <span key={skill} className="px-3 py-1 bg-[#141414]/5 text-[10px] font-mono uppercase tracking-widest border border-[#141414]/10 flex items-center gap-2">
                      {skill}
                      <button onClick={() => removeSkill(skill)} className="hover:text-red-600">×</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-3xl font-serif italic">Join an Organization</h2>
                <p className="text-sm opacity-40">Connect with your team or start a new hub.</p>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Select Organization</label>
                  <select
                    value={formData.orgId}
                    onChange={(e) => setFormData({ ...formData, orgId: e.target.value, newOrgName: '' })}
                    className="w-full p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                  >
                    <option value="">Select an organization...</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                </div>
                <div className="relative py-4">
                  <div className="absolute top-1/2 left-0 w-full h-px bg-[#141414]/10 -translate-y-1/2" />
                  <span className="relative z-10 bg-white px-4 text-[10px] font-mono uppercase tracking-widest opacity-40 left-1/2 -translate-x-1/2">Or</span>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Create New Organization</label>
                  <input
                    type="text"
                    value={formData.newOrgName}
                    onChange={(e) => setFormData({ ...formData, newOrgName: e.target.value, orgId: '' })}
                    className="w-full p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                    placeholder="Organization Name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Your Role</label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full p-3 bg-[#E4E3E0]/30 border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                    placeholder="e.g. Lead Developer, Marketing Manager"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <h2 className="text-3xl font-serif italic">
                  {formData.newOrgName ? 'You are the Admin' : 'Welcome to the Team'}
                </h2>
                <p className="text-sm opacity-40">
                  {formData.newOrgName 
                    ? 'As the creator of this organization, you can verify skills and manage projects.' 
                    : 'Your skills and contributions will need to be verified by an organization admin.'}
                </p>
              </div>
              <div className="p-8 bg-[#141414]/5 border border-dashed border-[#141414]/20 rounded-sm">
                <p className="text-xs font-mono uppercase tracking-widest opacity-60">
                  {formData.newOrgName 
                    ? 'Tip: Go to your dashboard to see pending verification requests from your team.' 
                    : 'Tip: Add your first contribution on the dashboard to start building your footprint.'}
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-8 border-t border-[#141414]/10">
            {step > 1 ? (
              <button onClick={handleBack} className="px-6 py-3 border border-[#141414] text-sm font-medium hover:bg-[#141414]/5 transition-colors">
                Back
              </button>
            ) : <div />}
            
            {step < 4 ? (
              <button 
                onClick={handleNext} 
                disabled={step === 3 && (!formData.orgId && !formData.newOrgName)}
                className="flex items-center gap-2 px-8 py-3 bg-[#141414] text-[#E4E3E0] text-sm font-medium hover:bg-[#141414]/90 transition-all disabled:opacity-50"
              >
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-[#141414] text-[#E4E3E0] text-sm font-medium hover:bg-[#141414]/90 transition-all disabled:opacity-50"
              >
                {loading ? 'Setting up...' : 'Complete Setup'}
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
