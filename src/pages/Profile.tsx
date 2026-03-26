import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile, Contribution, Project } from '../types';
import { Github, Mail, MapPin, Calendar, Award, ExternalLink, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export function Profile() {
  const { uid } = useParams<{ uid: string }>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    const fetchProfile = async () => {
      try {
        const docRef = doc(db, 'users', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`, auth);
      }
    };

    fetchProfile();

    const contributionsQuery = query(
      collection(db, 'contributions'),
      where('userId', '==', uid),
      orderBy('date', 'desc')
    );

    const unsubscribeContributions = onSnapshot(contributionsQuery, (snapshot) => {
      setContributions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contribution)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'contributions', auth);
    });

    const projectsQuery = query(
      collection(db, 'projects'),
      where('team', 'array-contains', uid)
    );

    const unsubscribeProjects = onSnapshot(projectsQuery, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'projects', auth);
    });

    return () => {
      unsubscribeContributions();
      unsubscribeProjects();
    };
  }, [uid]);

  if (loading) return <div className="animate-pulse text-center py-20 font-serif italic">Loading profile...</div>;
  if (!profile) return <div className="text-center py-20 font-serif italic">Profile not found.</div>;

  return (
    <div className="space-y-16">
      {/* Profile Header */}
      <header className="flex flex-col md:flex-row gap-12 items-start">
        <div className="relative">
          <img
            src={profile.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.uid}`}
            alt={profile.displayName}
            className="w-48 h-48 rounded-sm object-cover border border-[#141414]/10"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-[#141414] flex items-center justify-center text-[#E4E3E0]">
            <Award size={24} />
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-4">
              <h1 className="text-5xl font-serif italic tracking-tighter">{profile.displayName}</h1>
              {profile.orgId && (
                <div className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 text-[10px] font-mono uppercase tracking-widest rounded-full border border-blue-200">
                  <ShieldCheck size={12} /> Verified Member
                </div>
              )}
            </div>
            <p className="text-lg text-[#141414]/60">{profile.role || 'Digital Identity'}</p>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-mono uppercase tracking-widest text-[#141414]/40">
            <div className="flex items-center gap-2">
              <Mail size={14} /> {profile.email}
            </div>
            {profile.githubUsername && (
              <a href={`https://github.com/${profile.githubUsername}`} target="_blank" className="flex items-center gap-2 hover:text-[#141414]">
                <Github size={14} /> {profile.githubUsername}
              </a>
            )}
            <div className="flex items-center gap-2">
              <Calendar size={14} /> Joined {format(new Date(profile.createdAt), 'MMM yyyy')}
            </div>
          </div>

          <p className="max-w-2xl text-[#141414]/80 leading-relaxed">
            {profile.bio || "Building a verified digital footprint on Knowvia Identity Hub."}
          </p>

          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill, i) => (
              <div key={i} className={`flex items-center gap-1.5 px-3 py-1 text-[10px] font-mono uppercase tracking-widest border ${
                typeof skill !== 'string' && skill.verified 
                  ? 'bg-green-50 text-green-700 border-green-200' 
                  : 'bg-[#141414]/5 text-[#141414]/60 border-[#141414]/10'
              }`}>
                {typeof skill === 'string' ? skill : (
                  <>
                    {skill.name}
                    {skill.verified && <CheckCircle2 size={10} />}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-16">
        {/* Timeline */}
        <div className="lg:col-span-2 space-y-12">
          <section className="space-y-8">
            <h2 className="text-3xl font-serif italic border-b border-[#141414]/10 pb-4">Verified Activity</h2>
            <div className="space-y-8 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#141414]/10">
              {contributions.map((contribution, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={contribution.id}
                  className="relative pl-8 space-y-2"
                >
                  <div className={`absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 border-[#E4E3E0] ${contribution.verified ? 'bg-green-500' : 'bg-orange-400'}`} />
                  <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                    {format(new Date(contribution.date), 'MMMM d, yyyy')}
                  </div>
                  <p className="text-sm font-medium leading-snug">{contribution.description}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 bg-[#141414]/5 rounded">
                      {contribution.type}
                    </span>
                    {contribution.verified && (
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-mono uppercase tracking-widest text-green-600 font-bold flex items-center gap-1">
                          <ShieldCheck size={10} /> Verified
                        </span>
                        {contribution.proofUrl && (
                          <a 
                            href={contribution.proofUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[#141414] hover:underline text-[9px] font-mono uppercase tracking-widest"
                          >
                            <ExternalLink size={10} /> View Proof
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-12">
          <section className="space-y-6">
            <h3 className="text-xl font-serif italic border-b border-[#141414]/10 pb-2">Projects Involved</h3>
            <div className="space-y-4">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  to={`/project/${project.id}`}
                  className="block p-4 border border-[#141414]/10 hover:border-[#141414] transition-all group"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono uppercase tracking-widest opacity-40">{project.status}</span>
                      <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <h4 className="font-serif italic text-lg leading-tight">{project.title}</h4>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="p-6 bg-[#141414] text-[#E4E3E0] space-y-4">
            <h3 className="text-lg font-serif italic">Identity Verification</h3>
            <p className="text-xs opacity-60 leading-relaxed">
              This profile is verified by Knowvia Identity Hub. All contributions and skills are logged in real-time and validated by organization administrators.
            </p>
            <div className="pt-4 border-t border-[#E4E3E0]/10 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest opacity-40">Trust Score</span>
              <span className="text-xl font-serif italic">{profile.trustScore || 0}/100</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
