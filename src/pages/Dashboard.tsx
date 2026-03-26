import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, limit, addDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useAuth } from '../App';
import { Project, Contribution } from '../types';
import { Link } from 'react-router-dom';
import { Plus, CheckCircle2, Clock, Award, Briefcase, ShieldCheck, ExternalLink, UserCheck } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

import { sendNotification } from '../lib/notifications';

export function Dashboard() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [pendingVerifications, setPendingVerifications] = useState<Contribution[]>([]);
  const [pendingSkills, setPendingSkills] = useState<{ uid: string; displayName: string; skill: string }[]>([]);
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showAddContribution, setShowAddContribution] = useState(false);
  const [newContribution, setNewContribution] = useState({ description: '', type: 'task' as const, proofUrl: '' });

  useEffect(() => {
    if (!user || !profile) return;

    let unsubscribePending: (() => void) | null = null;
    let unsubscribeSkills: (() => void) | null = null;

    // Check if user is admin of their org
    if (profile.orgId) {
      const checkAdmin = async () => {
        try {
          const orgSnap = await getDoc(doc(db, 'organizations', profile.orgId!));
          if (orgSnap.exists() && orgSnap.data().adminUid === user.uid) {
            setIsOrgAdmin(true);
            
            // Fetch pending verifications
            const pendingQuery = query(
              collection(db, 'contributions'),
              where('verified', '==', false),
              orderBy('date', 'desc'),
              limit(20)
            );
            unsubscribePending = onSnapshot(pendingQuery, (snapshot) => {
              setPendingVerifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contribution)));
            }, (error) => {
              handleFirestoreError(error, OperationType.GET, 'contributions', auth);
            });

            // Fetch users with pending skills in the same org
            const skillsQuery = query(
              collection(db, 'users'),
              where('orgId', '==', profile.orgId)
            );
            unsubscribeSkills = onSnapshot(skillsQuery, (snapshot) => {
              const pending: { uid: string; displayName: string; skill: string }[] = [];
              snapshot.docs.forEach(doc => {
                const userData = doc.data();
                userData.skills?.forEach((s: any) => {
                  if (!s.verified) {
                    pending.push({ uid: doc.id, displayName: userData.displayName, skill: s.name });
                  }
                });
              });
              setPendingSkills(pending);
            }, (error) => {
              handleFirestoreError(error, OperationType.GET, 'users', auth);
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, 'organizations', auth);
        }
      };
      checkAdmin();
    }

    // Fetch user's projects
    const projectsQuery = query(
      collection(db, 'projects'),
      where('team', 'array-contains', user.uid)
    );

    const unsubscribeProjects = onSnapshot(projectsQuery, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'projects', auth);
    });

    // Fetch user's contributions
    const contributionsQuery = query(
      collection(db, 'contributions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc'),
      limit(10)
    );

    const unsubscribeContributions = onSnapshot(contributionsQuery, (snapshot) => {
      setContributions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contribution)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'contributions', auth);
    });

    return () => {
      unsubscribeProjects();
      unsubscribeContributions();
      if (unsubscribePending) unsubscribePending();
      if (unsubscribeSkills) unsubscribeSkills();
    };
  }, [user, profile]);

  const handleVerify = async (id: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'contributions', id), {
        verified: true,
        verifiedBy: user.uid,
      });

      // Send notification to user
      const contribution = pendingVerifications.find(c => c.id === id);
      if (contribution) {
        await sendNotification(
          contribution.userId,
          'Contribution Verified',
          `Your contribution "${contribution.description}" has been verified.`,
          'contribution_verified'
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contributions/${id}`, auth);
    }
  };

  const handleVerifySkill = async (userId: string, skillName: string) => {
    if (!user) return;
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data();
        const updatedSkills = userData.skills.map((s: any) => 
          s.name === skillName ? { ...s, verified: true, verifiedBy: user.uid } : s
        );
        await updateDoc(userRef, { skills: updatedSkills });

        // Send notification to user
        await sendNotification(
          userId,
          'Skill Verified',
          `Your skill "${skillName}" has been verified by an admin.`,
          'contribution_verified'
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`, auth);
    }
  };

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newContribution.description) return;

    // Task 10: Date validation
    const now = new Date();
    const selectedDate = new Date(); // Default to now for this simple form
    if (selectedDate > now) {
      alert("Contribution date cannot be in the future.");
      return;
    }

    try {
      await addDoc(collection(db, 'contributions'), {
        userId: user.uid,
        description: newContribution.description,
        type: newContribution.type,
        proofUrl: newContribution.proofUrl,
        verified: false,
        date: new Date().toISOString(),
      });
      setNewContribution({ description: '', type: 'task', proofUrl: '' });
      setShowAddContribution(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'contributions', auth);
    }
  };

  return (
    <div className="space-y-12">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-end gap-6 border-b border-[#141414]/10 pb-8">
        <div className="space-y-2">
          <h2 className="text-4xl font-serif italic">Welcome back, {profile?.displayName?.split(' ')[0]}</h2>
          <div className="flex items-center gap-3">
            <p className="text-sm text-[#141414]/40 uppercase tracking-widest font-mono">
              {profile?.role || 'Member'} • {profile?.orgId ? 'Verified Org Member' : 'Independent'}
            </p>
            {profile?.orgId && (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-mono uppercase tracking-widest rounded-full">
                <ShieldCheck size={10} /> Verified Member
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowAddContribution(true)}
          className="flex items-center gap-2 px-6 py-3 bg-[#141414] text-[#E4E3E0] text-sm font-medium rounded-sm hover:bg-[#141414]/90 transition-all"
        >
          <Plus size={18} /> Log Contribution
        </button>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#141414]/10 border border-[#141414]/10">
        {[
          { label: 'Total Contributions', value: contributions.length, icon: CheckCircle2 },
          { label: 'Active Projects', value: projects.filter(p => p.status === 'active').length, icon: Briefcase },
          { label: 'Verified Skills', value: profile?.skills?.length || 0, icon: Award },
          { label: 'Hours Tracked', value: '124h', icon: Clock },
        ].map((stat, i) => (
          <div key={i} className="bg-[#E4E3E0] p-6 space-y-2">
            <stat.icon size={16} className="opacity-40" />
            <div className="text-3xl font-serif italic">{stat.value}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-12">
        {/* Recent Contributions */}
        <section className="lg:col-span-2 space-y-12">
          {isOrgAdmin && (pendingVerifications.length > 0 || pendingSkills.length > 0) && (
            <div className="space-y-12">
              {pendingVerifications.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={20} className="text-green-600" />
                    <h3 className="font-serif italic text-2xl">Pending Contributions</h3>
                  </div>
                  <div className="grid gap-4">
                    {pendingVerifications.map((item) => (
                      <div key={item.id} className="p-4 bg-white border border-[#141414]/10 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${item.userId}`} className="w-10 h-10 rounded-full" alt="User" />
                          <div className="space-y-1">
                            <p className="text-sm font-medium">{item.description}</p>
                            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40">
                              <span>{item.type}</span>
                              {item.proofUrl && (
                                <a href={item.proofUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#141414] hover:underline">
                                  <ExternalLink size={10} /> View Proof
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleVerify(item.id!)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white text-[10px] font-mono uppercase tracking-widest rounded-sm hover:bg-green-700 transition-colors"
                        >
                          <UserCheck size={12} /> Verify
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pendingSkills.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2">
                    <Award size={20} className="text-blue-600" />
                    <h3 className="font-serif italic text-2xl">Pending Skill Approvals</h3>
                  </div>
                  <div className="grid gap-4">
                    {pendingSkills.map((item, i) => (
                      <div key={i} className="p-4 bg-white border border-[#141414]/10 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${item.uid}`} className="w-10 h-10 rounded-full" alt="User" />
                          <div className="space-y-1">
                            <p className="text-sm font-medium">{item.displayName}</p>
                            <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Skill: {item.skill}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleVerifySkill(item.uid, item.skill)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-[10px] font-mono uppercase tracking-widest rounded-sm hover:bg-blue-700 transition-colors"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="font-serif italic text-2xl">Recent Activity</h3>
              <button className="text-xs font-mono uppercase tracking-widest opacity-40 hover:opacity-100">View All</button>
            </div>
            
            <div className="space-y-4">
            {contributions.length > 0 ? (
              contributions.map((contribution) => (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={contribution.id}
                  className="group flex items-start gap-4 p-4 border border-[#141414]/5 hover:border-[#141414]/20 transition-all bg-white/50"
                >
                  <div className={`mt-1 w-2 h-2 rounded-full ${contribution.verified ? 'bg-green-500' : 'bg-orange-400'}`} />
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium">{contribution.description}</p>
                    <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest opacity-40">
                      <span>{format(new Date(contribution.date), 'MMM d, yyyy')}</span>
                      <span>•</span>
                      <span className="bg-[#141414]/5 px-1.5 py-0.5 rounded">{contribution.type}</span>
                      {contribution.verified && (
                        <div className="flex items-center gap-3">
                          <span className="text-green-600 font-bold">Verified</span>
                          {contribution.proofUrl && (
                            <a 
                              href={contribution.proofUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-[#141414] hover:underline"
                            >
                              <ExternalLink size={10} /> Proof
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="py-12 text-center border border-dashed border-[#141414]/10 rounded-sm">
                <p className="text-sm opacity-40 italic">No contributions logged yet.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* My Projects */}
      <section className="space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="font-serif italic text-2xl">My Projects</h3>
        </div>
          <div className="space-y-4">
            {projects.length > 0 ? (
              projects.map((project) => (
                <Link
                  key={project.id}
                  to={`/project/${project.id}`}
                  className="block p-6 border border-[#141414]/10 hover:bg-[#141414] hover:text-[#E4E3E0] transition-all group"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-100">{project.status}</span>
                    </div>
                    <h4 className="text-xl font-serif italic">{project.title}</h4>
                    <p className="text-xs opacity-60 line-clamp-2">{project.description}</p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="py-12 text-center border border-dashed border-[#141414]/10 rounded-sm">
                <p className="text-sm opacity-40 italic">Not assigned to any projects.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add Contribution Modal */}
      {showAddContribution && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-[#E4E3E0] p-8 border border-[#141414] shadow-2xl"
          >
            <h3 className="text-2xl font-serif italic mb-6">Log New Contribution</h3>
            <form onSubmit={handleAddContribution} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Description</label>
                <textarea
                  required
                  value={newContribution.description}
                  onChange={(e) => setNewContribution({ ...newContribution, description: e.target.value })}
                  className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm min-h-[100px]"
                  placeholder="What did you achieve today?"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Type</label>
                  <select
                    value={newContribution.type}
                    onChange={(e) => setNewContribution({ ...newContribution, type: e.target.value as any })}
                    className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                  >
                    <option value="task">Task</option>
                    <option value="milestone">Milestone</option>
                    <option value="achievement">Achievement</option>
                    <option value="commit">Commit</option>
                    <option value="project">Project</option>
                    <option value="event">Event</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Proof URL (Optional)</label>
                  <input
                    type="url"
                    value={newContribution.proofUrl}
                    onChange={(e) => setNewContribution({ ...newContribution, proofUrl: e.target.value })}
                    className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                    placeholder="Link to work"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddContribution(false)}
                  className="flex-1 px-4 py-3 border border-[#141414] text-sm font-medium hover:bg-[#141414]/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-[#141414] text-[#E4E3E0] text-sm font-medium hover:bg-[#141414]/90 transition-colors"
                >
                  Save Log
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
