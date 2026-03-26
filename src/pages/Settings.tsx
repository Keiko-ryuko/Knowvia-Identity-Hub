import React, { useState } from 'react';
import { useAuth } from '../App';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Github, Shield, Eye, EyeOff, Save, Plus, X, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { sendNotification } from '../lib/notifications';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export function Settings() {
  const { profile, user } = useAuth();
  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    bio: profile?.bio || '',
    githubUsername: profile?.githubUsername || '',
    isPublic: profile?.isPublic ?? true,
    skills: profile?.skills || [],
  });
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    if (formData.skills.some(s => (typeof s === 'string' ? s : s.name).toLowerCase() === newSkill.trim().toLowerCase())) return;
    
    setFormData({
      ...formData,
      skills: [...formData.skills, { name: newSkill.trim(), verified: false }]
    });
    setNewSkill('');
  };

  const handleRemoveSkill = (index: number) => {
    const newSkills = [...formData.skills];
    newSkills.splice(index, 1);
    setFormData({ ...formData, skills: newSkills });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...formData,
        updatedAt: new Date().toISOString(),
      });

      // Check for new unverified skills and notify admin
      const newSkills = formData.skills.filter((s: any) => 
        !s.verified && !profile?.skills?.some((ps: any) => ps.name === s.name)
      );

      if (newSkills.length > 0 && profile?.orgId) {
        const orgSnap = await getDoc(doc(db, 'organizations', profile.orgId));
        if (orgSnap.exists()) {
          const adminUid = orgSnap.data().adminUid;
          for (const skill of newSkills) {
            await sendNotification(
              adminUid,
              'Skill Verification Request',
              `${profile.displayName} added a new skill: ${skill.name}. Please verify it.`,
              'skill_request'
            );
          }
        }
      }

      alert('Settings saved successfully');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`, auth);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-12">
      <header className="space-y-2">
        <h2 className="text-4xl font-serif italic">Settings</h2>
        <p className="text-sm text-[#141414]/40 uppercase tracking-widest font-mono">Manage your digital identity & privacy</p>
      </header>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Profile Info */}
        <section className="space-y-6">
          <h3 className="text-xl font-serif italic border-b border-[#141414]/10 pb-2">Profile Information</h3>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Display Name</label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm min-h-[100px]"
                placeholder="Tell the world about yourself..."
              />
            </div>
            
            <div className="space-y-4 pt-4">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Skills & Expertise</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                  placeholder="Add a skill (e.g. React, UI Design)"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 bg-[#141414] text-[#E4E3E0] hover:bg-[#141414]/90 transition-colors"
                >
                  <Plus size={18} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.skills.map((skill, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#141414]/10 text-[10px] font-mono uppercase tracking-widest">
                    {typeof skill === 'string' ? skill : (
                      <>
                        {skill.name}
                        {skill.verified && <Award size={10} className="text-green-600" />}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(i)}
                      className="hover:text-red-600 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Integrations */}
        <section className="space-y-6">
          <h3 className="text-xl font-serif italic border-b border-[#141414]/10 pb-2">Integrations</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-white border border-[#141414]/5">
              <Github size={20} className="opacity-40" />
              <div className="flex-1">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-40 block mb-1">GitHub Username</label>
                <input
                  type="text"
                  value={formData.githubUsername}
                  onChange={(e) => setFormData({ ...formData, githubUsername: e.target.value })}
                  className="w-full bg-transparent border-b border-[#141414]/10 focus:border-[#141414] outline-none text-sm py-1"
                  placeholder="username"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section className="space-y-6">
          <h3 className="text-xl font-serif italic border-b border-[#141414]/10 pb-2">Privacy & Visibility</h3>
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, isPublic: !formData.isPublic })}
              className="w-full flex items-center justify-between p-4 bg-white border border-[#141414]/5 hover:border-[#141414]/20 transition-all"
            >
              <div className="flex items-center gap-4">
                {formData.isPublic ? <Eye size={20} className="text-green-600" /> : <EyeOff size={20} className="text-orange-600" />}
                <div className="text-left">
                  <p className="text-sm font-medium">{formData.isPublic ? 'Public Profile' : 'Private Profile'}</p>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                    {formData.isPublic ? 'Visible to everyone' : 'Only visible to your organization'}
                  </p>
                </div>
              </div>
              <div className={`w-10 h-5 rounded-full relative transition-colors ${formData.isPublic ? 'bg-green-600' : 'bg-[#141414]/20'}`}>
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${formData.isPublic ? 'right-1' : 'left-1'}`} />
              </div>
            </button>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-[#141414] text-[#E4E3E0] font-medium rounded-sm hover:bg-[#141414]/90 transition-all disabled:opacity-50"
        >
          {saving ? 'Saving...' : <><Save size={18} /> Save All Settings</>}
        </button>
      </form>
    </div>
  );
}
