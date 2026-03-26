import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, updateDoc, arrayUnion, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Project, Contribution, UserProfile, Organization } from '../types';
import { format } from 'date-fns';
import { CheckCircle2, Clock, Users, ArrowLeft, ExternalLink, Plus, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../App';
import { sendNotification } from '../lib/notifications';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export function ProjectPage() {
  const { user: currentUser, profile } = useAuth();
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [team, setTeam] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  useEffect(() => {
    if (!projectId) return;

    const fetchProject = async () => {
      try {
        const docRef = doc(db, 'projects', projectId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const projectData = { id: docSnap.id, ...docSnap.data() } as Project;
          setProject(projectData);

          // Fetch Org
          const orgRef = doc(db, 'organizations', projectData.orgId);
          const orgSnap = await getDoc(orgRef);
          if (orgSnap.exists()) {
            setOrg({ id: orgSnap.id, ...orgSnap.data() } as Organization);
            if (orgSnap.data().adminUid === currentUser?.uid) {
              setIsOrgAdmin(true);
            }
          }

          // Fetch Team
          const teamQuery = query(
            collection(db, 'users'),
            where('uid', 'in', projectData.team.slice(0, 10)) // Firestore limit
          );
          const unsubscribeTeam = onSnapshot(teamQuery, (snapshot) => {
            setTeam(snapshot.docs.map(doc => doc.data() as UserProfile));
          }, (error) => {
            handleFirestoreError(error, OperationType.GET, 'users', auth);
          });

          return () => unsubscribeTeam();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `projects/${projectId}`, auth);
      }
    };

    fetchProject();

    const contributionsQuery = query(
      collection(db, 'contributions'),
      where('projectId', '==', projectId),
      orderBy('date', 'desc')
    );

    const unsubscribeContributions = onSnapshot(contributionsQuery, (snapshot) => {
      setContributions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contribution)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'contributions', auth);
    });

    return () => {
      unsubscribeContributions();
    };
  }, [projectId, currentUser]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !newMemberEmail.trim()) return;
    setAddingMember(true);
    try {
      // Find user by email
      const userQuery = query(collection(db, 'users'), where('email', '==', newMemberEmail.trim()));
      const userSnap = await getDocs(userQuery);
      
      if (userSnap.empty) {
        alert("User not found.");
        return;
      }

      const newUser = userSnap.docs[0].data() as UserProfile;
      const newUserId = userSnap.docs[0].id;

      if (project.team.includes(newUserId)) {
        alert("User is already in the team.");
        return;
      }

      await updateDoc(doc(db, 'projects', projectId!), {
        team: arrayUnion(newUserId)
      });

      // Send notification
      await sendNotification(
        newUserId,
        'Project Assigned',
        `You have been added to the project: ${project.title}.`,
        'project_assigned'
      );

      setNewMemberEmail('');
      setShowAddMember(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${projectId}`, auth);
    } finally {
      setAddingMember(false);
    }
  };

  if (loading) return <div className="animate-pulse text-center py-20 font-serif italic">Loading project...</div>;
  if (!project) return <div className="text-center py-20 font-serif italic">Project not found.</div>;

  return (
    <div className="space-y-16">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity">
        <ArrowLeft size={14} /> Back to Dashboard
      </Link>

      <header className="space-y-8">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <span className="px-2 py-1 bg-[#141414] text-[#E4E3E0] text-[10px] font-mono uppercase tracking-widest">
              {project.status}
            </span>
            {org && (
              <Link to={`/org/${org.id}`} className="text-sm font-serif italic hover:underline">
                {org.name}
              </Link>
            )}
          </div>
          <h1 className="text-6xl font-serif italic tracking-tighter leading-none">{project.title}</h1>
          <p className="max-w-3xl text-xl text-[#141414]/60 leading-relaxed font-serif italic">
            {project.description}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#141414]/10 border border-[#141414]/10">
          {[
            { label: 'Start Date', value: format(new Date(project.startDate), 'MMM yyyy'), icon: Clock },
            { label: 'Team Size', value: project.team.length, icon: Users },
            { label: 'Contributions', value: contributions.length, icon: CheckCircle2 },
            { label: 'Status', value: project.status.toUpperCase(), icon: ExternalLink },
          ].map((stat, i) => (
            <div key={i} className="bg-[#E4E3E0] p-6 space-y-2">
              <stat.icon size={16} className="opacity-40" />
              <div className="text-2xl font-serif italic">{stat.value}</div>
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">{stat.label}</div>
            </div>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-16">
        {/* Project Timeline */}
        <section className="lg:col-span-2 space-y-8">
          <h2 className="text-3xl font-serif italic border-b border-[#141414]/10 pb-4">Project Activity</h2>
          <div className="space-y-6">
            {contributions.length > 0 ? (
              contributions.map((contribution) => (
                <div key={contribution.id} className="p-6 border border-[#141414]/5 bg-white/50 space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${contribution.userId}`}
                        alt="Contributor"
                        className="w-8 h-8 rounded-full border border-[#141414]/10"
                      />
                      <div className="space-y-0.5">
                        <Link to={`/profile/${contribution.userId}`} className="text-sm font-medium hover:underline">
                          {team.find(t => t.uid === contribution.userId)?.displayName || 'Team Member'}
                        </Link>
                        <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                          {format(new Date(contribution.date), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                    {contribution.verified && (
                      <span className="text-[9px] font-mono uppercase tracking-widest text-green-600 font-bold bg-green-50 px-2 py-1 rounded">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#141414]/80 leading-relaxed">{contribution.description}</p>
                </div>
              ))
            ) : (
              <div className="py-20 text-center border border-dashed border-[#141414]/10">
                <p className="text-sm opacity-40 italic">No activity logged for this project yet.</p>
              </div>
            )}
          </div>
        </section>

        {/* Team Sidebar */}
        <section className="space-y-8">
          <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
            <h2 className="text-3xl font-serif italic">The Team</h2>
            {isOrgAdmin && (
              <button 
                onClick={() => setShowAddMember(true)}
                className="p-2 hover:bg-[#141414]/5 rounded-sm transition-colors"
              >
                <UserPlus size={20} />
              </button>
            )}
          </div>
          <div className="grid gap-4">
            {team.map((member) => (
              <Link
                key={member.uid}
                to={`/profile/${member.uid}`}
                className="flex items-center gap-4 p-4 border border-[#141414]/5 hover:border-[#141414]/20 transition-all bg-white/50"
              >
                <img
                  src={member.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.uid}`}
                  alt={member.displayName}
                  className="w-12 h-12 rounded-sm object-cover"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-medium leading-none">{member.displayName}</h4>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">{member.role || 'Contributor'}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-[#E4E3E0] p-8 border border-[#141414] shadow-2xl"
          >
            <h3 className="text-2xl font-serif italic mb-6">Add Team Member</h3>
            <form onSubmit={handleAddMember} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">User Email</label>
                <input
                  required
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full p-3 bg-white border border-[#141414]/10 focus:border-[#141414] outline-none text-sm"
                  placeholder="colleague@organization.com"
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="flex-1 px-4 py-3 border border-[#141414] text-sm font-medium hover:bg-[#141414]/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingMember}
                  className="flex-1 px-4 py-3 bg-[#141414] text-[#E4E3E0] text-sm font-medium hover:bg-[#141414]/90 transition-colors disabled:opacity-50"
                >
                  {addingMember ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
